#!/usr/bin/env node
/**
 * Generates an RS256 key pair for access tokens.
 *   - apps/api     needs BOTH keys (it signs tokens)
 *   - apps/signals needs ONLY the public key (it verifies tokens)
 *
 * Usage: npm run keys:generate
 * Writes keys/jwt-private.pem and keys/jwt-public.pem (git-ignored) and prints
 * single-line base64 values you can paste into .env files or your host's secret manager.
 */
import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const outDir = join(process.cwd(), 'keys');
const force = process.argv.includes('--force');

if (existsSync(join(outDir, 'jwt-private.pem')) && !force) {
  console.error(
    'keys/jwt-private.pem already exists. Re-run with --force to overwrite (this logs everyone out).',
  );
  process.exit(1);
}

const { publicKey, privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'jwt-private.pem'), privateKey, { mode: 0o600 });
writeFileSync(join(outDir, 'jwt-public.pem'), publicKey);

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');

console.log('\nKeys written to ./keys (git-ignored).\n');
console.log('# ── apps/api/.env ─────────────────────────────────────────');
console.log(`JWT_PRIVATE_KEY=${b64(privateKey)}`);
console.log(`JWT_PUBLIC_KEY=${b64(publicKey)}`);
console.log('\n# ── apps/signals/.env (public key only) ───────────────────');
console.log(`JWT_PUBLIC_KEY=${b64(publicKey)}\n`);
console.log('Use different key pairs for local, staging and production.');
