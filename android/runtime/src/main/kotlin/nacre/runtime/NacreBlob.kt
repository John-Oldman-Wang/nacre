// Blob on the native side: an immutable run of bytes plus a type. The JS Blob only holds a handle
// to it, and the bytes never enter the V8 heap (core/builtin/parts/23-fetch.js).
package nacre.runtime

import org.json.JSONArray
import java.nio.ByteBuffer
import java.nio.CharBuffer
import java.nio.charset.CodingErrorAction

internal class NacreBlob(val data: ByteArray, val type: String) {
    companion object {
        // A lone surrogate is encoded as U+FFFD (EF BF BD), as on the Web. String.toByteArray would
        // encode it as '?'
        private val REPLACEMENT = byteArrayOf(0xEF.toByte(), 0xBF.toByte(), 0xBD.toByte())

        fun utf8(text: String): ByteArray {
            val encoder = Charsets.UTF_8.newEncoder()
                .onMalformedInput(CodingErrorAction.REPLACE)
                .onUnmappableCharacter(CodingErrorAction.REPLACE)
                .replaceWith(REPLACEMENT)
            val out = encoder.encode(CharBuffer.wrap(text))
            return ByteArray(out.remaining()).also { out.get(it) }
        }

        // UTF-8 decoding, following the Web's TextDecoder: a leading BOM is removed and invalid
        // bytes are replaced with U+FFFD
        fun decodeUtf8(data: ByteArray): String {
            val decoder = Charsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPLACE)
                .onUnmappableCharacter(CodingErrorAction.REPLACE)
            val text = decoder.decode(ByteBuffer.wrap(data)).toString()
            return if (text.startsWith('﻿')) text.substring(1) else text
        }

        // new Blob(parts, { type }). parts is a JSON array: string items are given as is, byte
        // items are null, and the actual bytes are in buffers at the same index
        fun fromParts(partsJson: String, buffers: Array<ByteArray?>, type: String): NacreBlob {
            val parts = JSONArray(partsJson)
            val out = java.io.ByteArrayOutputStream()
            for (i in 0 until parts.length()) {
                val bytes = buffers.getOrNull(i)
                    ?: if (parts.isNull(i)) ByteArray(0) else utf8(parts.get(i).toString())
                out.write(bytes)
            }
            return NacreBlob(out.toByteArray(), type)
        }
    }
}
