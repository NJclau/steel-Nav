import { scrypt, createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { env } from '../env.js';

const scryptAsync = promisify(scrypt);
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // For GCM, this is 12, but 16 is common for other AES modes. Let's stick to 16 for now. Node handles padding.
const SALT_LENGTH = 64;
const KEY_LENGTH = 32; // 256 bits

// The main key from the environment. This should be a high-entropy, securely stored key.
const masterKey = Buffer.from(env.SESSION_ENCRYPTION_KEY, 'hex');

interface EncryptedPayload {
  iv: string;
  encryptedData: string;
  authTag: string;
}

export class CryptoService {

  /**
   * Derives a key from a master key and a salt using scrypt.
   * scrypt is generally preferred over HKDF for password-based keys, but is also excellent for key derivation.
   * It is more resistant to brute-force attacks than HKDF.
   * @param salt - A per-session or per-device salt.
   * @returns A derived key of KEY_LENGTH bytes.
   */
  private async deriveKey(salt: Buffer): Promise<Buffer> {
    // We use the masterKey as the "password" and the provided salt.
    return (await scryptAsync(masterKey, salt, KEY_LENGTH)) as Buffer;
  }

  /**
   * Encrypts data using AES-256-GCM.
   * @param data - The plaintext data to encrypt (must be a string).
   * @param deviceProfileSalt - A salt unique to the device/session, used for key derivation.
   * @returns An object containing the iv, encryptedData, and authTag.
   */
  public async encrypt(data: string, deviceProfileSalt: string): Promise<EncryptedPayload> {
    const salt = Buffer.from(deviceProfileSalt, 'hex');
    const key = await this.deriveKey(salt);

    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, key, iv);

    let encryptedData = cipher.update(data, 'utf8', 'hex');
    encryptedData += cipher.final('hex');

    const authTag = cipher.getAuthTag().toString('hex');

    return { iv: iv.toString('hex'), encryptedData, authTag };
  }

  /**
   * Decrypts data using AES-256-GCM.
   * @param payload - The encrypted payload containing iv, encryptedData, and authTag.
   * @param deviceProfileSalt - The salt used during encryption to re-derive the key.
   * @returns The decrypted plaintext data.
   */
  public async decrypt(payload: EncryptedPayload, deviceProfileSalt: string): Promise<string> {
    const salt = Buffer.from(deviceProfileSalt, 'hex');
    const key = await this.deriveKey(salt);

    const iv = Buffer.from(payload.iv, 'hex');
    const authTag = Buffer.from(payload.authTag, 'hex');

    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    let decryptedData = decipher.update(payload.encryptedData, 'hex', 'utf8');
    decryptedData += decipher.final('utf8');

    return decryptedData;
  }

  /**
   * Generates a random salt.
   * @returns A random salt as a hex string.
   */
  public generateSalt(): string {
    return randomBytes(SALT_LENGTH).toString('hex');
  }
}
