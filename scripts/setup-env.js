// Creates server/.env from the example with a fresh random JWT secret.
// Never overwrites an existing file and never prints the secret.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const example = new URL('../server/.env.example', import.meta.url);
const target = new URL('../server/.env', import.meta.url);

if (existsSync(target)) {
  console.log('server/.env already exists, so nothing was changed.');
} else {
  const secret = randomBytes(32).toString('hex');
  const contents = readFileSync(example, 'utf8').replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`);
  writeFileSync(target, contents, { mode: 0o600 });
  console.log('Created server/.env with a new random JWT secret.');
}
