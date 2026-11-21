#include "TextCodec.h"

namespace nacre {

// ---------------------------------------------------------------------------
// UTF-8 decoding
// ---------------------------------------------------------------------------
//
// Written after the state machine in the "UTF-8 decoder" section of the WHATWG Encoding
// standard, with its variable names: code_point, bytes_seen, bytes_needed, lower_boundary,
// upper_boundary.
//
// Why not V8's String::NewFromUtf8: it also replaces invalid sequences with U+FFFD, but it only
// gives the result. It doesn't say "whether anything was replaced" (so fatal can't be done), nor
// "whether the end stopped in the middle of a sequence" (so stream can't be done).

bool DecodeUtf8(const uint8_t* data, size_t length, const Utf8DecodeOptions& options,
                Utf8StreamState* state, std::u16string* out) {
  uint32_t code_point = 0;
  int bytes_seen = 0;
  int bytes_needed = 0;
  uint8_t lower_boundary = 0x80;
  uint8_t upper_boundary = 0xBF;

  // Bytes received so far for the sequence being assembled. In stream mode, if it isn't complete
  // at the end, they are stored back in state
  uint8_t pending[3] = {0, 0, 0};
  int pending_count = 0;
  bool bom_seen = state->bom_seen;

  // The number of output code units never exceeds the number of input bytes: one byte yields at
  // most one code unit, a four-byte sequence yields two, and each U+FFFD corresponds to at least one
  // byte. Allocate for the upper bound first and trim the excess at the end
  const size_t prefix = state->pending_count;
  const size_t total = prefix + length;
  const size_t base = out->size();
  out->resize(base + total);
  char16_t* write = out->data() + base;

  // In the standard this step is outside the decoder (serialize I/O queue): if the first character
  // of the stream is a BOM, drop it. "The first character" includes a replacement U+FFFD: if an
  // error came first, a later BOM stays
  auto emit = [&](uint32_t cp) {
    if (!options.ignore_bom && !bom_seen) {
      bom_seen = true;
      if (cp == 0xFEFF) return;
    }
    if (cp < 0x10000) {
      *write++ = static_cast<char16_t>(cp);
    } else {
      cp -= 0x10000;
      *write++ = static_cast<char16_t>(0xD800 + (cp >> 10));
      *write++ = static_cast<char16_t>(0xDC00 + (cp & 0x3FF));
    }
  };
  auto fail = [&]() {
    *state = Utf8StreamState{};
    out->resize(base);
    return false;
  };

  size_t i = 0;
  while (i < total) {
    const uint8_t byte = i < prefix ? state->pending[i] : data[i - prefix];

    if (bytes_needed == 0) {
      if (byte <= 0x7F) {
        emit(byte);
      } else if (byte >= 0xC2 && byte <= 0xDF) {
        bytes_needed = 1;
        code_point = byte & 0x1F;
      } else if (byte >= 0xE0 && byte <= 0xEF) {
        if (byte == 0xE0) lower_boundary = 0xA0;  // Anything smaller is an overlong encoding
        if (byte == 0xED) upper_boundary = 0x9F;  // Anything larger falls in the surrogate range
        bytes_needed = 2;
        code_point = byte & 0x0F;
      } else if (byte >= 0xF0 && byte <= 0xF4) {
        if (byte == 0xF0) lower_boundary = 0x90;  // Anything smaller is an overlong encoding
        if (byte == 0xF4) upper_boundary = 0x8F;  // Anything larger is beyond U+10FFFF
        bytes_needed = 3;
        code_point = byte & 0x07;
      } else {
        // Lone continuation bytes (80–BF), C0 / C1, F5–FF
        if (options.fatal) return fail();
        emit(0xFFFD);
      }
      if (bytes_needed != 0) {
        pending[0] = byte;
        pending_count = 1;
      }
      i++;
      continue;
    }

    if (byte < lower_boundary || byte > upper_boundary) {
      // This byte doesn't continue the sequence. The half-assembled part before it counts as one
      // error; **this byte is not consumed**: go back to the initial state and process it again, since
      // it may start the next character
      code_point = 0;
      bytes_needed = 0;
      bytes_seen = 0;
      lower_boundary = 0x80;
      upper_boundary = 0xBF;
      pending_count = 0;
      if (options.fatal) return fail();
      emit(0xFFFD);
      continue;
    }

    lower_boundary = 0x80;
    upper_boundary = 0xBF;
    code_point = (code_point << 6) | (byte & 0x3F);
    if (++bytes_seen == bytes_needed) {
      emit(code_point);
      code_point = 0;
      bytes_needed = 0;
      bytes_seen = 0;
      pending_count = 0;
    } else {
      // Record it only if the sequence isn't complete yet: the completing byte needn't be recorded,
      // and recording the fourth byte of a four-byte sequence would write past pending's three slots
      pending[pending_count++] = byte;
    }
    i++;
  }

  if (options.stream) {
    state->pending_count = static_cast<uint8_t>(pending_count);
    for (int k = 0; k < pending_count; k++) state->pending[k] = pending[k];
    state->bom_seen = bom_seen;
  } else {
    // The stream ended with an incomplete sequence: that counts as one error
    if (bytes_needed != 0) {
      if (options.fatal) return fail();
      emit(0xFFFD);
    }
    *state = Utf8StreamState{};
  }

  out->resize(static_cast<size_t>(write - out->data()));
  return true;
}

// ---------------------------------------------------------------------------
// Base64
// ---------------------------------------------------------------------------

namespace {

const char kBase64Alphabet[] =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

// Character -> 6-bit value; -1 for characters not in the alphabet
int Base64Value(uint8_t c) {
  if (c >= 'A' && c <= 'Z') return c - 'A';
  if (c >= 'a' && c <= 'z') return c - 'a' + 26;
  if (c >= '0' && c <= '9') return c - '0' + 52;
  if (c == '+') return 62;
  if (c == '/') return 63;
  return -1;
}

// ASCII whitespace as the HTML standard defines it: tab, line feed, form feed, carriage return,
// space. Vertical tab (0x0B) is not included
bool IsAsciiWhitespace(uint8_t c) {
  return c == 0x09 || c == 0x0A || c == 0x0C || c == 0x0D || c == 0x20;
}

}  // namespace

std::string Base64Encode(const uint8_t* data, size_t length) {
  std::string out;
  out.reserve((length + 2) / 3 * 4);
  size_t i = 0;
  for (; i + 3 <= length; i += 3) {
    const uint32_t n = (uint32_t{data[i]} << 16) | (uint32_t{data[i + 1]} << 8) | data[i + 2];
    out.push_back(kBase64Alphabet[(n >> 18) & 0x3F]);
    out.push_back(kBase64Alphabet[(n >> 12) & 0x3F]);
    out.push_back(kBase64Alphabet[(n >> 6) & 0x3F]);
    out.push_back(kBase64Alphabet[n & 0x3F]);
  }
  if (length - i == 1) {
    const uint32_t n = uint32_t{data[i]} << 16;
    out.push_back(kBase64Alphabet[(n >> 18) & 0x3F]);
    out.push_back(kBase64Alphabet[(n >> 12) & 0x3F]);
    out.push_back('=');
    out.push_back('=');
  } else if (length - i == 2) {
    const uint32_t n = (uint32_t{data[i]} << 16) | (uint32_t{data[i + 1]} << 8);
    out.push_back(kBase64Alphabet[(n >> 18) & 0x3F]);
    out.push_back(kBase64Alphabet[(n >> 12) & 0x3F]);
    out.push_back(kBase64Alphabet[(n >> 6) & 0x3F]);
    out.push_back('=');
  }
  return out;
}

// Written after the steps of "forgiving-base64 decode" in the HTML standard; the order of the
// steps can't change: strip whitespace first, then look at the length to decide whether to strip
// padding, and only then check the characters
bool ForgivingBase64Decode(const uint8_t* data, size_t length, std::string* out) {
  // 1. Remove all ASCII whitespace
  std::string text;
  text.reserve(length);
  for (size_t i = 0; i < length; i++) {
    if (!IsAsciiWhitespace(data[i])) text.push_back(static_cast<char>(data[i]));
  }

  // 2. When the length is a multiple of 4, remove one or two trailing =.
  //    When it isn't a multiple of 4, = is left alone for step 4 to treat as an invalid
  //    character, so 'YQ=' is invalid
  size_t n = text.size();
  if (n % 4 == 0 && n > 0) {
    if (text[n - 1] == '=') {
      n--;
      if (text[n - 1] == '=') n--;
    }
  }

  // 3. A length with remainder 1 can't make up a byte
  if (n % 4 == 1) return false;

  // 4, 5. Decode character by character. Anything not in the alphabet (including a remaining =)
  // is invalid
  out->clear();
  out->reserve(n / 4 * 3 + 2);
  uint32_t buffer = 0;
  int bits = 0;
  for (size_t i = 0; i < n; i++) {
    const int value = Base64Value(static_cast<uint8_t>(text[i]));
    if (value < 0) return false;
    buffer = (buffer << 6) | static_cast<uint32_t>(value);
    bits += 6;
    if (bits == 24) {
      out->push_back(static_cast<char>((buffer >> 16) & 0xFF));
      out->push_back(static_cast<char>((buffer >> 8) & 0xFF));
      out->push_back(static_cast<char>(buffer & 0xFF));
      buffer = 0;
      bits = 0;
    }
  }
  // 12 leftover bits at the end yield one byte, 18 yield two, and the extra 4 / 2 bits are dropped.
  // The standard doesn't require the dropped bits to be 0 ('YR==' and 'YQ==' decode the same)
  if (bits == 12) {
    out->push_back(static_cast<char>((buffer >> 4) & 0xFF));
  } else if (bits == 18) {
    out->push_back(static_cast<char>((buffer >> 10) & 0xFF));
    out->push_back(static_cast<char>((buffer >> 2) & 0xFF));
  }
  return true;
}

}  // namespace nacre
