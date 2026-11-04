import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:net';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createPasswordHash } from '../src/lib/admin-security.ts';

const require = createRequire(import.meta.url);

test('published invoices keep a fixed copy, escape content and deny revoked or unauthorized access', async () => {
  const listener = createServer();
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const origin = `http://localhost:${port}`;
  const password = 'temporary sharing test credential';
  const hash = await createPasswordHash(password);
  const id = '21f6de42-6740-4e1c-a2aa-69d3819f0921';
  const revision = 'a37a788d-3f2d-49c2-bc41-9286ff24dd4c';
  const invoice = { number: 'INV/SHARE/001', issuedOn: '2026-11-04', dueOn: '', clientName: 'Original client <script>alert(1)</script>', clientContact: '', status: 'unpaid', paidOn: '', paymentMethod: '', notes: '', issuer: { name: 'Test issuer', contact: '', website: '', address: '', bankName: 'Test bank', bankAccount: '123456789012345', bankHolder: 'Test issuer' }, lines: [{ description: 'Fixed scope', mode: 'fixed', quantity: 1, unitPrice: 250000 }] };
  const fixture = `
    let session;
    let shareReads = 0;
    let source = { id: ${JSON.stringify(id)}, revision: ${JSON.stringify(revision)}, number: 'INV/SHARE/001', data: ${JSON.stringify(invoice)}, updated_at: new Date().toISOString() };
    const shares = [];
    const nativeFetch = globalThis.fetch;
    globalThis.fetch = async (input, options) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (!url.pathname.startsWith('/rest/v1/')) return nativeFetch(input, options);
      const method = options?.method || 'GET';
      const body = options?.body ? JSON.parse(options.body) : null;
      const matches = row => [...url.searchParams].every(([key, value]) => {
        if (value.startsWith('eq.')) return String(row[key]) === value.slice(3);
        if (value === 'is.null') return row[key] == null;
        if (value.startsWith('in.')) return value.slice(4, -1).split(',').includes(String(row[key]));
        return true;
      });
      const respond = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
      if (url.pathname.endsWith('/rpc/eln_admin_allow_login')) return respond(true);
      let rows;
      if (url.pathname.endsWith('/eln_admin_sessions')) {
        if (method === 'POST') session = { ...body, created_at: new Date().toISOString(), last_seen_at: new Date().toISOString(), expires_at: new Date(Date.now() + 28800000).toISOString() };
        if (method === 'PATCH') Object.assign(session, body);
        rows = session && matches(session) ? [session] : [];
      } else if (url.pathname.endsWith('/eln_invoices')) {
        rows = matches(source) ? [source] : [];
        if (method === 'PATCH') for (const row of rows) Object.assign(row, body);
        if (method === 'GET' && !url.searchParams.has('id') && source.revision !== ${JSON.stringify(revision)}) {
          rows = Array.from({ length: 200 }, (_, i) => ({ ...source, id: 'bbbbbbbb-bbbb-4bbb-abbb-' + String(i).padStart(12, '0') }));
        }
      } else if (url.pathname.endsWith('/eln_invoice_shares')) {
        if (url.searchParams.get('token') === 'eq.' + 'z'.repeat(43)) return respond({ code: 'XX000', message: 'private-storage-error-fixture' }, 500);
        if (method === 'GET' && shareReads++ === 0) return respond({ code: 'PGRST205', message: 'Sharing migration not yet applied' }, 404);
        if (method === 'POST') {
          if (shares.some(row => row.invoice_id === body.invoice_id && row.invoice_revision === body.invoice_revision && row.revoked_at == null)) return respond({ code: '23505', message: 'Duplicate revision' }, 409);
          shares.push({ ...body, created_at: new Date().toISOString(), revoked_at: null });
          rows = [shares[shares.length - 1]];
        } else {
          rows = shares.filter(matches);
          if (method === 'PATCH') for (const row of rows) Object.assign(row, body);
        }
      } else if (url.pathname.endsWith('/eln_invoice_profile')) rows = [];
      else throw new Error('Unexpected database request in share test');
      if (new Headers(options?.headers).get('accept') === 'application/vnd.pgrst.object+json') {
        return rows.length === 1 ? respond(rows[0]) : respond({ code: 'PGRST116', message: 'Expected one row' }, 406);
      }
      return respond(rows);
    };
  `;
  const child = spawn(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(fixture)}`, require.resolve('next/dist/bin/next'), 'start', '-p', String(port)], {
    env: { ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1', NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:9', SUPABASE_SECRET_KEY: 'test-only-share-key', SUPABASE_SERVICE_ROLE_KEY: '', ADMIN_PASSWORD_HASH: hash, ADMIN_ORIGIN: origin }, stdio: 'ignore',
  });
  let cookie = '';
  const post = (body, authenticated = true) => fetch(origin + '/api/admin', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...(authenticated && cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) });
  try {
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      try { if ((await fetch(origin + '/admin')).status === 200) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.ok(ready);
    assert.equal((await post({ action: 'share-invoice', id, revision }, false)).status, 401);
    const login = await post({ action: 'login', password }, false);
    assert.equal(login.status, 200);
    cookie = login.headers.get('set-cookie').split(';')[0];
    const beforeMigration = await fetch(origin + '/api/admin', { headers: { Cookie: cookie } });
    assert.equal(beforeMigration.status, 200, 'Existing invoices remain accessible before the sharing migration is applied');
    assert.deepEqual((await beforeMigration.json()).shares, []);
    const published = await post({ action: 'share-invoice', id, revision });
    assert.equal(published.status, 200);
    const { share } = await published.json();
    assert.match(share.token, /^[A-Za-z0-9_-]{43}$/);
    assert.equal(share.url, origin + '/invoice/' + share.token);
    const repeated = await (await post({ action: 'share-invoice', id, revision })).json();
    assert.equal(repeated.share.token, share.token, 'Publishing the same active revision reuses its link');
    const page = await fetch(share.url);
    const html = await page.text();
    assert.equal(page.status, 200);
    assert.match(page.headers.get('cache-control'), /no-store/);
    assert.equal(page.headers.get('referrer-policy'), 'no-referrer');
    assert.match(page.headers.get('x-robots-tag'), /noindex/);
    assert.ok(html.includes('Fixed scope') && html.includes('123456789012345'));
    assert.ok(!html.includes('<script>alert(1)</script>'));
    assert.ok(html.includes('href="' + share.url + '"'), 'The fixed document includes its own printable link');
    assert.ok(!html.includes('test-only-share-key') && !html.includes(hash));
    const admin = await (await fetch(origin + '/api/admin', { headers: { Cookie: cookie } })).json();
    assert.equal(admin.shares[0].token, share.token);
    assert.equal(admin.shares[0].invoiceRevision, revision);
    const savedResponse = await post({ action: 'save-invoice', invoice: { ...invoice, id, revision, clientName: 'Later client', lines: [{ description: 'Changed scope', mode: 'fixed', quantity: 1, unitPrice: 900000 }] } });
    assert.equal(savedResponse.status, 200);
    const saved = (await savedResponse.json()).invoice;
    const frozen = await (await fetch(share.url)).text();
    assert.ok(frozen.includes('Fixed scope') && !frozen.includes('Changed scope') && !frozen.includes('Later client'));
    assert.equal((await post({ action: 'share-invoice', id, revision })).status, 409, 'A stale revision cannot publish different content');
    const newer = (await (await post({ action: 'share-invoice', id, revision: saved.revision })).json()).share;
    assert.notEqual(newer.token, share.token);
    const archived = await (await fetch(origin + '/api/admin', { headers: { Cookie: cookie } })).json();
    assert.equal(archived.invoices.length, 200);
    assert.ok(!archived.invoices.some(row => row.id === id));
    assert.ok(archived.shares.some(row => row.token === share.token), 'Active links remain manageable after their invoice leaves the 200 most recent');
    const archivedAdmin = await (await fetch(origin + '/admin', { headers: { Cookie: cookie } })).text();
    assert.ok(archivedAdmin.includes('Link aktif') && archivedAdmin.includes(share.url), 'The invoice list exposes revocation controls for older invoice links');
    assert.equal((await post({ action: 'revoke-share', token: share.token }, false)).status, 401);
    assert.equal((await post({ action: 'revoke-share', token: 'invalid' })).status, 400);
    assert.equal((await fetch(origin + '/invoice/invalid')).status, 404);
    assert.equal((await fetch(origin + '/invoice/' + 'y'.repeat(43))).status, 404);
    const unavailableShare = await fetch(origin + '/invoice/' + 'z'.repeat(43));
    assert.equal(unavailableShare.status, 500);
    const unavailableHtml = await unavailableShare.text();
    assert.ok(!unavailableHtml.includes('Fixed scope') && !unavailableHtml.includes('private-storage-error-fixture'));
    assert.equal((await post({ action: 'revoke-share', token: share.token })).status, 200);
    assert.equal((await post({ action: 'revoke-share', token: share.token })).status, 200);
    const revoked = await fetch(share.url);
    assert.equal(revoked.status, 404);
    assert.ok(!(await revoked.text()).includes('Fixed scope'));
    const newerPage = await fetch(newer.url);
    assert.equal(newerPage.status, 200);
    assert.ok((await newerPage.text()).includes('Changed scope'));
  } finally {
    child.kill();
    await new Promise(resolve => { if (child.exitCode !== null) resolve(); else child.once('close', resolve); });
  }
});

test('production routes enforce auth, origin, body bounds, private caching and secure cookies', async () => {
  const listener = createServer();
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const origin = `http://localhost:${port}`;
  const hash = await createPasswordHash('temporary HTTP test credential');
  const sensitive = ['private-password-fixture', 'private-token-fixture', 'private-invoice-fixture', 'private-version-fixture', 'a'.repeat(43), 'b'.repeat(43)];
  // Next.js inlines the public database URL at build time. Intercept the external
  // RPC boundary so this test cannot contact the configured project.
  const fixture = `
    let calls = 0;
    let sessionReads = 0;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (input, options) => {
      const url = input instanceof Request ? input.url : String(input);
      const path = new URL(url).pathname;
      if (path.startsWith('/rest/v1/')) {
        if (path.endsWith('/eln_admin_sessions')) {
          const data = sessionReads++ === 0 ? [] : [{
            created_at: '2000-01-01T00:00:00Z', last_seen_at: '2000-01-01T00:00:00Z',
            expires_at: '2000-01-01T08:00:00Z', password_version: 'private-version-fixture'
          }];
          return new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        if (!url.endsWith('/rpc/eln_admin_allow_login')) throw new Error('Unexpected database request in HTTP test');
        return new Response(JSON.stringify({
          code: calls++ === 0 ? 'PGRST202' : 'private-injected-code-fixture\\n[forged-log]',
          message: ${JSON.stringify(sensitive[0])}, details: ${JSON.stringify(sensitive[1])}, hint: ${JSON.stringify(sensitive[2])}
        }), { status: 404, headers: { 'Content-Type': 'application/json' } });
      }
      return originalFetch(input, options);
    };
  `;
  const child = spawn(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(fixture)}`, require.resolve('next/dist/bin/next'), 'start', '-p', String(port)], {
    env: { ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1', NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:9', SUPABASE_SECRET_KEY: 'test-only-server-key', SUPABASE_SERVICE_ROLE_KEY: '', ADMIN_PASSWORD_HASH: hash, ADMIN_ORIGIN: origin },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logs = '';
  child.stdout.on('data', chunk => { logs += chunk; });
  child.stderr.on('data', chunk => { logs += chunk; });
  async function post(body, headers = {}) {
    return fetch(origin + '/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  }
  try {
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      try { if ((await fetch(origin + '/admin')).status === 200) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.equal(ready, true, 'Production server must start');
    const page = await fetch(origin + '/admin');
    const html = await page.text();
    assert.ok(html.includes('name="password"'));
    assert.ok(html.includes('autoComplete="current-password"'));
    assert.ok(html.includes('noindex'));
    assert.ok(!html.includes('test-only-server-key') && !html.includes(hash));
    assert.ok(!html.includes('id="projects"'));
    assert.match(page.headers.get('cache-control'), /no-store/);
    assert.equal(page.headers.get('x-frame-options'), 'DENY');
    assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    assert.equal((await fetch(origin + '/api/admin')).status, 401);
    assert.equal((await fetch(origin + '/api/admin', { headers: { Cookie: '__Host-eln_admin=invalid' } })).status, 401);
    assert.equal((await fetch(origin + '/api/admin', { headers: { Cookie: '__Host-eln_admin=' + 'a'.repeat(43) } })).status, 401);
    assert.equal((await fetch(origin + '/api/admin', { headers: { Cookie: '__Host-eln_admin=' + 'b'.repeat(43) } })).status, 401);
    assert.equal((await post({ action: 'login', password: 'wrong' }, { Origin: 'https://evil.test' })).status, 403);
    assert.equal((await fetch(origin + '/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 403);
    assert.equal((await post('{}', { 'Content-Type': 'text/plain' })).status, 415);
    assert.equal((await post('{')).status, 400);
    assert.equal((await post('[]')).status, 400);
    assert.equal((await post({ action: 'login', password: '' })).status, 400);
    assert.equal((await post({ action: 'login', password: 'x'.repeat(256), extra: 'x'.repeat(65536) })).status, 413);
    assert.equal((await post({ action: 'save-invoice', invoice: {} })).status, 401);
    assert.equal((await post({ action: 'save-profile', profile: {}, revision: '' })).status, 401);
    const unavailable = await post({ action: 'login', password: 'temporary HTTP test credential' });
    assert.equal(unavailable.status, 503, 'An unavailable database must never grant access');
    assert.equal(unavailable.headers.get('set-cookie'), null);
    assert.ok(!(await unavailable.text()).includes('PGRST202'), 'Database diagnostics stay server-side');
    assert.equal((await post({ action: 'login', password: 'temporary HTTP test credential' })).status, 503);
    const logout = await post({ action: 'logout' });
    assert.equal(logout.status, 200);
    const deletion = logout.headers.get('set-cookie');
    assert.match(deletion, /__Host-eln_admin=/);
    assert.match(deletion, /Secure/i);
    assert.match(deletion, /HttpOnly/i);
    assert.match(deletion, /SameSite=strict/i);
    assert.match(deletion, /Path=\//i);
    const publicPage = await (await fetch(origin)).text();
    assert.ok(publicPage.includes('id="projects"'));
    assert.ok(!publicPage.includes('href="/admin"'));
  } finally {
    child.kill();
    await new Promise(resolve => { if (child.exitCode !== null) resolve(); else child.once('close', resolve); });
  }
  assert.match(logs, /\[admin-storage\].*"operation":"login-limit".*"status":404.*"code":"PGRST202"/);
  assert.match(logs, /\[admin-storage\].*"code":"UNKNOWN"/);
  assert.match(logs, /\[admin-session\].*"reason":"cookie-missing"/);
  assert.match(logs, /\[admin-session\].*"reason":"cookie-invalid"/);
  assert.match(logs, /\[admin-session\].*"reason":"session-missing"/);
  assert.match(logs, /\[admin-session\].*"reason":"session-inactive".*"versionMatches":false/);
  for (const secret of [...sensitive, 'private-injected-code-fixture', 'temporary HTTP test credential', 'test-only-server-key', hash]) {
    assert.ok(!logs.includes(secret), 'Logs must exclude credentials, invoice data and untrusted error text');
  }
});
