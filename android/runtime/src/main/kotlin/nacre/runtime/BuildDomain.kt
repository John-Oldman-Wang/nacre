// Device information: Build and Build.VERSION. The JS side is in builtin/parts/47-build.js.
//
// The fields are constants of the system image: JS fetches them all once at startup ("@build"
// values) and keeps them as read-only static fields. Fields that only exist from a later Android
// are left out on older systems, so JS does not define them there. Names starting with @ are
// internal, not API.
package nacre.runtime

import android.os.Build
import org.json.JSONArray
import org.json.JSONObject

internal class BuildDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = emptyMap()

    // Build.getBackportedFixStatus (Android 16 QPR2, SDK_INT_FULL 36.1). The constants are inlined
    // as numbers at compile time, so the table can be built on older systems too
    private val fixStatus = EnumTable(
        "unknown" to Build.BACKPORTED_FIX_STATUS_UNKNOWN,
        "fixed" to Build.BACKPORTED_FIX_STATUS_FIXED,
        "notApplicable" to Build.BACKPORTED_FIX_STATUS_NOT_APPLICABLE,
        "notFixed" to Build.BACKPORTED_FIX_STATUS_NOT_FIXED,
    )

    override val enums: Map<String, EnumTable<*>> = mapOf("backportedFixStatus" to fixStatus)

    // SDK_INT_FULL only exists from Android 16
    private val hasBackportedFixStatus: Boolean =
        Build.VERSION.SDK_INT >= 36 && Build.VERSION.SDK_INT_FULL >= 3600001

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? {
        if (className != "@build") return null
        return when (name) {
            "values" -> values().toString()
            // Whether this system is at least this API level (Build's later fields are only defined
            // there)
            "hasSdk" -> {
                val level = args.getOrNull(0) as? Double ?: throw NacreTypeError("hasSdk: expected a number")
                (Build.VERSION.SDK_INT >= level).toString()
            }
            "hasBackportedFixStatus" -> hasBackportedFixStatus.toString()
            "radioVersion" -> Build.getRadioVersion()?.takeIf { it.isNotEmpty() }?.let(JSONObject::quote) ?: "null"
            "getBackportedFixStatus" -> {
                if (!hasBackportedFixStatus) throw NacreTypeError("getBackportedFixStatus needs Android 16 QPR2 or later")
                val id = args.getOrNull(0) as? Double
                if (id == null || !id.isFinite() || id != Math.floor(id)) {
                    throw NacreTypeError("getBackportedFixStatus: expected an integer id")
                }
                JSONObject.quote(fixStatus.name(Build.getBackportedFixStatus(id.toLong())) ?: "unknown")
            }
            else -> null
        }
    }

    private fun strings(list: Array<String>): JSONArray = JSONArray().apply { list.forEach { put(it) } }

    private fun values(): JSONObject {
        val build = JSONObject()
            .put("BOARD", Build.BOARD)
            .put("BOOTLOADER", Build.BOOTLOADER)
            .put("BRAND", Build.BRAND)
            .put("DEVICE", Build.DEVICE)
            .put("DISPLAY", Build.DISPLAY)
            .put("FINGERPRINT", Build.FINGERPRINT)
            .put("HARDWARE", Build.HARDWARE)
            .put("HOST", Build.HOST)
            .put("ID", Build.ID)
            .put("MANUFACTURER", Build.MANUFACTURER)
            .put("MODEL", Build.MODEL)
            .put("PRODUCT", Build.PRODUCT)
            .put("SUPPORTED_32_BIT_ABIS", strings(Build.SUPPORTED_32_BIT_ABIS))
            .put("SUPPORTED_64_BIT_ABIS", strings(Build.SUPPORTED_64_BIT_ABIS))
            .put("SUPPORTED_ABIS", strings(Build.SUPPORTED_ABIS))
            .put("TAGS", Build.TAGS)
            .put("TIME", Build.TIME)
            .put("TYPE", Build.TYPE)
            .put("UNKNOWN", Build.UNKNOWN)
            .put("USER", Build.USER)
        if (Build.VERSION.SDK_INT >= 31) {
            build.put("ODM_SKU", Build.ODM_SKU)
                .put("SKU", Build.SKU)
                .put("SOC_MANUFACTURER", Build.SOC_MANUFACTURER)
                .put("SOC_MODEL", Build.SOC_MODEL)
        }
        if (Build.VERSION.SDK_INT >= 37) {
            build.put("STRONGBOX_MANUFACTURER", Build.STRONGBOX_MANUFACTURER)
                .put("STRONGBOX_MODEL", Build.STRONGBOX_MODEL)
        }
        val version = JSONObject()
            .put("BASE_OS", Build.VERSION.BASE_OS)
            .put("CODENAME", Build.VERSION.CODENAME)
            .put("INCREMENTAL", Build.VERSION.INCREMENTAL)
            .put("PREVIEW_SDK_INT", Build.VERSION.PREVIEW_SDK_INT)
            .put("RELEASE", Build.VERSION.RELEASE)
            .put("RELEASE_OR_CODENAME", Build.VERSION.RELEASE_OR_CODENAME)
            .put("SDK_INT", Build.VERSION.SDK_INT)
            .put("SECURITY_PATCH", Build.VERSION.SECURITY_PATCH)
        if (Build.VERSION.SDK_INT >= 31) version.put("MEDIA_PERFORMANCE_CLASS", Build.VERSION.MEDIA_PERFORMANCE_CLASS)
        if (Build.VERSION.SDK_INT >= 33) version.put("RELEASE_OR_PREVIEW_DISPLAY", Build.VERSION.RELEASE_OR_PREVIEW_DISPLAY)
        if (Build.VERSION.SDK_INT >= 36) version.put("SDK_INT_FULL", Build.VERSION.SDK_INT_FULL)
        val partitions = JSONArray()
        for (p in Build.getFingerprintedPartitions()) {
            partitions.put(
                JSONObject()
                    .put("name", p.name)
                    .put("fingerprint", p.fingerprint)
                    .put("buildTimeMillis", p.buildTimeMillis),
            )
        }
        return JSONObject()
            .put("build", build)
            .put("version", version)
            .put("fingerprintedPartitions", partitions)
    }
}
