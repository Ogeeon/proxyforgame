#!/usr/bin/env node

/**
 * Moves messages between Gmail labels over IMAP - the one tool that changes
 * the feedback mailbox (scripts/read-mail.js is a strict reader, and the
 * shared client lives in scripts/imap-lib.js).
 *
 * APPROVAL RULE: an agent must never run this script without the user's
 * explicit approval of that exact move - the UIDs, the source label and the
 * destination label (CLAUDE.md). The dry run prints exactly that plan; --apply
 * is the execution and is gated behind it by default.
 *
 * In Gmail a folder is a label, so "move" is a COPY onto the destination label
 * followed by a removal from the source one (STORE \Deleted + UID EXPUNGE).
 * The messages stay in the account; only their labels change. Moving out of
 * INBOX therefore archives, it does not delete.
 *
 * The Gmail system folders ([Gmail]/... - All Mail, Trash, Spam and friends)
 * are refused as both source and destination: an EXPUNGE there destroys the
 * message instead of relabelling it.
 *
 * Mailbox names are accepted as Gmail displays them, in any language, or in
 * the wire form --list prints; IMAP's modified UTF-7 is applied internally.
 *
 * Credentials are the read-mail.js ones: IMAP_USER / IMAP_PASS in .env (a
 * Gmail app password). They are never printed.
 *
 * Run:
 *   node scripts/mail-move.js --list
 *   node scripts/mail-move.js --uids 33,38 --mailbox "Bug reports" --to "Done"
 *   node scripts/mail-move.js --uids 33,38 --mailbox "Bug reports" --to "Done" --apply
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
  utf7Decode,
  listMailboxes,
  decodeHeaderValue,
  splitMime,
  parseFetch,
  formatDate,
} = require('./imap-lib');

/** @param {string[]} argv */
function parseArgs(argv) {
  const options = {
    list: false,
    apply: false,
    help: false,
    /** @type {number[]} */ uids: [],
    /** @type {string|null} */ to: null,
    mailbox: 'INBOX',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      i += 1;
      return argv[i] || '';
    };
    if (arg === '--list') options.list = true;
    else if (arg === '--apply') options.apply = true;
    else if (arg === '--mailbox') options.mailbox = next();
    else if (arg === '--to') options.to = next();
    else if (arg === '--uids') {
      options.uids = next().split(',').map((part) => {
        const uid = Number(part.trim());
        if (!Number.isInteger(uid) || uid <= 0) {
          throw new Error(`--uids wants positive integers, got "${part.trim()}"`);
        }
        return uid;
      });
    } else if (arg === '--help' || arg === '-h') options.help = true;
    else throw new Error(`unknown option: ${arg}`);
  }
  return options;
}

const USAGE = `Usage: node scripts/mail-move.js --uids <n[,n...]> --to <label> [--mailbox <label>] [--apply]
       node scripts/mail-move.js --list

  --list             list the mailboxes (Gmail labels) and exit
  --uids <list>      UIDs to move, comma-separated (read-mail.js shows them)
  --mailbox <name>   source mailbox; default INBOX
  --to <name>        destination label; created when it does not exist
  --apply            perform the move; without it the run only prints the plan

Names are given as Gmail displays them, in any language, or in the wire form
--list prints. The Gmail system folders ([Gmail]/...) are refused: expunging
there destroys a message instead of relabelling it.

CHANGES THE MAILBOX. An agent runs this only on the user's explicit approval
of the exact move, and shows the dry-run plan first (CLAUDE.md).

Credentials: IMAP_USER / IMAP_PASS in .env (a Gmail app password).`;

/**
 * The plan lines for the messages about to move: date, sender and subject,
 * read off their headers without marking anything seen.
 * @param {ImapClient} client
 * @param {number[]} uids
 * @returns {Promise<Map<number, Buffer>>} header bytes per requested UID
 */
async function fetchHeaders(client, uids) {
  const lines = await client.send(
    `UID FETCH ${uids.join(',')} (UID BODY.PEEK[HEADER.FIELDS (DATE FROM SUBJECT)])`);
  /** @type {Map<number, Buffer>} */
  const found = new Map();
  for (const { uid, raw } of parseFetch(lines)) found.set(uid, raw);
  return found;
}

/** @param {Buffer} raw */
function describeMessage(raw) {
  const { headers } = splitMime(raw);
  const subject = decodeHeaderValue(headers.subject || '(no subject)');
  const from = decodeHeaderValue(headers.from || '');
  return `${colorize(formatDate(headers.date || ''), colors.cyan)}  ` +
    `${colorize(from, colors.yellow)}  ${colorize(subject, colors.bold)}`;
}

