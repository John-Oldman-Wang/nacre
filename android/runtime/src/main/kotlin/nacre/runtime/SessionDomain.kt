// Web pages: the native half of storage partitions and cookies. The JS side is in
// builtin/parts/43-web.js.
//
// One NacreSession per partition. The default one uses the system's CookieManager / WebStorage
// singletons; 'persist:name' is the Profile of the same name in AndroidX webkit (the whole
// partition string is the Profile name, so it cannot collide with the default "Default"). Which
// partition a web page uses is set with WebViewCompat.setProfile in WebViewDomain's @configure
// (before the first load).
//
// What the system provides: reading cookies with attributes by URL (GET_COOKIE_INFO), writing one,
// deleting all; clearing the HTTP cache; clearing cookies, cache and data stored by web pages in one
// go
// (DELETE_BROWSING_DATA, optionally per site); clearing only data stored by web pages (WebStorage,
// all or per origin). It cannot list all cookies in a partition, and has no cookie change
// notification. Whether a capability exists is checked first on the JS side (supports) and not
// checked again here.
package nacre.runtime

import android.webkit.CookieManager
import android.webkit.WebStorage
import android.webkit.WebView
import androidx.webkit.CookieManagerCompat
import androidx.webkit.ProfileStore
import androidx.webkit.WebStorageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject

// One storage partition. partition is '' or 'persist:name'.
internal class NacreSession(val partition: String)

internal class SessionDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(NacreSession::class.java to "Session")

    private val sessions = HashMap<String, NacreSession>()

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? {
        if (className != "Session" || name != "supports") return null
        return JSONObject()
            .put("multiProfile", WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE))
            .put("cookieInfo", WebViewFeature.isFeatureSupported(WebViewFeature.GET_COOKIE_INFO))
            .put("deleteBrowsingData", WebViewFeature.isFeatureSupported(WebViewFeature.DELETE_BROWSING_DATA))
            .toString()
    }

    override fun classCallObject(className: String, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (className != "Session" || name != "fromPartition") return NOT_MINE
        val key = args.getOrNull(0) as? String ?: throw NacreTypeError("fromPartition: the partition must be a string")
        return sessions.getOrPut(key) { NacreSession(key) }
    }

    private fun cookies(s: NacreSession): CookieManager =
        if (s.partition.isEmpty()) CookieManager.getInstance()
        else ProfileStore.getInstance().getOrCreateProfile(s.partition).cookieManager

    private fun storage(s: NacreSession): WebStorage =
        if (s.partition.isEmpty()) WebStorage.getInstance()
        else ProfileStore.getInstance().getOrCreateProfile(s.partition).webStorage

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is NacreSession) return false
        when (name) {
            // The cookies a request to this URL would carry, each as a piece of text with
            // attributes (Set-Cookie syntax), parsed on the JS side
            "cookiesGet" -> {
                val url = args.getOrNull(0) as? String ?: return false
                val list = CookieManagerCompat.getCookieInfo(cookies(target), url)
                host.settle.json(callId, JSONArray(list).toString())
            }
            // Writes one. If the system refuses it (for example a Secure cookie written for an http
            // URL) it resolves to false
            "cookiesSet" -> {
                val url = args.getOrNull(0) as? String ?: return false
                val text = args.getOrNull(1) as? String ?: return false
                val manager = cookies(target)
                manager.setCookie(url, text) { ok ->
                    manager.flush()
                    host.settle.json(callId, ok.toString())
                }
            }
            "cookiesRemoveAll" -> {
                val manager = cookies(target)
                manager.removeAllCookies {
                    manager.flush()
                    host.settle.json(callId, "null")
                }
            }
            // Clears the HTTP cache (memory and disk). Java only has it on a WebView instance: a
            // throwaway WebView in this partition does it. Android documents the cache as shared by
            // the whole App, so other partitions' caches may be cleared too (not measurable)
            "clearCache" -> {
                val web = WebView(host.app)
                try {
                    if (target.partition.isNotEmpty()) WebViewCompat.setProfile(web, target.partition)
                    web.clearCache(true)
                } finally {
                    web.destroy()
                }
                host.settle.json(callId, "null")
            }
            // Clears cookies, cache and data stored by web pages together. With a site given, only
            // that site's are cleared (the system goes by registrable domain)
            "clearAll" -> {
                val site = args.getOrNull(0) as? String
                val done = Runnable { host.settle.json(callId, "null") }
                if (site == null) {
                    WebStorageCompat.deleteBrowsingData(storage(target), done)
                } else {
                    try {
                        WebStorageCompat.deleteBrowsingDataForSite(storage(target), site, done)
                    } catch (e: IllegalArgumentException) {
                        host.settle.reject(callId, "TypeError", "clearStorageData: the origin is invalid")
                    }
                }
            }
            // Clears only data stored by web pages (localStorage, IndexedDB and the like;
            // deleteAllData clears them together, whereas deleteOrigin with a host clears its
            // https/http quota-managed data and does not clear localStorage, so JS rejects
            // origin + 'localstorage' as NotSupportedError)
            "clearWebStorage" -> {
                val hostName = args.getOrNull(0) as? String
                val ws = storage(target)
                if (hostName == null) ws.deleteAllData()
                else {
                    ws.deleteOrigin("https://$hostName")
                    ws.deleteOrigin("http://$hostName")
                }
                host.settle.json(callId, "null")
            }
            else -> return false
        }
        return true
    }
}
