import { randomBytes } from 'node:crypto';

export function generateReference(prefix) {
  return `${prefix}-${randomBytes(5)
    .toString('hex')
    .toUpperCase()}`;
}