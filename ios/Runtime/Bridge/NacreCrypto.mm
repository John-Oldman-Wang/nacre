// System capabilities for cryptography. Only the random source for now; digests and signatures
// (CommonCrypto) will go here later.

#import "NacreBridge.h"

#import <Security/Security.h>

namespace nacre_bridge {

// Random source for crypto.getRandomValues. SecRandomCopyBytes is the one Apple designates for
// cryptographic use (the header: generates cryptographically secure random bytes).
// Returns NO on failure, and the engine makes JS throw; no other random source is substituted,
// since then nobody would know something went wrong
bool FillRandom(void* bytes, size_t length) {
  if (length == 0) return true;
  if (bytes == nullptr) return false;
  return SecRandomCopyBytes(kSecRandomDefault, length, bytes) == errSecSuccess;
}

}  // namespace nacre_bridge
