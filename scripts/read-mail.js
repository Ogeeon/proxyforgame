#!/usr/bin/env node

/**
 * Reads the feedback mailbox over IMAP, so the site's contact forms can be
 * answered without opening Gmail.
 *
 * Both forms in www/api/mail.inc.php hand their message to MAIL_RECIPIENT over
 * SMTP; this is the other end of that pipe. The mailbox is opened with EXAMINE
 * and every fetch uses BODY.PEEK, so nothing here marks a message as read or
 * changes the mailbox in any way - the script is strictly a reader. Moving
 * messages between labels is scripts/mail-move.js, and that one needs the
 * user's explicit approval before it runs (CLAUDE.md).
 *
 * Credentials come from IMAP_USER / IMAP_PASS in .env (a Gmail app password,
 * which needs 2-step verification on the account). They are never printed.
 *
 * The IMAP client lives in scripts/imap-lib.js, hand-rolled against node:tls
 * rather than pulled from npm: the protocol surface needed here is four
 * commands, and an app password grants full mailbox access, which is not a
 * thing to hand to a dependency tree for convenience.
 *
 * Run:
 *   node scripts/read-mail.js                    # 20 newest, one line each
 *   node scripts/read-mail.js --site             # only the two contact forms
 *   node scripts/read-mail.js --since 2026-08-01
 *   node scripts/read-mail.js --search "expedition"   # Gmail search syntax
 *   node scripts/read-mail.js --uid 4212 --full  # one message, whole body
 *   node scripts/read-mail.js --body             # list plus a body excerpt
 *   node scripts/read-mail.js --json             # machine-readable
 */

const {
  HOST,
  PORT,
  colors,
  colorize,
  loadEnv,
  resolveHost,
  ImapClient,
  quoted,
  toWireName,
  decodeHeaderValue,
  splitMime,
  extractText,
  parseSearch,
  parseFetch,
  imapDate,
  formatDate,
} = require('./imap-lib');

const EXCERPT = 400;

// The subjects sendOrFail() in www/api/mail.inc.php uses, and what to call them.
const SITE_SUBJECTS = [
  ['New feedback from ProxyForGame site', 'typo report'],
  ['New email from ProxyForGame site', 'contact form'],
];

/* ----------------------------------------------------------------- the reader */

/** @param {string[]} argv */
function parseArgs(argv) {
  const options = {
    limit: 20,
    site: false,
    body: false,
    full: false,
    json: false,
    help: false,
    /** @type {string|null} */ since: null,
    /** @type {string|null} */ search: null,
    /** @type {number|null} */ uid: null,
    mailbox: 'INBOX',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      i += 1;
      return argv[i] || '';
    };
    if (arg === '--site') options.site = true;
    else if (arg === '--body') options.body = true;
    else if (arg === '--full') { options.full = true; options.body = true; }
    else if (arg === '--json') options.json = true;
    else if (arg === '--since') options.since = next();
    else if (arg === '--search') options.search = next();
    else if (arg === '--uid') options.uid = Number(next());
    else if (arg === '--mailbox') options.mailbox = next();
    else if (arg === '--limit') options.limit = Number(next());
    else if (arg === '--help' || arg === '-h') options.help = true;
    else throw new Error(`unknown option: ${arg}`);
  }
  return options;
}

const USAGE = `Usage: node scripts/read-mail.js [options]

  --site            only the messages the site's contact forms send
  --since <date>    messages received on or after YYYY-MM-DD
  --search <query>  Gmail search syntax (X-GM-RAW)
  --uid <n>         one message by its UID
  --limit <n>       how many newest messages to list (default 20)
  --body            add a ${EXCERPT}-character excerpt of each body
  --full            add the whole body
  --mailbox <name>  default INBOX; a Gmail label works too, in any language
  --json            machine-readable output

Credentials: IMAP_USER / IMAP_PASS in .env (a Gmail app password).`;

/**
 * Builds the IMAP search key. --search wins, then --site and --since combine;
 * with none of them the newest --limit messages are listed.
 * @param {ReturnType<typeof parseArgs>} options
 * @returns {{command: string, literal?: Buffer}}
 */
