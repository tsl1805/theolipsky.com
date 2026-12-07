#!/usr/bin/env node
// Encrypts _stats-src/course.html into stats-practice/index.html.
//
// The output page holds only ciphertext. Visitors type the password, the browser
// derives a key (PBKDF2-SHA256, 600k iterations) and decrypts (AES-256-GCM).
// GitHub Pages has no server-side auth, so this is the strongest option available:
// the course can't be read without the password, but anyone with the page can try
// to guess it offline. Use a long passphrase.
//
// Usage:
//   STATS_PASSWORD='long passphrase' node _stats-src/build.mjs
//   node _stats-src/build.mjs            # prompts for the password (hidden)
//
// The password is never written to disk.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { webcrypto as crypto } from 'node:crypto';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const SRC = join(here, 'course.html');
const OUT = join(root, 'stats-practice', 'index.html');
const ITERATIONS = 600000;

async function promptHidden(question) {
  if (!process.stdin.isTTY) throw new Error('No STATS_PASSWORD set and no terminal to prompt on.');
  process.stdout.write(question);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.setEncoding('utf8');
  return new Promise((resolve, reject) => {
    let buf = '';
    const onData = ch => {
      if (ch === '\r' || ch === '\n' || ch === '\u0004') {
        process.stdin.setRawMode(false); process.stdin.pause(); process.stdin.off('data', onData);
        process.stdout.write('\n'); resolve(buf);
      } else if (ch === '\u0003') { process.stdout.write('\n'); reject(new Error('Cancelled')); }
      else if (ch === '\u007f' || ch === '\b') buf = buf.slice(0, -1);
      else buf += ch;
    };
    process.stdin.on('data', onData);
  });
}

const b64 = buf => Buffer.from(buf).toString('base64');

async function main() {
  let password = process.env.STATS_PASSWORD;
  if (!password) {
    password = await promptHidden('Password for the stats page: ');
    const again = await promptHidden('Type it again: ');
    if (password !== again) throw new Error('Passwords did not match.');
  }
  if (password.length < 12) console.warn('Warning: passwords under 12 characters are easy to guess offline. A 4+ word passphrase is better.');

  const plain = await readFile(SRC, 'utf8');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain));

  const payload = JSON.stringify({ v: 1, iter: ITERATIONS, salt: b64(salt), iv: b64(iv), ct: b64(ct) });
  const page = (await readFile(join(here, 'gate.html'), 'utf8')).replace('__PAYLOAD__', () => payload);
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, page);
  console.log(`Wrote ${OUT} (${Math.round(page.length / 1024)} KB).`);
}

main().catch(e => { console.error(e.message); process.exit(1); });
