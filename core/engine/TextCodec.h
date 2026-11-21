// UTF-8 decoding and Base64: pure C++, not even depending on V8.
//
// The algorithmic part of TextDecoder and atob / btoa. The V8 binding is in WebGlobals.cpp.
// It is separate so it can be verified on its own: this file compiles directly on a development
// machine and can be compared case by case against TextDecoder / atob in Node with the same inputs.
#pragma once

#include <cstddef>
#include <cstdint>
#include <string>

namespace nacre {

// What a TextDecoder must remember between two decode() calls
struct Utf8StreamState {
  // The sequence left incomplete at the end of the previous chunk: the lead byte plus the
  // continuation bytes received so far, at most 3. These bytes are always a prefix of some valid
  // sequence, so feeding them in again when the next chunk arrives restores the previous state,
  // with no need to store "how many are missing, how much of the code point has accumulated"
  uint8_t pending[3] = {0, 0, 0};
  uint8_t pending_count = 0;
  // This stream has already output its first character (a BOM is removed only at the start of the
  // stream)
  bool bom_seen = false;
};

struct Utf8DecodeOptions {
  bool fatal = false;       // Fail on an invalid sequence instead of replacing it with U+FFFD
  bool ignore_bom = false;  // Keep a leading BOM
  bool stream = false;      // More data follows: an incomplete sequence at the end waits for the next call
};

// The UTF-8 decoder of the WHATWG Encoding standard, outputting UTF-16 code units (appended to
// out).
//
// How many U+FFFD an invalid sequence becomes follows the standard's state machine (one per
// maximal valid prefix). Returns false when fatal mode hit an invalid sequence; out is then
// meaningless and state has been reset.
//
// When stream is false this is the last chunk of the stream: an incomplete sequence at the end
// counts as one error, and afterwards state is reset, so the next call is a new stream.
bool DecodeUtf8(const uint8_t* data, size_t length, const Utf8DecodeOptions& options,
                Utf8StreamState* state, std::u16string* out);

// Standard Base64 (RFC 4648, with padding)
std::string Base64Encode(const uint8_t* data, size_t length);

// The HTML standard's forgiving-base64 decode: ASCII whitespace is removed first, and trailing
// padding may be omitted. Returns false when invalid.
bool ForgivingBase64Decode(const uint8_t* data, size_t length, std::string* out);

}  // namespace nacre
