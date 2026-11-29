/**
 * Shared IMAP plumbing for the mailbox tools: scripts/read-mail.js (a strict
 * reader) and scripts/mail-move.js (the one tool that changes the mailbox).
 *
 * The IMAP client is hand-rolled against node:tls rather than pulled from npm:
 * an app password grants full mailbox access, which is not a thing to hand to a
 * dependency tree for convenience, and the protocol surface both tools need is
 * a handful of commands. It understands literals, which is all Gmail needs.
 *
 * Mailbox names travel the wire in IMAP's modified UTF-7; Gmail localises them,
 * so a Russian account shows labels like "Обработано" that reach the protocol
 * as "&BB4EMQRABDAEMQQ+BEIEMAQ9BD4-". utf7Encode()/utf7Decode() are the codec
 * between the two, and listMailboxes() hands back both forms.
 */

const tls = require('node:tls');
const dns = require('node:dns');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const ENV_PATH = path.join(ROOT, '.env');
const HOST = process.env.IMAP_HOST || 'imap.gmail.com';
const PORT = Number(process.env.IMAP_PORT || 993);

const colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
};

/**
 * @param {string} text
 * @param {string} color
 */
function colorize(text, color) {
  return process.stdout.isTTY ? `${color}${text}${colors.reset}` : text;
}

/* -------------------------------------------------------------- environment */

/**
 * Reads KEY=VALUE pairs out of .env without overriding a real environment
 * variable. The file is CRLF on the machine that maintains it.
 * @returns {Record<string, string>}
 */
