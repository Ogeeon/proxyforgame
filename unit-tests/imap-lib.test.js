'use strict';

// Tests for the pure parts of scripts/imap-lib.js: the modified UTF-7 mailbox
// name codec and the IMAP response line splitter. The label vectors are taken
// from a live LIST response of the feedback account, whose Gmail is Russian -
// that is the case the codec exists for (Gmail localises label names, and IMAP
// carries them encoded).

const { describe, it } = require('node:test');
const { expect } = require('./expect');
const { utf7Encode, utf7Decode, toWireName, takeLine } = require('../scripts/imap-lib.js');

describe('imap-lib: modified UTF-7 mailbox names', () => {
    // [as Gmail displays it, as it travels the wire]
    const VECTORS = [
        ['INBOX', 'INBOX'],
        ['Tom & Jerry', 'Tom &- Jerry'],
        ['Багрепорты', '&BBEEMAQzBEAENQQ,BD4EQARCBEs-'],
        ['Обработано', '&BB4EMQRABDAEMQQ+BEIEMAQ9BD4-'],
        ['Корректировки', '&BBoEPgRABEAENQQ6BEIEOARABD4EMgQ6BDg-'],
        ['Локализ. правки', '&BBsEPgQ6BDAEOwQ4BDc-. &BD8EQAQwBDIEOgQ4-'],
        ['[Gmail]/Вся почта', '[Gmail]/&BBIEQQRP- &BD8EPgRHBEIEMA-'],
        // A code point past the BMP travels as its UTF-16 surrogate pair.
        ['почта 😀', '&BD8EPgRHBEIEMA- &2D3eAA-'],
    ];

    for (const [label, wire] of VECTORS) {
        it(`encodes "${label}"`, () => {
            expect(utf7Encode(label)).toBe(wire);
        });
        it(`decodes "${wire}"`, () => {
            expect(utf7Decode(wire)).toBe(label);
        });
    }

    it('round-trips every vector both ways', () => {
        for (const [label, wire] of VECTORS) {
            expect(utf7Decode(utf7Encode(label))).toBe(label);
            expect(utf7Encode(utf7Decode(wire))).toBe(wire);
        }
    });

    it('an ampersand becomes "&-", and "&-" comes back', () => {
        expect(utf7Encode('&')).toBe('&-');
        expect(utf7Decode('&-')).toBe('&');
    });

    it('toWireName passes a wire name through and encodes a display name', () => {
        expect(toWireName('&BB4EMQRABDAEMQQ+BEIEMAQ9BD4-')).toBe('&BB4EMQRABDAEMQQ+BEIEMAQ9BD4-');
        expect(toWireName('Обработано')).toBe('&BB4EMQRABDAEMQQ+BEIEMAQ9BD4-');
        expect(toWireName('INBOX')).toBe('INBOX');
    });
});

describe('imap-lib: takeLine', () => {
    it('returns null while the line is incomplete', () => {
        expect(takeLine(Buffer.from('* OK still coming'))).toBeNull();
    });

    it('splits one line and leaves the rest', () => {
        const line = takeLine(Buffer.from('* OK ready\r\nleftover'));
        expect(line?.text).toBe('* OK ready');
        expect(line?.literals).toHaveLength(0);
        expect(line?.rest.toString('latin1')).toBe('leftover');
    });

    it('follows a literal and keeps its bytes', () => {
        const line = takeLine(Buffer.from('* 1 FETCH (UID 5 BODY[] {3}\r\nabc)\r\ntail'));
        // The literal's bytes stay a Buffer; only the framing joins the text.
        expect(line?.text).toBe('* 1 FETCH (UID 5 BODY[] {3})');
        expect(line?.literals).toHaveLength(1);
        expect(line?.literals[0].toString('latin1')).toBe('abc');
        expect(line?.rest.toString('latin1')).toBe('tail');
    });

    it('waits for a literal that has not fully arrived', () => {
        expect(takeLine(Buffer.from('* 1 FETCH (BODY[] {5}\r\nab'))).toBeNull();
    });
});