function searchCommand(options) {
  if (options.search !== null) {
    return {
      command: 'UID SEARCH CHARSET UTF-8 X-GM-RAW',
      literal: Buffer.from(options.search, 'utf8'),
    };
  }
  /** @type {string[]} */
  const keys = [];
  if (options.since !== null) {
    const since = new Date(options.since);
    if (Number.isNaN(since.getTime())) throw new Error(`--since is not a date: ${options.since}`);
    keys.push(`SINCE ${imapDate(since)}`);
  }
  if (options.site) {
    // OR takes exactly two arguments, so it goes in front of both subjects.
    const [first, second] = SITE_SUBJECTS;
    keys.push(`OR SUBJECT ${quoted(first[0])} SUBJECT ${quoted(second[0])}`);
  }
  return { command: `UID SEARCH ${keys.length === 0 ? 'ALL' : keys.join(' ')}` };
}

/** @param {string} subject */
function labelFor(subject) {
  const known = SITE_SUBJECTS.find(([text]) => subject.startsWith(text));
  return known ? known[1] : null;
}

/**
 * Fetches and decodes the given messages, newest first.
 * @param {ImapClient} client
 * @param {number[]} uids
 * @param {ReturnType<typeof parseArgs>} options
 */
async function fetchMessages(client, uids, options) {
  // Headers for the list, the whole message only when a body is wanted, so a
  // plain listing stays one small fetch.
  const wantsBody = options.body || options.uid !== null;
  const item = wantsBody
    ? 'BODY.PEEK[]'
    : 'BODY.PEEK[HEADER.FIELDS (DATE FROM SUBJECT)]';
  const fetched = parseFetch(await client.send(`UID FETCH ${uids.join(',')} (UID ${item})`));

  return fetched.map(({ uid, raw }) => {
    const { headers } = splitMime(raw);
    const subject = decodeHeaderValue(headers.subject || '(no subject)');
    const text = wantsBody ? extractText(raw).replaceAll('\r\n', '\n').trim() : '';
    return {
      uid,
      date: headers.date || '',
      from: decodeHeaderValue(headers.from || ''),
      subject,
      kind: labelFor(subject),
      body: options.full || !wantsBody ? text : text.slice(0, EXCERPT),
      truncated: wantsBody && !options.full && text.length > EXCERPT,
    };
  }).sort((a, b) => b.uid - a.uid);
}

/** @param {Awaited<ReturnType<typeof fetchMessages>>} messages */
function printMessages(messages) {
  for (const message of messages) {
    const kind = message.kind === null ? '' : colorize(` [${message.kind}]`, colors.green);
    const uid = colorize(`#${message.uid}`, colors.gray);
    const date = colorize(formatDate(message.date), colors.cyan);
    console.log(`${uid}  ${date}  ${colorize(message.from, colors.yellow)}`);
    console.log(`        ${colorize(message.subject, colors.bold)}${kind}`);
    if (message.body !== '') {
      console.log(message.body.split('\n').map((line) => `        ${line}`).join('\n'));
      if (message.truncated) console.log(colorize('        ... (--full for the rest)', colors.gray));
    }
    console.log('');
  }
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`${err instanceof Error ? err.message : err}\n\n${USAGE}`);
    process.exitCode = 2;
    return;
  }
  if (options.help) {
    console.log(USAGE);
    return;
  }

  const env = loadEnv();
  const user = process.env.IMAP_USER || env.IMAP_USER;
  const pass = process.env.IMAP_PASS || env.IMAP_PASS;
  if (!user || !pass) {
    console.error('IMAP_USER / IMAP_PASS are not set. Add them to .env - see .env.example.');
    process.exitCode = 2;
    return;
  }

  const client = new ImapClient();
  await client.connect(HOST, PORT, await resolveHost(HOST));
  try {
    await client.send(`LOGIN ${quoted(user)} ${quoted(pass)}`);
    // EXAMINE, not SELECT: read-only, so nothing here can touch the mailbox.
    await client.send(`EXAMINE ${quoted(toWireName(options.mailbox))}`);

    /** @type {number[]} */
    let uids;
    if (options.uid !== null) {
      uids = [options.uid];
    } else {
      const query = searchCommand(options);
      uids = parseSearch(await client.send(query.command, query.literal)).slice(-options.limit);
    }

    if (uids.length === 0) {
      console.log(options.json ? '[]' : 'No messages matched.');
      return;
    }

    const messages = await fetchMessages(client, uids, options);
    if (options.json) {
      console.log(JSON.stringify(messages, null, 2));
      return;
    }
    printMessages(messages);
    console.log(colorize(`${messages.length} message(s) from ${options.mailbox} as ${user}`, colors.gray));
  } finally {
    await client.logout();
  }
}

main().catch((err) => {
  console.error(`read-mail: ${err instanceof Error ? err.message : err}`);
  process.exitCode = 1;
});