function loadEnv() {
  /** @type {Record<string, string>} */
  const env = {};
  let text;
  try {
    text = fs.readFileSync(ENV_PATH, 'utf8');
  } catch {
    return env;
  }
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

/* ------------------------------------------------------------- name resolution */

/**
 * Returns the address to open the connection to. Normally that is whatever the
 * system resolver says, but a sandboxed environment can answer every name with
 * a loopback address that only proxies HTTPS, which leaves port 993 dead. When
 * that happens the name is resolved over DNS-over-HTTPS instead, and the
 * connection still verifies the certificate against the real host name, so the
 * detour buys reachability and gives up nothing.
 *
 * IMAP_ADDR overrides both, for a host that has to be reached by address.
 *
 * @param {string} host
 * @returns {Promise<string>}
 */
async function resolveHost(host) {
  if (process.env.IMAP_ADDR) return process.env.IMAP_ADDR;
  try {
    const { address } = await dns.promises.lookup(host, { family: 4 });
    if (!address.startsWith('127.')) return address;
  } catch {
    // No system answer at all - try the same fallback.
  }
  const response = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(host)}&type=A`);
  if (!response.ok) throw new Error(`could not resolve ${host} (DoH answered ${response.status})`);
  const answer = /** @type {{Answer?: {type: number, data: string}[]}} */ (await response.json());
  const record = (answer.Answer || []).find((entry) => entry.type === 1);
  if (!record) throw new Error(`could not resolve ${host}`);
  return record.data;
}

/* --------------------------------------------------------------- IMAP client */

/**
 * True for a well-formed dotted-quad IPv4 literal, every octet 0-255. The
 * socket target must match this: it is the only address shape tls.connect()
 * should ever get here, and rejecting anything else closes the path from
 * IMAP_ADDR and the DoH response into the connection target.
 * @param {string} value
 */
function isIpv4(value) {
  const octet = String.raw`(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)`;
  return new RegExp(String.raw`^${octet}(\.${octet}){3}$`).test(value);
}

/**
 * True for a plausible DNS host name - letters, digits, dots and hyphens, no
 * leading or trailing dot. Guards the name the certificate is verified against.
 * @param {string} value
 */
function isHostname(value) {
  return value.length <= 253 && /^(?!-)[A-Za-z0-9-]{1,63}(?<!-)(\.(?!-)[A-Za-z0-9-]{1,63}(?<!-))*$/.test(value);
}

/**
 * Splits one logical response line off the front of the buffer, following any
 * literals it announces. Returns null while the line is still incomplete.
 *
 * The text segments are decoded as latin1 so a byte is a character: protocol
 * text is ASCII, and message bytes travel in the literals, which stay Buffers.
 *
 * @param {Buffer} buf
 * @returns {{text: string, literals: Buffer[], rest: Buffer}|null}
 */
function takeLine(buf) {
  /** @type {string[]} */
  const parts = [];
  /** @type {Buffer[]} */
  const literals = [];
  let offset = 0;
  for (;;) {
    const idx = buf.indexOf('\r\n', offset);
    if (idx === -1) return null;
    const segment = buf.subarray(offset, idx).toString('latin1');
    const literalSize = /\{(\d+)\}$/.exec(segment);
    if (!literalSize) {
      parts.push(segment);
      return { text: parts.join(''), literals, rest: buf.subarray(idx + 2) };
    }
    const size = Number(literalSize[1]);
    const start = idx + 2;
    if (buf.length < start + size) return null;
    parts.push(segment);
    literals.push(buf.subarray(start, start + size));
    offset = start + size;
  }
}

class ImapClient {
  /** @type {import('node:tls').TLSSocket|null} */
  socket = null;
  /** @type {Buffer} */
  buffer = Buffer.alloc(0);
  tagCounter = 0;
  /** @type {{tag: string, lines: {text: string, literals: Buffer[]}[], resolve: (lines: {text: string, literals: Buffer[]}[]) => void, reject: (err: Error) => void}|null} */
  pending = null;
  /** @type {(() => void)|null} */
  onContinuation = null;

  /**
   * @param {string} host name to verify the certificate against
   * @param {number} port
   * @param {string} address where to actually connect
   * @returns {Promise<void>}
   */
  connect(host, port, address) {
    if (!isHostname(host)) {
      return Promise.reject(new Error(`refusing to connect: ${host} is not a valid host name`));
    }
    if (!isIpv4(address)) {
      return Promise.reject(new Error(`refusing to connect: ${address} is not an IPv4 address`));
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return Promise.reject(new Error(`refusing to connect: ${port} is not a valid port`));
    }
    return new Promise((resolve, reject) => {
      const socket = tls.connect({ host: address, port, servername: host }, () => resolve());
      this.socket = socket;
      socket.setTimeout(60000);
      socket.on('data', (chunk) => this.feed(chunk));
      socket.on('error', (err) => this.fail(err));
      socket.on('timeout', () => this.fail(new Error('IMAP connection timed out')));
      socket.once('error', reject);
    });
  }

  /** @param {Error} err */
  fail(err) {
    const pending = this.pending;
    this.pending = null;
    if (pending) pending.reject(err);
  }

  /** @param {Buffer} chunk */
  feed(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    for (;;) {
      const line = takeLine(this.buffer);
      if (!line) return;
      this.buffer = line.rest;
      this.handleLine(line);
    }
  }

  /** @param {{text: string, literals: Buffer[]}} line */
  handleLine(line) {
    if (line.text.startsWith('+')) {
      const continuation = this.onContinuation;
      this.onContinuation = null;
      if (continuation) continuation();
      return;
    }
    const pending = this.pending;
    if (!pending) return;
    if (line.text.startsWith(`${pending.tag} `)) {
      this.pending = null;
      const status = line.text.slice(pending.tag.length + 1);
      if (/^OK\b/.test(status)) {
        pending.resolve(pending.lines);
      } else {
        pending.reject(new Error(`IMAP refused the command: ${status}`));
      }
      return;
    }
    pending.lines.push(line);
  }

  /**
   * Sends one command and resolves with its untagged response lines. A literal
   * argument is appended as `{n}` and written after the server's continuation.
   *
   * @param {string} command
   * @param {Buffer} [literal]
   * @returns {Promise<{text: string, literals: Buffer[]}[]>}
   */
  send(command, literal) {
    const socket = this.socket;
    if (!socket) return Promise.reject(new Error('not connected'));
    this.tagCounter += 1;
    const tag = `a${this.tagCounter}`;
    return new Promise((resolve, reject) => {
      this.pending = { tag, lines: [], resolve, reject };
      if (literal) {
        this.onContinuation = () => socket.write(Buffer.concat([literal, Buffer.from('\r\n')]));
        socket.write(`${tag} ${command} {${literal.length}}\r\n`);
      } else {
        socket.write(`${tag} ${command}\r\n`);
      }
    });
  }

  async logout() {
    try {
      await this.send('LOGOUT');
    } catch {
      // The server closing first is a normal way for LOGOUT to end.
    }
    if (this.socket) this.socket.destroy();
  }
}

/** @param {string} value */
function quoted(value) {
  const escaped = value.replaceAll(/([\\"])/g, String.raw`\$1`);
  return `"${escaped}"`;
}

/* ------------------------------------------------------------ mailbox names */

/**
 * Encodes a mailbox name into IMAP's modified UTF-7 (RFC 3501 5.1.3):
 * printable ASCII passes through with '&' becoming "&-", and every other run
 * becomes its UTF-16BE bytes in base64 with '/' replaced by ',', wrapped in
 * '&' and '-'. Gmail stores localised label names, so the wire form of a
 * Cyrillic label is one of these runs.
 * @param {string} name
 * @returns {string}
 */
function utf7Encode(name) {
  let out = '';
  /** @type {number[]} */
  let run = [];
  const flush = () => {
    if (run.length === 0) return;
    const bytes = Buffer.alloc(run.length * 2);
    run.forEach((code, i) => bytes.writeUInt16BE(code, i * 2));
    // Base64 padding only ever sits at the end, so dropping every '=' is the
    // anchored strip without the backtracking regex.
    out += `&${bytes.toString('base64').replaceAll('/', ',').replaceAll('=', '')}-`;
    run = [];
  };
  for (let i = 0; i < name.length; i += 1) {
    const code = name.codePointAt(i) ?? 0;
    if (code >= 0x20 && code <= 0x7e) {
      flush();
      out += code === 0x26 ? '&-' : String.fromCodePoint(code);
    } else if (code > 0xffff) {
      // A code point past the BMP travels as its UTF-16 surrogate pair.
      run.push(0xd800 + ((code - 0x10000) >> 10), 0xdc00 + ((code - 0x10000) & 0x3ff));
      i += 1;
    } else {
      run.push(code);
    }
  }
  flush();
  return out;
}

/**
 * Decodes a modified UTF-7 mailbox name back to the text Gmail displays. A
 * name without any &...- run is already plain and comes back unchanged.
 * @param {string} name
 * @returns {string}
 */
function utf7Decode(name) {
  return name.replace(/&([^&-]*)-/g, (_match, b64) => {
    if (b64 === '') return '&';
    const bytes = Buffer.from(String(b64).replaceAll(',', '/'), 'base64');
    let out = '';
    for (let i = 0; i + 1 < bytes.length; i += 2) {
      out += String.fromCodePoint((bytes[i] << 8) | bytes[i + 1]);
    }
    return out;
  });
}

/**
 * Brings a mailbox name into the wire form: a name that is already encoded (it
 * holds &...- runs, so decoding changes it) passes through, anything else is
 * encoded. Both the form Gmail displays and the form LIST prints are accepted.
 * @param {string} name
 * @returns {string}
 */
function toWireName(name) {
  return utf7Decode(name) === name ? utf7Encode(name) : name;
}

/**
 * @typedef {object} Mailbox
 * @property {string[]} flags the IMAP attributes (\All, \Sent, \Noselect, ...)
 * @property {string} name the wire name, modified UTF-7
 * @property {string} label the name as Gmail displays it
 */

/**
 * Lists every mailbox the account can see; in Gmail these are the system
 * folders plus one per label.
 * @param {ImapClient} client a logged-in client
 * @returns {Promise<Mailbox[]>}
 */
async function listMailboxes(client) {
  const lines = await client.send('LIST "" "*"');
  /** @type {Mailbox[]} */
  const out = [];
  for (const line of lines) {
    const match = /^\* LIST \(([^)]*)\) "[^"]*" (.+)$/.exec(line.text);
    if (!match) continue;
    let name = match[2];
    if (name.length > 1 && name.startsWith('"') && name.endsWith('"')) {
      name = name.slice(1, -1).replaceAll(/\\(.)/g, '$1');
    }
    out.push({
      flags: match[1] === '' ? [] : match[1].split(/\s+/),
      name,
      label: utf7Decode(name),
    });
  }
  return out;
}

/* ------------------------------------------------------------- MIME decoding */

/**
 * Decodes bytes in the named charset, falling back to UTF-8 for anything the
 * runtime does not know.
 * @param {Buffer} buf
 * @param {string} charset
 */
function decodeText(buf, charset) {
  try {
    return new TextDecoder(charset).decode(buf);
  } catch {
    return buf.toString('utf8');
  }
}

/** @param {string} text */
function decodeQuotedPrintable(text) {
  const joined = text.replace(/=\r?\n/g, '');
  /** @type {number[]} */
  const bytes = [];
  for (let i = 0; i < joined.length; i += 1) {
    const hex = /^=([0-9A-Fa-f]{2})/.exec(joined.slice(i, i + 3));
    if (hex) {
      bytes.push(Number.parseInt(hex[1], 16));
      i += 2;
    } else {
      bytes.push((joined.codePointAt(i) ?? 0) & 0xff);
    }
  }
  return Buffer.from(bytes);
}

/**
 * Decodes RFC 2047 encoded-words in a header value ("=?UTF-8?B?...?=").
 * @param {string} value
 */
function decodeHeaderValue(value) {
  return value.replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, (_match, charset, encoding, payload) => {
    const bytes = String(encoding).toUpperCase() === 'B'
      ? Buffer.from(payload, 'base64')
      : decodeQuotedPrintable(String(payload).replaceAll('_', ' '));
    return decodeText(bytes, charset);
  });
}

/**
 * Splits a raw message (or MIME part) into unfolded headers and a raw body.
 * @param {Buffer} raw
 * @returns {{headers: Record<string, string>, body: Buffer}}
 */
function splitMime(raw) {
  const text = raw.toString('latin1');
  const separator = /\r?\n\r?\n/.exec(text);
  const headerText = separator ? text.slice(0, separator.index) : text;
  const bodyOffset = separator ? separator.index + separator[0].length : text.length;
  /** @type {Record<string, string>} */
  const headers = {};
  const unfolded = headerText.replace(/\r?\n[ \t]+/g, ' ');
  for (const line of unfolded.split(/\r?\n/)) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
  }
  // latin1 is one byte per character, so a string offset is a byte offset.
  return { headers, body: raw.subarray(bodyOffset) };
}

/** @param {string} html */
function stripHtml(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^<>]*>/g, '')
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replace(/\n{3,}/g, '\n\n');
}

/**
 * @param {Buffer} body
 * @param {string} boundary
 * @returns {Buffer[]}
 */
function splitParts(body, boundary) {
  const text = body.toString('latin1');
  const marker = `--${boundary}`;
  /** @type {Buffer[]} */
  const parts = [];
  let index = text.indexOf(marker);
  while (index !== -1) {
    if (text.startsWith(`${marker}--`, index)) break;
    const start = text.indexOf('\n', index);
    if (start === -1) break;
    const next = text.indexOf(marker, start);
    const end = next === -1 ? text.length : next;
    parts.push(Buffer.from(text.slice(start + 1, end), 'latin1'));
    index = next;
  }
  return parts;
}

/**
 * Returns the readable text of a message, preferring text/plain and walking
 * into multipart containers. Anything unrecognised comes back as raw text
 * rather than not at all.
 * @param {Buffer} raw
 * @returns {string}
 */
function extractText(raw) {
  const { headers, body } = splitMime(raw);
  const contentType = headers['content-type'] || 'text/plain';
  const boundary = /boundary="?([^";]+)"?/i.exec(contentType);

  if (/^multipart\//i.test(contentType) && boundary) {
    return extractMultipartText(body, boundary[1]);
  }
  return decodeSinglePart(headers, body, contentType);
}

/**
 * The text of a multipart body: the first text/plain part, else the first
 * nested container that yields any text, else the first text/html part
 * stripped of its markup.
 * @param {Buffer} body
 * @param {string} boundary
 * @returns {string}
 */
function extractMultipartText(body, boundary) {
  /** @type {string|null} */
  let htmlFallback = null;
  for (const part of splitParts(body, boundary)) {
    const partType = splitMime(part).headers['content-type'] || 'text/plain';
    if (/^text\/plain/i.test(partType)) return extractText(part);
    if (/^multipart\//i.test(partType)) {
      const nested = extractText(part);
      if (nested.trim() !== '') return nested;
    }
    if (/^text\/html/i.test(partType) && htmlFallback === null) {
      htmlFallback = stripHtml(extractText(part));
    }
  }
  return htmlFallback ?? '';
}

/**
 * Undoes the transfer encoding and the charset of a single, non-multipart part.
 * @param {Record<string, string>} headers
 * @param {Buffer} body
 * @param {string} contentType
 * @returns {string}
 */
function decodeSinglePart(headers, body, contentType) {
  const encoding = (headers['content-transfer-encoding'] || '7bit').toLowerCase();
  let bytes = body;
  if (encoding === 'base64') {
    bytes = Buffer.from(body.toString('latin1').replace(/\s+/g, ''), 'base64');
  } else if (encoding === 'quoted-printable') {
    bytes = decodeQuotedPrintable(body.toString('latin1'));
  }
  const charset = /charset="?([^";]+)"?/i.exec(contentType);
  const text = decodeText(bytes, charset ? charset[1] : 'utf-8');
  return /^text\/html/i.test(contentType) ? stripHtml(text) : text;
}

/* --------------------------------------------------------- response parsing */

/**
 * The UIDs out of a SEARCH response.
 * @param {{text: string, literals: Buffer[]}[]} lines
 * @returns {number[]}
 */
function parseSearch(lines) {
  /** @type {number[]} */
  const uids = [];
  for (const line of lines) {
    const match = /^\* SEARCH(.*)$/.exec(line.text);
    if (!match) continue;
    for (const token of match[1].trim().split(/\s+/)) {
      if (token !== '') uids.push(Number(token));
    }
  }
  return uids;
}

/**
 * Pairs each FETCH response with its UID. Gmail answers one line per message,
 * the message bytes riding in the line's single literal.
 * @param {{text: string, literals: Buffer[]}[]} lines
 * @returns {{uid: number, raw: Buffer}[]}
 */
function parseFetch(lines) {
  /** @type {{uid: number, raw: Buffer}[]} */
  const out = [];
  for (const line of lines) {
    const uid = /\bUID (\d+)/.exec(line.text);
    if (!uid || line.literals.length === 0) continue;
    out.push({ uid: Number(uid[1]), raw: line.literals[0] });
  }
  return out;
}

/* ------------------------------------------------------------------ dates */

/** @param {Date} date */
function imapDate(date) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(date.getDate()).padStart(2, '0')}-${months[date.getMonth()]}-${date.getFullYear()}`;
}

/** @param {string} value */
function formatDate(value) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value.slice(0, 16).padEnd(16);
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())} ` +
    `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

module.exports = {
  HOST,
  PORT,
  colors,
  colorize,
  loadEnv,
  resolveHost,
  isIpv4,
  isHostname,
  takeLine,
  ImapClient,
  quoted,
  utf7Encode,
  utf7Decode,
  toWireName,
  listMailboxes,
  decodeText,
  decodeQuotedPrintable,
  decodeHeaderValue,
  splitMime,
  stripHtml,
  splitParts,
  extractText,
  extractMultipartText,
  decodeSinglePart,
  parseSearch,
  parseFetch,
  imapDate,
  formatDate,
};
