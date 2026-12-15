package nacre.push

import org.json.JSONObject

internal data class ParsedFirebaseConfig(
    val applicationId: String,
    val apiKey: String,
    val projectId: String,
    val gcmSenderId: String,
    val databaseUrl: String?,
    val storageBucket: String?,
)

internal class MissingGoogleServicesException(message: String) : IllegalStateException(message)
internal class InvalidGoogleServicesException(message: String, cause: Throwable? = null) :
    IllegalArgumentException(message, cause)

internal object GoogleServicesConfig {
    private val TOPIC_REGEX = Regex("^[a-zA-Z0-9-_.~%]{1,900}$")
    private val RESERVED_EXTRAS = setOf("from", "collapse_key", "message_type")

    fun parse(rawJson: String, packageName: String): ParsedFirebaseConfig {
        val root = try {
            JSONObject(rawJson)
        } catch (err: Exception) {
            throw InvalidGoogleServicesException(
                "nacre: android-push: invalid assets/google-services.json: ${err.message}",
                err,
            )
        }

        val projectInfo = root.optJSONObject("project_info")
            ?: throw InvalidGoogleServicesException(
                "nacre: android-push: assets/google-services.json is missing project_info",
            )
        val projectId = projectInfo.optString("project_id", "").trim()
        val senderId = projectInfo.optString("project_number", "").trim()
        if (projectId.isEmpty() || senderId.isEmpty()) {
            throw InvalidGoogleServicesException(
                "nacre: android-push: assets/google-services.json must include project_info.project_id and project_info.project_number",
            )
        }
        val databaseUrl = projectInfo.optString("firebase_url", "").trim().ifEmpty { null }
        val storageBucket = projectInfo.optString("storage_bucket", "").trim().ifEmpty { null }

        val clients = root.optJSONArray("client")
            ?: throw InvalidGoogleServicesException(
                "nacre: android-push: assets/google-services.json is missing client array",
            )

        var matchedClient: JSONObject? = null
        for (i in 0 until clients.length()) {
            val client = clients.optJSONObject(i) ?: continue
            val clientInfo = client.optJSONObject("client_info") ?: continue
            val androidInfo = clientInfo.optJSONObject("android_client_info") ?: continue
            if (androidInfo.optString("package_name", "") == packageName) {
                matchedClient = client
                break
            }
        }
        if (matchedClient == null) {
            throw InvalidGoogleServicesException(
                "nacre: android-push: assets/google-services.json has no Android client for applicationId \"$packageName\"",
            )
        }

        val applicationId = matchedClient.optJSONObject("client_info")
            ?.optString("mobilesdk_app_id", "")
            ?.trim()
            .orEmpty()
        if (applicationId.isEmpty()) {
            throw InvalidGoogleServicesException(
                "nacre: android-push: client for \"$packageName\" is missing client_info.mobilesdk_app_id",
            )
        }

        val apiKeys = matchedClient.optJSONArray("api_key")
        var apiKey = ""
        if (apiKeys != null) {
            for (i in 0 until apiKeys.length()) {
                val key = apiKeys.optJSONObject(i)?.optString("current_key", "")?.trim().orEmpty()
                if (key.isNotEmpty()) {
                    apiKey = key
                    break
                }
            }
        }
        if (apiKey.isEmpty()) {
            throw InvalidGoogleServicesException(
                "nacre: android-push: client for \"$packageName\" is missing api_key[0].current_key",
            )
        }

        return ParsedFirebaseConfig(
            applicationId = applicationId,
            apiKey = apiKey,
            projectId = projectId,
            gcmSenderId = senderId,
            databaseUrl = databaseUrl,
            storageBucket = storageBucket,
        )
    }

    fun isValidTopic(topic: String): Boolean = TOPIC_REGEX.matches(topic)

    fun extractTapPayload(extras: Map<String, Any?>): Map<String, Any?>? {
        val isFcm = extras.containsKey("google.message_id") ||
            extras.containsKey("gcm.message_id") ||
            extras.containsKey("google.c.a.c_id")
        if (!isFcm) return null

        val messageId = (extras["google.message_id"] as? String)
            ?: (extras["gcm.message_id"] as? String)
        val from = extras["from"] as? String
        val collapseKey = extras["collapse_key"] as? String
        val sentTime = (extras["google.sent_time"] as? Number)?.toLong()?.takeIf { it > 0L }
        val ttl = (extras["google.ttl"] as? Number)?.toInt()

        val data = LinkedHashMap<String, String>()
        for ((key, value) in extras) {
            if (value is String && !isReservedKey(key)) {
                data[key] = value
            }
        }

        return linkedMapOf(
            "messageId" to messageId,
            "from" to from,
            "collapseKey" to collapseKey,
            "sentTime" to sentTime,
            "ttl" to ttl,
            "data" to data,
        )
    }

    private fun isReservedKey(key: String): Boolean =
        key in RESERVED_EXTRAS || key.startsWith("google.") || key.startsWith("gcm.")
}