/** @param {string} what @param {string} name */
function refuseSystemFolder(what, name) {
  if (name.startsWith('[Gmail]')) {
    throw new Error(`the ${what} must be a label, not a Gmail system folder: "${name}"`);
  }
}

/**
 * Prints every mailbox with both of its names.
 * @param {ImapClient} client
 */
async function printMailboxes(client) {
  for (const mailbox of await listMailboxes(client)) {
    const flags = mailbox.flags.length === 0 ? '' : colorize(` (${mailbox.flags.join(' ')})`, colors.gray);
    console.log(`${mailbox.label}${flags}`);
    if (mailbox.name !== mailbox.label) {
      console.log(colorize(`    wire: ${mailbox.name}`, colors.gray));
    }
  }
}

/**
 * Resolves the two mailbox names, opens the source and fetches the headers of
 * the messages the UIDs select. Everything that can still abort the run
 * happens here, before anything is touched.
 * @param {ImapClient} client
 * @param {ReturnType<typeof parseArgs>} options
 * @returns {Promise<{source: string, dest: string, uidList: string, found: Map<number, Buffer>}>}
 */
async function prepareMove(client, options) {
  if (options.uids.length === 0) throw new Error('--uids is required (see read-mail.js for the UIDs)');
  if (options.to === null) throw new Error('--to is required (the destination label)');

  const source = toWireName(options.mailbox);
  const dest = toWireName(options.to);
  refuseSystemFolder('source', utf7Decode(source));
  refuseSystemFolder('destination', utf7Decode(dest));
  if (source === dest) throw new Error(`the source and the destination are the same mailbox: "${utf7Decode(source)}"`);

  // The dry run opens the mailbox read-only; only --apply takes it writable.
  await client.send(`${options.apply ? 'SELECT' : 'EXAMINE'} ${quoted(source)}`);

  const found = await fetchHeaders(client, options.uids);
  const missing = options.uids.filter((uid) => !found.has(uid));
  if (missing.length > 0) {
    throw new Error(`no such message(s) in "${utf7Decode(source)}": UID ${missing.join(', ')}`);
  }
  return { source, dest, uidList: options.uids.join(','), found };
}

/**
 * Prints the plan: one line per message, framed by the two labels.
 * @param {number[]} uids
 * @param {{source: string, dest: string, found: Map<number, Buffer>}} plan
 */
function printPlan(uids, plan) {
  const from = utf7Decode(plan.source);
  const to = utf7Decode(plan.dest);
  console.log(`Move ${uids.length} message(s) from "${from}" to "${to}":`);
  for (const uid of uids) {
    const raw = plan.found.get(uid);
    const uidText = colorize(`#${uid}`, colors.gray);
    console.log(`  ${uidText}  ${raw ? describeMessage(raw) : ''}`);
  }
}

/**
 * The move itself: COPY onto the destination label - creating it when Gmail
 * answers TRYCREATE - and only then let the source go.
 * @param {ImapClient} client
 * @param {{uidList: string, dest: string}} plan
 */
async function applyMove(client, plan) {
  const { uidList, dest } = plan;
  try {
    await client.send(`UID COPY ${uidList} ${quoted(dest)}`);
  } catch (err) {
    // Gmail answers TRYCREATE for a label that does not exist yet.
    if (!(err instanceof Error) || !/TRYCREATE/.test(err.message)) throw err;
    await client.send(`CREATE ${quoted(dest)}`);
    console.log(colorize(`Created the label "${utf7Decode(dest)}".`, colors.gray));
    await client.send(`UID COPY ${uidList} ${quoted(dest)}`);
  }
  // Only after the copy is safe on the destination does the source let go.
  const deletedFlag = String.raw`(\Deleted)`;
  await client.send(`UID STORE ${uidList} +FLAGS.SILENT ${deletedFlag}`);
  await client.send(`UID EXPUNGE ${uidList}`);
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

    if (options.list) {
      await printMailboxes(client);
      return;
    }

    const plan = await prepareMove(client, options);
    printPlan(options.uids, plan);
    if (!options.apply) {
      console.log(colorize('\nDry run: nothing was changed. Re-run with --apply to perform this move.', colors.yellow));
      console.log(colorize('An agent needs the user\'s explicit approval of this exact move first (CLAUDE.md).', colors.yellow));
      return;
    }

    await applyMove(client, plan);
    console.log(colorize(`\nMoved ${options.uids.length} message(s) to "${utf7Decode(plan.dest)}".`, colors.green));
  } finally {
    await client.logout();
  }
}

main().catch((err) => {
  console.error(`mail-move: ${err instanceof Error ? err.message : err}`);
  process.exitCode = 1;
});
