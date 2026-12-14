/** Type prefixes used by project files. Keep in sync with docs/format.md. */
export type IdPrefix = 'prj' | 'scn' | 'obj' | 'lay' | 'ins' | 'evs' | 'evt' | 'blk' | 'var';

export interface IdOptions {
  /** Milliseconds since the Unix epoch. Defaults to `Date.now()`. */
  readonly now?: number;
  /** Fills the 16 random bytes. Injected by tests. */
  readonly random?: (bytes: Uint8Array) => Uint8Array;
}

interface CryptoLike {
  getRandomValues<T extends ArrayBufferView>(array: T): T;
}

const MAX_TIMESTAMP = 0xffffffffffff;
const UUID_V7 = /^[a-z]{3}_[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function defaultRandom(bytes: Uint8Array): Uint8Array {
  const crypto = (globalThis as { crypto?: CryptoLike }).crypto;

  if (!crypto) {
    throw new Error('This environment does not expose Web Crypto.');
  }

  return crypto.getRandomValues(bytes);
}

function hex(bytes: Uint8Array): string {
  let result = '';

  for (const byte of bytes) {
    result += byte.toString(16).padStart(2, '0');
  }

  return result;
}

/**
 * Creates a prefixed UUIDv7 identifier.
 *
 * The timestamp is the first 48 bits, so IDs sort by creation time. Randomness
 * is injected for deterministic tests; production callers use Web Crypto.
 */
export function createId(prefix: IdPrefix, options: IdOptions = {}): string {
  const now = options.now ?? Date.now();

  if (!Number.isInteger(now) || now < 0 || now > MAX_TIMESTAMP) {
    throw new RangeError('UUIDv7 timestamp must be an integer between 0 and 2^48-1.');
  }

  const bytes = new Uint8Array(16);
  const random = options.random ?? defaultRandom;
  const filled = random(bytes);

  if (filled.length !== 16) {
    throw new RangeError('The id random source must fill exactly 16 bytes.');
  }

  bytes[0] = Math.floor(now / 2 ** 40) & 0xff;
  bytes[1] = Math.floor(now / 2 ** 32) & 0xff;
  bytes[2] = Math.floor(now / 2 ** 24) & 0xff;
  bytes[3] = Math.floor(now / 2 ** 16) & 0xff;
  bytes[4] = Math.floor(now / 2 ** 8) & 0xff;
  bytes[5] = now & 0xff;
  bytes[6] = 0x70 | (bytes[6]! & 0x0f);
  bytes[8] = 0x80 | (bytes[8]! & 0x3f);

  const value = hex(bytes);

  return `${prefix}_${value.slice(0, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}-${value.slice(16, 20)}-${value.slice(20)}`;
}

export function isId(value: string, prefix?: IdPrefix): boolean {
  const match = /^([a-z]{3})_/.exec(value);

  if (!match || !UUID_V7.test(value)) {
    return false;
  }

  return prefix === undefined || match[1] === prefix;
}
