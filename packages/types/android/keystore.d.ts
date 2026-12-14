// Hardware-backed key management and AES-GCM encryption via AndroidKeyStore:
// application.keyStore, of class KeyStore.

/** Where a key is protected in AndroidKeyStore (reported on Android 12 and later). */
type KeyStoreSecurityLevel =
  | 'software'
  | 'trustedEnvironment'
  | 'strongBox'
  | 'unknownSecure'
  | 'unknown';

interface KeyStoreGenerateKeyOptions {
  /** Key length in bits. Defaults to `256`. */
  keySize?: 128 | 192 | 256;
  /** Whether to overwrite an existing key with the same alias. Defaults to `false`. */
  overwrite?: boolean;
}

interface KeyStoreKeyInfo {
  readonly keySize: number;
  readonly isInsideSecureHardware: boolean;
  /** Security level on Android 12 and later; `null` on Android 11. */
  readonly securityLevel: KeyStoreSecurityLevel | null;
}

interface KeyStoreEncryptOptions {
  /** Optional Additional Authenticated Data (AAD) bound to the GCM tag. */
  aad?: BufferSource;
}

interface KeyStoreEncryptedData {
  /** System-generated 12-byte random initialization vector. */
  readonly iv: Uint8Array;
  /** Encrypted bytes followed by the 128-bit GCM authentication tag. */
  readonly ciphertext: Uint8Array;
}

interface KeyStoreDecryptOptions {
  /** The 12-byte initialization vector returned by `encrypt()`. */
  iv: BufferSource;
  /** Additional Authenticated Data matching the one passed to `encrypt()`. */
  aad?: BufferSource;
}

/** Hardware-backed key store (`AndroidKeyStore`). Use `application.keyStore`. */
declare class KeyStore {
  /** Only the runtime provides it; use `application.keyStore`. */
  private constructor();
  /** Generates a non-exportable AES-GCM key under `alias`. */
  generateKey(alias: string, options?: KeyStoreGenerateKeyOptions): Promise<void>;
  /** Whether a secret key exists under `alias`. */
  hasKey(alias: string): Promise<boolean>;
  /** Deletes the key under `alias`. Succeeds if absent. */
  deleteKey(alias: string): Promise<void>;
  /** Returns all key aliases stored by this app in `AndroidKeyStore`. */
  aliases(): Promise<string[]>;
  /** Reads metadata for the key under `alias`, or `null` if absent. */
  getKeyInfo(alias: string): Promise<KeyStoreKeyInfo | null>;
  /** Encrypts `data` with AES/GCM/NoPadding using a random 12-byte IV. */
  encrypt(alias: string, data: BufferSource, options?: KeyStoreEncryptOptions): Promise<KeyStoreEncryptedData>;
  /** Decrypts `ciphertext` with AES/GCM/NoPadding and verifies the GCM authentication tag. */
  decrypt(alias: string, ciphertext: BufferSource, options: KeyStoreDecryptOptions): Promise<Uint8Array>;
}

interface Application {
  /** Hardware-backed AndroidKeyStore entry point. The same object on each read. */
  readonly keyStore: KeyStore;
}
