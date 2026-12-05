#!/usr/bin/env node
// SmartCompile licence keys, for the vendor's PC only.
//
//   node scripts/licence-tool.mjs init [--private <file>]
//       Once. Makes the signing key pair. The private key is saved outside this repository
//       (default: <home>/.campus-code-licence/private-key.pem); the public key is written into
//       lib/licence-public-key.mjs, which you then commit. Back the private key up somewhere
//       safe: without it no new keys can be made, and anyone who has it can make keys.
//
//   node scripts/licence-tool.mjs issue --institution "Vignan College" --students 1500 --expires 2027-12-31 [--id VGN-2026-01] [--private <file>]
//       Prints a licence key to send to the college. For a top-up, issue a new key with the
//       new student cap; the college pastes it in over the old one.
//
//   node scripts/licence-tool.mjs show <key>
//       Checks a key against this repository's public key and prints what it holds.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { newKeyPair, signLicence, readLicence, payloadProblem } from '../lib/licence.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicKeyFile = join(root, 'lib', 'licence-public-key.mjs');
const defaultPrivate = join(homedir(), '.campus-code-licence', 'private-key.pem');

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[++i];
    else out._.push(argv[i]);
  }
  return out;
}
const fail = msg => { console.error(msg); process.exit(1); };
const insideRepo = p => { const r = relative(root, resolve(p)); return !r.startsWith('..') && !isAbsolute(r); };

const a = args(process.argv.slice(2));
const command = a._[0];

if (command === 'init') {
  const privatePath = resolve(a.private || defaultPrivate);
  if (insideRepo(privatePath)) fail('The private key must be kept outside the SmartCompile folder, so it can never be committed.');
  if (existsSync(privatePath)) fail(`A private key already exists at ${privatePath}. Not overwriting it: keys already issued depend on it.`);
  const { publicKeyPem, privateKeyPem } = newKeyPair();
  mkdirSync(dirname(privatePath), { recursive: true });
  writeFileSync(privatePath, privateKeyPem, { mode: 0o600 });
  const current = readFileSync(publicKeyFile, 'utf8');
  writeFileSync(publicKeyFile, current.replace(/export const LICENCE_PUBLIC_KEY = [\s\S]*;\s*$/,
    `export const LICENCE_PUBLIC_KEY = ${JSON.stringify(publicKeyPem)};\n`));
  console.log(`Private key saved to ${privatePath} (keep it secret and back it up).`);
  console.log('Public key written to lib/licence-public-key.mjs. Commit that file.');
} else if (command === 'issue') {
  const privatePath = resolve(a.private || defaultPrivate);
  if (!existsSync(privatePath)) fail(`No private key at ${privatePath}. Run "node scripts/licence-tool.mjs init" first.`);
  const payload = {
    id: a.id || undefined,
    institution: a.institution || '',
    studentCap: Number(a.students),
    issuedAt: new Date().toISOString().slice(0, 10),
    expiresAt: a.expires
  };
  const problem = payloadProblem(payload);
  if (problem) fail(`${problem}\nUsage: issue --institution "Name" --students 1500 --expires 2027-12-31 [--id ID]`);
  const key = signLicence(payload, readFileSync(privatePath, 'utf8'));
  const { LICENCE_PUBLIC_KEY } = await import('../lib/licence-public-key.mjs');
  if (LICENCE_PUBLIC_KEY && !readLicence(key, LICENCE_PUBLIC_KEY).ok) {
    fail('This private key does not match lib/licence-public-key.mjs, so the app would reject the key.');
  }
  console.log(`Licence for ${payload.institution}: ${payload.studentCap} students, until ${payload.expiresAt}.\n`);
  console.log(key);
} else if (command === 'show') {
  const { LICENCE_PUBLIC_KEY } = await import('../lib/licence-public-key.mjs');
  const read = readLicence(a._[1], LICENCE_PUBLIC_KEY);
  if (!read.ok) fail(read.error);
  console.log(JSON.stringify(read.licence, null, 2));
} else {
  fail('Usage: node scripts/licence-tool.mjs init | issue --institution "Name" --students N --expires YYYY-MM-DD [--id ID] | show <key>');
}
