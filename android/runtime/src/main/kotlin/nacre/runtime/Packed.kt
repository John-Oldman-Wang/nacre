// Reads the engine's packed argument format (PackInto in core/engine/Engine.cpp) into Kotlin
// values. If the format changes, change this together with iOS's PackedReader (NacreConvert.mm).
//
//   A leading byte 0x01, then one value:
//   z            null (undefined, functions, Symbols and non-finite numbers are also written as
//                this)
//   t / f        true / false
//   d + 8 bytes  double, little-endian
//   s + u32 n + n UTF-16 code units (little-endian)
//   a + u32 n + n values
//   o + u32 n + n × (UTF-16 key with u32 length + value)
package nacre.runtime

import java.nio.ByteBuffer
import java.nio.ByteOrder

internal object Packed {
    private const val MAGIC: Byte = 0x01

    // The result is one of null, Boolean, Double, String, List<Any?>, Map<String, Any?>.
    // A malformed format is treated as null, same as iOS
    fun decode(bytes: ByteArray): Any? {
        if (bytes.isEmpty() || bytes[0] != MAGIC) return null
        val buffer = ByteBuffer.wrap(bytes, 1, bytes.size - 1).order(ByteOrder.LITTLE_ENDIAN)
        return try {
            val value = read(buffer)
            if (buffer.hasRemaining()) null else value
        } catch (_: RuntimeException) {
            null
        }
    }

    private fun read(buffer: ByteBuffer): Any? = when (buffer.get().toInt().toChar()) {
        'z' -> null
        't' -> true
        'f' -> false
        'd' -> buffer.double
        's' -> readString(buffer)
        // A new mutable list each time: native modules fill in binary data in place
        'a' -> MutableList(count(buffer)) { read(buffer) }
        'o' -> {
            val n = count(buffer)
            val map = LinkedHashMap<String, Any?>(n)
            repeat(n) {
                val key = readString(buffer)
                map[key] = read(buffer)
            }
            map
        }
        else -> throw IllegalArgumentException("bad tag")
    }

    private fun count(buffer: ByteBuffer): Int {
        val n = buffer.int
        require(n >= 0 && n <= buffer.remaining()) { "bad length" }
        return n
    }

    private fun readString(buffer: ByteBuffer): String {
        val n = buffer.int
        require(n >= 0 && n.toLong() * 2 <= buffer.remaining()) { "bad length" }
        val chars = CharArray(n) { buffer.char }
        return String(chars)
    }
}
