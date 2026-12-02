import crypto from 'crypto';
import bcrypt from 'bcryptjs';

const BCRYPT_ROUNDS = 12;
const PREFIX = 'enc:v1:';

function getEncryptionKey() {
  const raw = process.env.ENCRYPTION_KEY || process.env.JWT_SECRET || 'dev-fallback-key-change-in-production';
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }
  return crypto.scryptSync(raw, 'toolsbar-vault-salt-v1', 32);
}

/**
 * Encrypts sensitive credential / resource payloads at rest using AES-256-GCM.
 */
export function encryptPayload(plaintext) {
  if (!plaintext) return plaintext;
  if (typeof plaintext === 'string' && plaintext.startsWith(PREFIX)) {
    return plaintext; // Already encrypted
  }
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts AES-256-GCM encrypted payloads. Verifies integrity via GCM authTag.
 */
export function decryptPayload(storedValue) {
  if (!storedValue || typeof storedValue !== 'string') return storedValue;
  if (!storedValue.startsWith(PREFIX)) {
    return storedValue;
  }
  const parts = storedValue.slice(PREFIX.length).split(':');
  if (parts.length !== 3) {
    throw new Error('Corrupted encrypted payload format.');
  }
  const [ivHex, tagHex, dataHex] = parts;
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final()
  ]);
  return decrypted.toString('utf8');
}

/**
 * Hashes passwords with bcrypt (cost factor 12).
 */
export async function hashPassword(password) {
  const salt = await bcrypt.genSalt(BCRYPT_ROUNDS);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}
