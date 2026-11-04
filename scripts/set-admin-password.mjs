import { emitKeypressEvents } from 'node:readline';
import { readFile, writeFile, rename, lstat, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { createPasswordHash } from '../src/lib/admin-security.ts';

async function secret(prompt) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error('Jalankan langsung di terminal interaktif. Password tidak diterima lewat argumen atau pipe.');
  process.stdout.write(prompt);
  emitKeypressEvents(process.stdin);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  return new Promise((resolveSecret, reject) => {
    let value = '';
    function finish(error) {
      process.stdin.off('keypress', onKey);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write('\n');
      if (error) reject(error); else resolveSecret(value);
    }
    function onKey(text, key = {}) {
      if (key.ctrl && key.name === 'c') return finish(new Error('Dibatalkan. Tidak ada file yang diubah.'));
      if (key.name === 'return' || key.name === 'enter') return finish();
      if (key.name === 'backspace') value = Array.from(value).slice(0, -1).join('');
      else if (text && !key.ctrl && !key.meta && !/[\x00-\x1f\x7f]/.test(text)) value += text;
    }
    process.stdin.on('keypress', onKey);
  });
}

try {
  const password = await secret('Password admin baru (minimal 8 karakter, input disembunyikan): ');
  const confirmation = await secret('Ulangi password: ');
  if (password !== confirmation) throw new Error('Konfirmasi password tidak sama. File tidak diubah.');
  const hash = await createPasswordHash(password);
  const target = resolve('.env.local');
  const info = await lstat(target).catch(error => { if (error.code !== 'ENOENT') throw error; return null; });
  if (info?.isSymbolicLink()) throw new Error('.env.local berupa symlink. File tidak diubah.');
  const original = info ? await readFile(target, 'utf8') : '';
  const lines = original.split(/\r?\n/).filter(line => !/^\s*(?:export\s+)?ADMIN_PASSWORD_HASH\s*=/.test(line));
  const content = lines.join('\n').replace(/\n*$/, '') + '\nADMIN_PASSWORD_HASH=' + hash + '\n';
  const temporary = target + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, content, { mode: 0o600, flag: 'wx' });
    await rename(temporary, target);
  } catch (error) { await unlink(temporary).catch(() => {}); throw error; }
  console.log('Hash tersimpan di .env.local. Nilai variabel lain dipertahankan. Restart aplikasi; session dengan password lama tidak berlaku.');
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Password gagal disimpan.');
  process.exitCode = 1;
}
