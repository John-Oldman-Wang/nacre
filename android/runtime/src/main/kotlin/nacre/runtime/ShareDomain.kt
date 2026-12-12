// System share sheet: activity.canShare() and activity.share() with text, URL, and
// FileProvider-backed local files. The JS side is in builtin/parts/62-share.js.
//
// - canShare(options): validates that shareable content exists and that every file path resolves
//   inside shareable app sandbox roots (filesDir, cacheDir, externalFilesDir, externalCacheDir),
//   exists, is a regular file, and is readable.
// - share(options): builds Intent.ACTION_SEND (or ACTION_SEND_MULTIPLE for multiple files), maps
//   files to content:// URIs via ShareFileProvider with FLAG_GRANT_READ_URI_PERMISSION and ClipData,
//   and launches Intent.createChooser() with an IntentSender (PendingIntent + dynamically registered
//   BroadcastReceiver with RECEIVER_NOT_EXPORTED).
// - Cancellation handling: Android does not invoke the IntentSender callback when the user presses
//   Back from the chooser without picking a target. A lifecycle observer tracks ON_PAUSE followed by
//   ON_RESUME and resolves { completed: false, target: null } after a short grace window so an
//   in-flight IntentSender broadcast is not beaten.
package nacre.runtime

import android.app.Activity
import android.app.PendingIntent
import android.content.ActivityNotFoundException
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.webkit.MimeTypeMap
import androidx.activity.ComponentActivity
import androidx.core.content.FileProvider
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.IOException

