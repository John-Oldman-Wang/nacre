package nacre.push

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class PushUnitTest {
    private val sampleJson = """
        {
          "project_info": {
            "project_number": "123456",
            "project_id": "demo-project",
            "firebase_url": "https://demo-project.firebaseio.com",
            "storage_bucket": "demo-project.appspot.com"
          },
          "client": [
            {
              "client_info": {
                "mobilesdk_app_id": "1:123456:android:aaa",
                "android_client_info": { "package_name": "com.example.first" }
              },
              "api_key": [{ "current_key": "key-first" }]
            },
            {
              "client_info": {
                "mobilesdk_app_id": "1:123456:android:bbb",
                "android_client_info": { "package_name": "com.example.second" }
              },
              "api_key": [{ "current_key": "key-second" }]
            }
          ]
        }
    """.trimIndent()

    @Test
    fun parsesMatchingClientFromMultiClientJson() {
        val parsed = GoogleServicesConfig.parse(sampleJson, "com.example.second")
        assertEquals("1:123456:android:bbb", parsed.applicationId)
        assertEquals("key-second", parsed.apiKey)
        assertEquals("demo-project", parsed.projectId)
        assertEquals("123456", parsed.gcmSenderId)
        assertEquals("https://demo-project.firebaseio.com", parsed.databaseUrl)
        assertEquals("demo-project.appspot.com", parsed.storageBucket)
    }

    @Test
    fun rejectsInvalidJsonAndUnmatchedPackage() {
        assertThrows(InvalidGoogleServicesException::class.java) {
            GoogleServicesConfig.parse("{not-json", "com.example.first")
        }
        val err = assertThrows(InvalidGoogleServicesException::class.java) {
            GoogleServicesConfig.parse(sampleJson, "com.example.missing")
        }
        assertTrue(err.message!!.contains("com.example.missing"))
    }

    @Test
    fun validatesTopicFormat() {
        assertTrue(GoogleServicesConfig.isValidTopic("news"))
        assertTrue(GoogleServicesConfig.isValidTopic("price_alert-BTC.100~%"))
        assertFalse(GoogleServicesConfig.isValidTopic(""))
        assertFalse(GoogleServicesConfig.isValidTopic("bad topic"))
        assertFalse(GoogleServicesConfig.isValidTopic("foo/bar"))
    }

    @Test
    fun extractsTapPayloadOnlyForFcmIntents() {
        assertNull(GoogleServicesConfig.extractTapPayload(mapOf("profile" to "x")))

        val tap = GoogleServicesConfig.extractTapPayload(
            mapOf(
                "google.message_id" to "0:123",
                "from" to "123456",
                "collapse_key" to "alerts",
                "google.sent_time" to 1700000000000L,
                "google.ttl" to 3600,
                "gcm.notification.e" to "1",
                "orderId" to "A100",
                "screen" to "detail",
            ),
        )
        assertNotNull(tap)
        assertEquals("0:123", tap!!["messageId"])
        assertEquals("123456", tap["from"])
        assertEquals("alerts", tap["collapseKey"])
        assertEquals(1700000000000L, tap["sentTime"])
        assertEquals(3600, tap["ttl"])
        assertEquals(mapOf("orderId" to "A100", "screen" to "detail"), tap["data"])
    }
}
