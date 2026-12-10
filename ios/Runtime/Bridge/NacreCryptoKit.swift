// The two crypto.subtle operations CommonCrypto has no public API for: AES-GCM and HKDF. CryptoKit
// has both, and only Swift can call it, so they are in this file (called from NacreCrypto.mm).
//
// Every method returns nil when the operation fails (a wrong tag, parameters CryptoKit does not
// take); the runtime turns that into an OperationError. The built-in script has already checked
// the parameters: an AES-GCM IV of at least 12 bytes and a 128-bit tag, which is all CryptoKit's
// AES-GCM accepts.
import CryptoKit
import Foundation

@objc(NacreCryptoKit)
final class NacreCryptoKit: NSObject {
  /// AES-GCM encryption. Returns the ciphertext followed by the 16-byte tag, as Web Crypto does
  @objc static func gcmSeal(_ key: Data, iv: Data, aad: Data, plaintext: Data) -> Data? {
    do {
      let nonce = try AES.GCM.Nonce(data: iv)
      let box = try AES.GCM.seal(plaintext, using: SymmetricKey(data: key), nonce: nonce,
                                 authenticating: aad)
      return box.ciphertext + box.tag
    } catch {
      return nil
    }
  }

  /// AES-GCM decryption of the ciphertext followed by its 16-byte tag. nil when the tag is wrong
  @objc static func gcmOpen(_ key: Data, iv: Data, aad: Data, sealed: Data) -> Data? {
    guard sealed.count >= 16 else { return nil }
    do {
      let nonce = try AES.GCM.Nonce(data: iv)
      let split = sealed.count - 16
      let box = try AES.GCM.SealedBox(nonce: nonce, ciphertext: Data(sealed.prefix(split)),
                                      tag: Data(sealed.suffix(16)))
      return try AES.GCM.open(box, using: SymmetricKey(data: key), authenticating: aad)
    } catch {
      return nil
    }
  }

  /// HKDF (RFC 5869): extract with the salt, then expand with the info to length bytes
  @objc static func hkdf(_ hash: String, ikm: Data, salt: Data, info: Data, length: Int) -> Data? {
    let key = SymmetricKey(data: ikm)
    func derive<H: HashFunction>(_: H.Type) -> Data {
      HKDF<H>.deriveKey(inputKeyMaterial: key, salt: salt, info: info, outputByteCount: length)
        .withUnsafeBytes { Data($0) }
    }
    switch hash {
    case "SHA-1": return derive(Insecure.SHA1.self)
    case "SHA-256": return derive(SHA256.self)
    case "SHA-384": return derive(SHA384.self)
    case "SHA-512": return derive(SHA512.self)
    default: return nil
    }
  }
}
