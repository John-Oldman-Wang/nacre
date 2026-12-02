// Blob on the native side: an immutable run of bytes plus a type. The JS Blob only holds a handle
// to it, and the bytes never enter the V8 heap (core/builtin/parts/23-fetch.js).
package nacre.runtime

import java.nio.ByteBuffer
import java.nio.charset.CodingErrorAction

// The message reported when out of memory (RangeError in JS; Promises reject with RangeError)
internal fun outOfMemoryText(e: OutOfMemoryError): String =
    "out of memory: ${e.message ?: "the Java heap is full"}"

// type is only changed by the runtime itself: after response.blob() gets the new Blob it writes the
// response's Content-Type into it (BlobDomain)
internal class NacreBlob(val data: ByteArray, type: String) {
    var type: String = type
        internal set

    companion object {
        // UTF-8 decoding, following the Web's TextDecoder: a leading BOM is removed and invalid
        // bytes are replaced with U+FFFD
        fun decodeUtf8(data: ByteArray): String {
            val decoder = Charsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPLACE)
                .onUnmappableCharacter(CodingErrorAction.REPLACE)
            val text = decoder.decode(ByteBuffer.wrap(data)).toString()
            return if (text.startsWith('﻿')) text.substring(1) else text
        }

        // new Blob(parts, { type }). parts are runs of bytes, concatenated in order. String parts
        // have already been encoded to UTF-8 bytes by the built-in script
        // (core/builtin/parts/23-fetch.js); there are only bytes here
        fun fromParts(parts: Array<ByteArray>, type: String): NacreBlob {
            val out = java.io.ByteArrayOutputStream()
            for (bytes in parts) out.write(bytes)
            return NacreBlob(out.toByteArray(), type)
        }
    }
}
