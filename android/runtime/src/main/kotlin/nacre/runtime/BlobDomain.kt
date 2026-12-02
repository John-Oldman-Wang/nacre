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
}