internal class ShareDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Activity::class.java to "Activity",
    )

    private val mainHandler = Handler(Looper.getMainLooper())
    private val activeSessions = mutableSetOf<ShareSession>()

    override fun close() {
        for (session in activeSessions.toList()) {
            session.cancelOnClose()
        }
        activeSessions.clear()
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target !is Activity || name != "canShare") return null
        val req = parseRequest(args.getOrNull(0), "canShare")
        if (!req.hasContent) return "false"
        if (target.isDestroyed || target.isFinishing) return "false"
        if ((target as? ComponentActivity)?.lifecycle?.currentState == Lifecycle.State.DESTROYED) return "false"
        return try {
            prepareShare(req)
            "true"
        } catch (_: ShareError) {
            "false"
        }
    }

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? {
        if (className != "@share" || name != "inspect") return null
        val req = parseRequest(args.getOrNull(0), "share")
        if (!req.hasContent) {
            throw NacreTypeError("share: at least one of text, url, or non-empty files is required")
        }
        val prepared = prepareShare(req)
        val intent = prepared.intent
        return JSONObject()
            .put("action", intent.action ?: JSONObject.NULL)
            .put("type", intent.type ?: JSONObject.NULL)
            .put("text", intent.getStringExtra(Intent.EXTRA_TEXT) ?: JSONObject.NULL)
            .put("title", intent.getStringExtra(Intent.EXTRA_TITLE) ?: JSONObject.NULL)
            .put("subject", intent.getStringExtra(Intent.EXTRA_SUBJECT) ?: JSONObject.NULL)
            .put("chooserTitle", req.chooserTitle ?: JSONObject.NULL)
            .put("uris", JSONArray(prepared.uris.map { it.toString() }))
            .put("mimeTypes", JSONArray(prepared.mimeTypes))
            .put("clipItemCount", intent.clipData?.itemCount ?: 0)
            .put("grantReadPermission", (intent.flags and Intent.FLAG_GRANT_READ_URI_PERMISSION) != 0)
            .toString()
    }

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is Activity || name != "share") return false
        try {
            val req = parseRequest(args.getOrNull(0), "share")
            if (!req.hasContent) {
                throw NacreTypeError("share: at least one of text, url, or non-empty files is required")
            }
            val component = target as? ComponentActivity
                ?: throw NacreTypeError("the activity must extend androidx.activity.ComponentActivity")
            if (component.isDestroyed || component.isFinishing ||
                component.lifecycle.currentState == Lifecycle.State.DESTROYED
            ) {
                throw ShareError("InvalidStateError", "Failed to execute 'share' on 'Activity': the activity has been destroyed")
            }
            if (component.lifecycle.currentState != Lifecycle.State.RESUMED) {
                throw ShareError("InvalidStateError", "Failed to execute 'share' on 'Activity': the activity is not resumed")
            }
            if (activeSessions.any { it.activity === component }) {
                throw ShareError("InvalidStateError", "Failed to execute 'share' on 'Activity': a share sheet is already open on this activity")
            }
            val prepared = prepareShare(req)
            ShareSession(component, callId).start(prepared.intent, req.chooserTitle)
        } catch (e: NacreTypeError) {
            host.settle.reject(callId, "TypeError", e.message ?: "")
        } catch (e: ShareError) {
            host.settle.reject(callId, e.domName, e.message ?: "")
        }
        return true
    }

    // ---- Parsing & FileProvider resolution ----

    private class FileInput(val path: String, val mimeType: String?, val name: String?)

    private class ShareRequest(
        val text: String?,
        val url: String?,
        val title: String?,
        val subject: String?,
        val chooserTitle: String?,
        val files: List<FileInput>,
    ) {
        val hasContent: Boolean
            get() = !text.isNullOrEmpty() || !url.isNullOrEmpty() || files.isNotEmpty()
    }

    private class PreparedShare(
        val intent: Intent,
        val uris: List<Uri>,
        val mimeTypes: List<String>,
    )

    private class ShareError(val domName: String, message: String) : RuntimeException(message)

    private fun nonEmptyString(v: Any?): String? = (v as? String)?.takeIf { it.isNotEmpty() }

    private fun parseRequest(value: Any?, where: String): ShareRequest {
        val map = value as? Map<*, *> ?: throw NacreTypeError("$where: expected a share options object")
        val text = nonEmptyString(map["text"])
        val url = nonEmptyString(map["url"])
        val title = nonEmptyString(map["title"])
        val subject = nonEmptyString(map["subject"])
        val chooserTitle = nonEmptyString(map["chooserTitle"])
        val rawFiles = map["files"] as? List<*> ?: emptyList<Any?>()
        val files = rawFiles.map { entry ->
            val item = entry as? Map<*, *> ?: throw NacreTypeError("$where: expected a file object")
            val path = item["path"] as? String
            if (path.isNullOrEmpty()) throw NacreTypeError("$where: file.path must be a non-empty string")
            val mimeType = item["mimeType"]?.let { m ->
                (m as? String)?.takeIf { it.isNotEmpty() }
                    ?: throw NacreTypeError("$where: file.mimeType must be a non-empty string")
            }
            val name = item["name"]?.let { n ->
                (n as? String)?.takeIf { it.isNotEmpty() }
                    ?: throw NacreTypeError("$where: file.name must be a non-empty string")
            }
            FileInput(path, mimeType, name)
        }
        return ShareRequest(text, url, title, subject, chooserTitle, files)
    }

    private fun shareableRoots(): List<File> {
        val app = host.app
        return listOfNotNull(
            app.filesDir,
            app.cacheDir,
            app.getExternalFilesDir(null),
            app.externalCacheDir,
        ).mapNotNull { dir ->
            try {
                dir.canonicalFile
            } catch (_: IOException) {
                null
            }
        }
    }

    private fun resolveShareableFile(rawPath: String, roots: List<File>): File {
        val parsedPath = if (rawPath.startsWith("file://")) {
            Uri.parse(rawPath).path
                ?: throw ShareError("InvalidAccessError", "share: invalid file URI: $rawPath")
        } else {
            rawPath
        }
        if (!parsedPath.startsWith("/")) {
            throw ShareError("InvalidAccessError", "share: path is outside shareable app directories: $rawPath")
        }
        val canonical = try {
            File(parsedPath).canonicalFile
        } catch (e: IOException) {
            throw ShareError("InvalidAccessError", "share: cannot resolve path $rawPath: ${e.message ?: ""}")
        }
        val canonicalPath = canonical.path
        val inSandbox = roots.any { root -> canonicalPath.startsWith("${root.path}${File.separator}") }
        if (!inSandbox) {
            throw ShareError("InvalidAccessError", "share: path is outside shareable app directories: $rawPath")
        }
        if (!canonical.exists()) {
            throw ShareError("NotFoundError", "share: file does not exist: $rawPath")
        }
        if (canonical.isDirectory || !canonical.isFile) {
            throw ShareError("InvalidAccessError", "share: cannot share a directory: $rawPath")
        }
        if (!canonical.canRead()) {
            throw ShareError("InvalidAccessError", "share: file is not readable: $rawPath")
        }
        return canonical
    }

    private fun inferMimeType(file: File, displayName: String?): String {
        val candidates = listOfNotNull(displayName, file.name)
        for (candidate in candidates) {
            val dot = candidate.lastIndexOf('.')
            if (dot >= 0 && dot < candidate.length - 1) {
                val ext = candidate.substring(dot + 1).lowercase()
                val mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext)
                if (!mime.isNullOrEmpty()) return mime
            }
        }
        return "application/octet-stream"
    }

    private fun commonMimeType(types: List<String>): String {
        if (types.isEmpty()) return "text/plain"
        val first = types[0]
        if (types.all { it == first }) return first
        val top = first.substringBefore('/', "")
        if (top.isNotEmpty() && types.all { it.substringBefore('/', "") == top }) {
            return "$top/*"
        }
        return "*/*"
    }

    private fun prepareShare(req: ShareRequest): PreparedShare {
        val roots = shareableRoots()
        val authority = "${host.app.packageName}.nacre.fileprovider"
        val uris = ArrayList<Uri>(req.files.size)
        val mimeTypes = ArrayList<String>(req.files.size)

        for (fileInput in req.files) {
            val resolved = resolveShareableFile(fileInput.path, roots)
            val uri = try {
                if (fileInput.name != null) {
                    FileProvider.getUriForFile(host.app, authority, resolved, fileInput.name)
                } else {
                    FileProvider.getUriForFile(host.app, authority, resolved)
                }
            } catch (e: IllegalArgumentException) {
                throw ShareError("InvalidAccessError", "share: path cannot be shared by FileProvider: ${fileInput.path}")
            }
            val mime = fileInput.mimeType ?: inferMimeType(resolved, fileInput.name)
            uris.add(uri)
            mimeTypes.add(mime)
        }

        val intent = Intent()
        val sharedText = when {
            req.text != null && req.url != null -> "${req.text}\n${req.url}"
            req.text != null -> req.text
            req.url != null -> req.url
            else -> null
        }
        if (sharedText != null) intent.putExtra(Intent.EXTRA_TEXT, sharedText)
        if (req.subject != null) intent.putExtra(Intent.EXTRA_SUBJECT, req.subject)
        if (req.title != null) intent.putExtra(Intent.EXTRA_TITLE, req.title)

        if (uris.isEmpty()) {
            intent.action = Intent.ACTION_SEND
            intent.type = "text/plain"
        } else {
            if (uris.size == 1) {
                intent.action = Intent.ACTION_SEND
                intent.type = mimeTypes[0]
                intent.putExtra(Intent.EXTRA_STREAM, uris[0])
            } else {
                intent.action = Intent.ACTION_SEND_MULTIPLE
                intent.type = commonMimeType(mimeTypes)
                intent.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
            }
            val clipLabel = req.title ?: req.subject ?: ""
            val clip = ClipData.newUri(host.app.contentResolver, clipLabel, uris[0])
            for (i in 1 until uris.size) {
                clip.addItem(ClipData.Item(uris[i]))
            }
            intent.clipData = clip
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }

        return PreparedShare(intent, uris, mimeTypes)
    }

    // ---- Active chooser session ----

    private inner class ShareSession(
        val activity: ComponentActivity,
        private val callId: Int,
    ) {
        private var settled = false
        private var observing = false
        private var sawPause = false
        private var receiverRegistered = false
        private var pendingIntent: PendingIntent? = null

        private val action = "${host.app.packageName}.nacre.SHARE_RESULT.$callId"

        private val cancelFallback = Runnable {
            settle {
                host.settle.json(
                    callId,
                    JSONObject().put("completed", false).put("target", JSONObject.NULL).toString(),
                )
            }
        }

        private val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) {
                val chosen: ComponentName? = if (Build.VERSION.SDK_INT >= 33) {
                    intent.getParcelableExtra(Intent.EXTRA_CHOSEN_COMPONENT, ComponentName::class.java)
                } else {
                    @Suppress("DEPRECATION")
                    intent.getParcelableExtra(Intent.EXTRA_CHOSEN_COMPONENT)
                }
                settle {
                    host.settle.json(
                        callId,
                        JSONObject()
                            .put("completed", true)
                            .put("target", chosen?.flattenToString() ?: JSONObject.NULL)
                            .toString(),
                    )
                }
            }
        }

        private val lifecycleObserver = LifecycleEventObserver { _, event ->
            if (!observing || settled) return@LifecycleEventObserver
            when (event) {
                Lifecycle.Event.ON_PAUSE -> {
                    sawPause = true
                    mainHandler.removeCallbacks(cancelFallback)
                }
                Lifecycle.Event.ON_RESUME -> {
                    if (sawPause) {
                        mainHandler.removeCallbacks(cancelFallback)
                        mainHandler.postDelayed(cancelFallback, CANCEL_GRACE_MS)
                    }
                }
                Lifecycle.Event.ON_DESTROY -> {
                    settle {
                        host.settle.reject(callId, "AbortError", "The activity was destroyed before sharing completed")
                    }
                }
                else -> {}
            }
        }

        fun start(shareIntent: Intent, chooserTitle: String?) {
            activeSessions.add(this)
            val broadcastIntent = Intent(action).setPackage(host.app.packageName)
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
            val sender = PendingIntent.getBroadcast(host.app, callId, broadcastIntent, flags)
            pendingIntent = sender

            val filter = IntentFilter(action)
            if (Build.VERSION.SDK_INT >= 33) {
                host.app.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED)
            } else {
                host.app.registerReceiver(receiver, filter)
            }
            receiverRegistered = true

            // Guard against initial state replay inside addObserver()
            activity.lifecycle.addObserver(lifecycleObserver)
            observing = true

            val chooser = Intent.createChooser(shareIntent, chooserTitle, sender.intentSender)
            try {
                activity.startActivity(chooser)
            } catch (e: ActivityNotFoundException) {
                settle { host.settle.reject(callId, "NotSupportedError", "No app on this device can share this content: $e") }
            } catch (e: SecurityException) {
                settle { host.settle.reject(callId, "NotAllowedError", "Sharing was blocked by the system: $e") }
            } catch (e: Exception) {
                settle { host.settle.reject(callId, "OperationError", "Failed to open share sheet: $e") }
            }
        }

        fun cancelOnClose() {
            settle {
                host.settle.reject(callId, "AbortError", "The runtime shut down before sharing completed")
            }
        }

        private inline fun settle(body: () -> Unit) {
            if (settled) return
            settled = true
            observing = false
            activeSessions.remove(this)
            mainHandler.removeCallbacks(cancelFallback)
            activity.lifecycle.removeObserver(lifecycleObserver)
            if (receiverRegistered) {
                receiverRegistered = false
                try {
                    host.app.unregisterReceiver(receiver)
                } catch (_: IllegalArgumentException) {
                }
            }
            pendingIntent?.cancel()
            pendingIntent = null
            body()
        }
    }

    companion object {
        private const val CANCEL_GRACE_MS = 200L
    }
}
