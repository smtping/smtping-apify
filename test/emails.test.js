import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addressOf, decodeText, extractEmails } from '../src/emails.js';

const CASES = [
  ["o'brien@example.com", ["o'brien@example.com"]],
  ["'jo@example.com', 'al@example.com'", ['jo@example.com', 'al@example.com']],
  ['"O\'Neil, Jo" <jo.o\'neil+x@example.com>', ["jo.o'neil+x@example.com"]],
  ['a@example.com|b@example.com;c@example.com\td@example.com', ['a@example.com', 'b@example.com', 'c@example.com', 'd@example.com']],
  ['mailto:jo@example.com?subject=x (al@example.com).', ['jo@example.com', 'al@example.com']],
  ['\uFEFFemail\nJO_x-y@Example.com\u200B\njo_x-y@example.com', ['jo_x-y@example.com']],
  ['r&d@example.com josé@müller.example иван@почта.рф', ['r&d@example.com', 'josé@müller.example', 'иван@почта.рф']],
  [`${'x'.repeat(300000)}@ a@example.com`, ['a@example.com']],
];

test('every address of a file is read as it is written', () => {
  for (const [text, want] of CASES) assert.deepEqual(extractEmails(text), want);
});

test('UTF-16 files', () => {
  const le = Buffer.from("\uFEFFName\tEmail\r\nO'Brien\to'brien@example.com\r\n", 'utf16le');
  assert.deepEqual(extractEmails(decodeText(le)), ["o'brien@example.com"]);
  assert.deepEqual(extractEmails(decodeText(Buffer.from(le).swap16())), ["o'brien@example.com"]);
});

test('one entry of the emails field', () => {
  assert.equal(addressOf(' Jo Martin <jo@example.com> '), 'jo@example.com');
  assert.equal(addressOf('mailto:jo@example.com'), 'jo@example.com');
  assert.equal(addressOf("O'Brien@example.com"), "O'Brien@example.com");
  assert.equal(addressOf('jo martin@example.com'), 'jo martin@example.com'); // never turned into another address
  assert.equal(addressOf('example.com'), 'example.com');
});

test('the four checkers use the same file', () => {
  const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
  for (const c of fs.readdirSync(new URL('../checkers', import.meta.url))) assert.equal(read(`../checkers/${c}/src/emails.js`), read('../src/emails.js'), c);
});
