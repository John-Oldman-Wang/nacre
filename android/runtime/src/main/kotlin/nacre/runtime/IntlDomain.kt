// Intl (core/builtin/parts/26-intl.js, 27-intl-date.js) goes through the "call class method"
// channel; the class name NacreIntl is only an address on the bridge, with no instances. The
// implementation is in NacreIntl.kt.
package nacre.runtime

internal class IntlDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = emptyMap()

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? =
        if (className == "NacreIntl") NacreIntl.call(name, args) else null
}
