// Blob properties. Creating a Blob and reading its contents go through dedicated engine entry
// points (NativeBridge's createBlob, readObjectAsync), not through here. The JS side is in
// core/builtin/parts/23-fetch.js.
package nacre.runtime

import org.json.JSONObject

internal class BlobDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(NacreBlob::class.java to "Blob")

    override fun read(target: Any, name: String): String? = when {
        target is NacreBlob && name == "size" -> target.data.size.toString()
        target is NacreBlob && name == "type" -> JSONObject.quote(target.type)
        else -> null
    }

    // type is only written by the runtime itself: after response.blob() gets the new Blob native
    // created, it writes the response's Content-Type into it (core/builtin/parts/23-fetch.js). The
    // JS Blob class only has the getter
    override fun write(target: Any, name: String, value: Any?): Boolean {
        if (target !is NacreBlob || name != "type") return false
        target.type = value as? String ?: throw NacreTypeError("Blob type must be a string")
        return true
    }

    // slice(start, end, type). The File API's arithmetic (negative indexes, clamping, rounding, the
    // type's rules) is all done by the built-in script; what arrives here is a range already inside
    // the Blob and the final type. This only checks it, and throws TypeError if it is not. The bytes
    // are copied: everything that takes a Blob reads its whole ByteArray. Out of memory becomes a
    // RangeError in NativeBridge
    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target !is NacreBlob || name != "slice") return NOT_MINE
        val start = index(args.getOrNull(0), "start")
        val end = index(args.getOrNull(1), "end")
        val type = args.getOrNull(2) as? String ?: throw NacreTypeError("slice: the type must be a string")
        if (start < 0 || end < start || end > target.data.size) {
            throw NacreTypeError(
                "slice: the range $start..$end is not inside a Blob of ${target.data.size} bytes")
        }
        return NacreBlob(target.data.copyOfRange(start.toInt(), end.toInt()), type)
    }

    private fun index(v: Any?, what: String): Long {
        val number = v as? Double ?: throw NacreTypeError("slice: $what must be a number")
        if (number != Math.floor(number)) throw NacreTypeError("slice: $what must be an integer")
        return number.toLong()
    }
}
