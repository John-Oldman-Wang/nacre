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
}
