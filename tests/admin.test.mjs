import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createPasswordHash, verifyPassword, passwordVersion, tokenHash, sessionIsActive, isSameOrigin } from '../src/lib/admin-security.ts';
import { parseInvoice, parseProfile, lineAmount, invoiceTotal } from '../src/lib/invoice.ts';

const profile = { name: 'Farros', contact: '', website: '', address: '', bankName: '', bankAccount: '', bankHolder: '' };
const invoice = () => ({ number: 'INV/CF/2026/001', issuedOn: '2026-10-29', dueOn: '2026-11-01', clientName: 'CryptoForge', clientContact: '', status: 'unpaid', paidOn: '', paymentMethod: '', notes: '', issuer: profile, lines: [
  { description: 'Termin 1', mode: 'percent', quantity: 30, unitPrice: 9200000 },
  { description: 'Termin 2', mode: 'percent', quantity: 40, unitPrice: 9200000 },
] });

test('password hash verifies exact input, rejects wrong password and malformed hashes', async () => {
  const hash = await createPasswordHash('Abcd123!');
  assert.equal(await verifyPassword('Abcd123!', hash), true);
  assert.equal(await verifyPassword('Abcd123! ', hash), false);
  assert.equal(await verifyPassword('wrong', hash), false);
  for (const bad of ['', 'plaintext', 'scrypt$999999999$8$1$x$y']) assert.equal(await verifyPassword('anything', bad), false);
  await assert.rejects(() => createPasswordHash('1234567'));
  await assert.rejects(() => createPasswordHash('x'.repeat(257)));
});

test('password rotation changes session version and tokens are stored as digests', () => {
  assert.notEqual(passwordVersion('old'), passwordVersion('new'));
  assert.equal(tokenHash('token').length, 64);
  assert.notEqual(tokenHash('token'), tokenHash('other'));
});

test('password hash survives Next.js environment expansion unchanged', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'eln-admin-env-'));
  try {
    const hash = await createPasswordHash('environment round trip password');
    await writeFile(join(directory, '.env.local'), `ADMIN_PASSWORD_HASH=${hash}\n`);
    const require = createRequire(import.meta.url);
    const childEnv = { ...process.env, EXPECTED_HASH: hash };
    delete childEnv.ADMIN_PASSWORD_HASH;
    const script = `require(${JSON.stringify(require.resolve('@next/env'))}).loadEnvConfig(process.argv[1], true, {info(){},error(){}}, true); process.exit(process.env.ADMIN_PASSWORD_HASH === process.env.EXPECTED_HASH ? 0 : 1);`;
    const result = spawnSync(process.execPath, ['-e', script, directory], { env: childEnv, encoding: 'utf8' });
    assert.equal(result.status, 0, 'Next.js must not expand parts of the credential hash');
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('password setup rejects piped credentials without modifying an existing environment file', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'eln-admin-setup-'));
  try {
    const path = join(directory, '.env.local');
    const original = 'UNRELATED_VALUE=keep-this-value\n';
    await writeFile(path, original);
    const script = new URL('../scripts/set-admin-password.mjs', import.meta.url);
    const result = spawnSync(process.execPath, [fileURLToPath(script)], { cwd: directory, input: 'piped test password', encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /terminal interaktif/);
    assert.ok(!result.stdout.includes('piped test password'));
    assert.equal(await readFile(path, 'utf8'), original);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('sessions expire at idle and absolute boundaries and after password rotation', () => {
  const now = Date.parse('2026-11-03T10:00:00Z');
  const session = { createdAt: now - 3600000, lastSeenAt: now - 60000, expiresAt: now + 3600000, passwordVersion: 'v1' };
  assert.equal(sessionIsActive(session, 'v1', now), true);
  assert.equal(sessionIsActive({ ...session, lastSeenAt: now - 1800000 }, 'v1', now), false);
  assert.equal(sessionIsActive({ ...session, expiresAt: now }, 'v1', now), false);
  assert.equal(sessionIsActive({ ...session, createdAt: now - 28800000 }, 'v1', now), false);
  assert.equal(sessionIsActive(session, 'v2', now), false);
  assert.equal(sessionIsActive({ ...session, lastSeenAt: NaN }, 'v1', now), false);
});

test('writes require an exact configured origin, including its port', () => {
  assert.equal(isSameOrigin('https://eln-portofolio.vercel.app', 'https://eln-portofolio.vercel.app'), true);
  for (const origin of [null, 'null', 'https://evil.test', 'https://eln-portofolio.vercel.app.evil.test', 'https://eln-portofolio.vercel.app:444']) assert.equal(isSameOrigin(origin, 'https://eln-portofolio.vercel.app'), false);
  assert.equal(isSameOrigin('http://localhost:3001', ''), false);
});

test('reference invoice calculates 30% and 40% of Rp9.200.000 independently', () => {
  const parsed = parseInvoice(invoice());
  assert.equal(lineAmount(parsed.lines[0]), 2760000);
  assert.equal(lineAmount(parsed.lines[1]), 3680000);
  assert.equal(invoiceTotal(parsed.lines), 6440000);
});

test('round displayed line amounts before summing and support quantities and fixed amounts', () => {
  assert.equal(invoiceTotal([
    { description: 'A', mode: 'percent', quantity: 50, unitPrice: 101 },
    { description: 'B', mode: 'percent', quantity: 50, unitPrice: 101 },
  ]), 102);
  assert.equal(lineAmount({ description: 'A', mode: 'quantity', quantity: 1.25, unitPrice: 1000 }), 1250);
  assert.equal(lineAmount({ description: 'A', mode: 'fixed', quantity: 1, unitPrice: 25000 }), 25000);
});

test('reject invalid money, percentage, empty lines, excessive totals and fractional rupiah', () => {
  for (const change of [{ quantity: -1 }, { quantity: 0 }, { quantity: 100.01 }, { quantity: 0.001 }, { unitPrice: -1 }, { unitPrice: 1.5 }, { unitPrice: Infinity }, { mode: 'other' }]) {
    const data = invoice(); Object.assign(data.lines[0], change);
    assert.throws(() => parseInvoice(data));
  }
  assert.throws(() => parseInvoice({ ...invoice(), lines: [] }));
  assert.throws(() => parseInvoice({ ...invoice(), lines: [{ description: 'A', mode: 'quantity', quantity: 1000000, unitPrice: 1000000000000 }] }));
});

test('validate actual calendar dates, required client, payment details and revisions', () => {
  for (const change of [{ issuedOn: '2026-02-30' }, { dueOn: '2026-10-01' }, { clientName: ' ' }, { status: 'paid' }, { id: 'bad' }, { id: '417ea833-6601-4c7a-af78-167305151b30' }]) assert.throws(() => parseInvoice({ ...invoice(), ...change }));
  const paid = parseInvoice({ ...invoice(), status: 'paid', paidOn: '2026-10-29', paymentMethod: 'Transfer bank' });
  assert.equal(paid.status, 'paid');
  assert.throws(() => parseProfile({ ...profile, name: '' }));
  assert.throws(() => parseInvoice(null));
  assert.throws(() => parseInvoice([]));
});
