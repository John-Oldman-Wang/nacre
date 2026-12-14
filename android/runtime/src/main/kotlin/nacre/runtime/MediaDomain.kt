// Picking and saving photos: activity.pickVisualMedia() (the system's photo picker, through
// AndroidX activity's PickVisualMedia / PickMultipleVisualMedia contracts), the writing half of
// application.contentResolver (insert, update, delete, write, persisted permissions) and the
// MediaStore constants. The JS side is in builtin/parts/58-media.js; ContentResolver's reading half
// is in ReceiveContentDomain.kt.
//
// - A pick goes through the activity's own ActivityResultRegistry, registered for that one pick and
//   unregistered once it settles, like PermissionsDomain's requests. The activity destroyed before
//   the answer gives AbortError.
// - insert / update / delete / write run on one background thread, in the order JS called them.
//   values arrive as a map of column -> string, number, boolean or null; binary values arrive as
//   Blobs among the objects, the map holding {"@blob": index}. A whole number within ±2^53 goes to
//   ContentValues as a Long, any other number as a Double.
// - Failures resolve with {"@error": {...}} like contentResolver.read: SecurityException is
//   NotAllowedError, FileNotFoundException NotFoundError, a full disk QuotaExceededError, anything
//   else OperationError; the cause is named after the Java exception. The synchronous permission
//   calls return the same shape and JS throws it.
//
// JS has already converted and checked the arguments; this side only validates.
package nacre.runtime

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ContentResolver
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.ext.SdkExtensions
import android.provider.MediaStore
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContract
import androidx.activity.result.contract.ActivityResultContracts.PickMultipleVisualMedia
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.activity.result.contract.ActivityResultContracts.TakePicture
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileNotFoundException
import java.io.IOException
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

internal class MediaDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Activity::class.java to "Activity",
        ContentResolver::class.java to "ContentResolver",
    )

    private val mediaTypes = EnumTable<PickVisualMedia.VisualMediaType>(
        "imageAndVideo" to PickVisualMedia.ImageAndVideo,
        "imageOnly" to PickVisualMedia.ImageOnly,
        "videoOnly" to PickVisualMedia.VideoOnly,
    )

    private val tabs = EnumTable<PickVisualMedia.DefaultTab>(
        "photos" to PickVisualMedia.DefaultTab.PhotosTab,
        "albums" to PickVisualMedia.DefaultTab.AlbumsTab,
    )

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "pickVisualMediaType" to mediaTypes,
        "pickVisualMediaTab" to tabs,
    )

    private val main = Handler(Looper.getMainLooper())

    // One thread: writes to the same address happen in the order JS asked for them
    private val writers: ExecutorService = Executors.newSingleThreadExecutor { r ->
        Thread(r, "nacre.content.write").apply { isDaemon = true }
    }

    override fun close() {
        writers.shutdownNow()
    }

    // ---- MediaStore ----

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? {
        if (className != "@media") return null
        return when (name) {
            "constants" -> constants().toString()
            // [collection, volumeName]
            "getContentUri" -> {
                val volume = args.getOrNull(1) as? String ?: throw NacreTypeError("getContentUri: expected a volume name")
                val uri = when (args.getOrNull(0)) {
                    "images" -> MediaStore.Images.Media.getContentUri(volume)
                    "video" -> MediaStore.Video.Media.getContentUri(volume)
                    "audio" -> MediaStore.Audio.Media.getContentUri(volume)
                    "downloads" -> MediaStore.Downloads.getContentUri(volume)
                    "files" -> MediaStore.Files.getContentUri(volume)
                    else -> throw NacreTypeError("getContentUri: unknown collection")
                }
                JSONObject.quote(uri.toString())
            }
            "pickImagesMaxLimit" -> pickImagesMaxLimit().toString()
            else -> null
        }
    }

    private fun constants(): JSONObject {
        val columns = JSONObject()
        for ((key, value) in COLUMNS) columns.put(key, value)
        if (Build.VERSION.SDK_INT >= 36) {
            columns.put("INFERRED_DATE", MediaStore.MediaColumns.INFERRED_DATE)
            columns.put("OEM_METADATA", MediaStore.MediaColumns.OEM_METADATA)
        }
        return JSONObject()
            .put("VOLUME_EXTERNAL", MediaStore.VOLUME_EXTERNAL)
            .put("VOLUME_EXTERNAL_PRIMARY", MediaStore.VOLUME_EXTERNAL_PRIMARY)
            .put("images", MediaStore.Images.Media.EXTERNAL_CONTENT_URI.toString())
            .put("video", MediaStore.Video.Media.EXTERNAL_CONTENT_URI.toString())
            .put("audio", MediaStore.Audio.Media.EXTERNAL_CONTENT_URI.toString())
            .put("downloads", MediaStore.Downloads.EXTERNAL_CONTENT_URI.toString())
            .put("columns", columns)
    }

    // How many items the photo picker lets the user pick at once. Where there is no photo picker
    // (Android 11 and 12 without the system update that adds it) the fallback file chooser has no
    // limit
    @SuppressLint("NewApi")
    private fun pickImagesMaxLimit(): Int {
        val available = Build.VERSION.SDK_INT >= 33 || SdkExtensions.getExtensionVersion(Build.VERSION_CODES.R) >= 2
        return if (available) MediaStore.getPickImagesMaxLimit() else Int.MAX_VALUE
    }

    // ---- Picking ----

    // An exception thrown from callAsync would leave the Promise pending forever: every failure
    // settles it instead
    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean =
        try {
            asyncCall(target, name, args, objects, callId)
        } catch (e: NacreTypeError) {
            host.settle.reject(callId, "TypeError", e.message ?: "")
            true
        }

    private fun asyncCall(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target is Activity && name == "pickVisualMedia") {
            pick(target, args, callId)
            return true
        }
        if (target is Activity && name == "takePicture") {
            takePicture(target, args, callId)
            return true
        }
        if (target !is ContentResolver) return false
        val uriText = args.getOrNull(0) as? String
        if (uriText == null) {
            host.settle.reject(callId, "TypeError", "$name: expected a string")
            return true
        }
        val uri = Uri.parse(uriText)
        when (name) {
            "insert" -> {
                val values = contentValues(args.getOrNull(1), objects, name)
                background(callId, name, uriText) {
                    target.insert(uri, values)?.toString()?.let(JSONObject::quote) ?: "null"
                }
            }
            "update" -> {
                val values = contentValues(args.getOrNull(1), objects, name)
                background(callId, name, uriText) { target.update(uri, values, null, null).toString() }
            }
            "delete" -> background(callId, name, uriText) { target.delete(uri, null, null).toString() }
            // [uri, append], objects[2]: the bytes as a Blob
            "write" -> {
                val blob = objects.getOrNull(2) as? NacreBlob ?: throw NacreTypeError("write: expected a Blob")
                val mode = if (args.getOrNull(1) == true) "wa" else "wt"
                background(callId, name, uriText) {
                    val stream = target.openOutputStream(uri, mode)
                        ?: throw FileNotFoundException("the provider gave nothing for $uriText")
                    stream.use { it.write(blob.data) }
                    "null"
                }
            }
            else -> return false
        }
        return true
    }

    private fun pick(activity: Activity, args: List<*>, callId: Int) {
        val component = activity as? ComponentActivity
            ?: throw NacreTypeError("the activity must extend androidx.activity.ComponentActivity")
        val mimeType = args.getOrNull(1) as? String
        val type = if (mimeType != null) PickVisualMedia.SingleMimeType(mimeType)
                   else mediaTypes.forArgument("mediaType", args.getOrNull(0))
        val maxItems = (args.getOrNull(2) as? Number)?.toInt() ?: 1
        if (maxItems < 1) throw NacreTypeError("pickVisualMedia: maxItems must be at least 1")
        val builder = PickVisualMediaRequest.Builder()
            .setMediaType(type)
            .setOrderedSelection(args.getOrNull(3) == true)
            .setDefaultTab(tabs.forArgument("defaultTab", args.getOrNull(4)))
        (args.getOrNull(5) as? Number)?.let { builder.setAccentColor(it.toLong()) }
        if (maxItems > 1) builder.setMaxItems(maxItems)
        val request = builder.build()
        if (maxItems > 1) {
            OneShotActivityResult(
                activity = component,
                key = "nacre.pickVisualMedia.$callId",
                contract = PickMultipleVisualMedia(maxItems),
                destroyMessage = "The activity was destroyed before the user picked",
                callId = callId,
                onResult = { list -> host.settle.json(callId, JSONArray(list.map { it.toString() }).toString()) },
                onLaunchError = { e ->
                    host.settle.reject(callId, "NotSupportedError", "No app on this device can pick photos: $e")
                },
            ).start(request)
        } else {
            OneShotActivityResult(
                activity = component,
                key = "nacre.pickVisualMedia.$callId",
                contract = PickVisualMedia(),
                destroyMessage = "The activity was destroyed before the user picked",
                callId = callId,
                onResult = { uri -> host.settle.json(callId, JSONArray(listOfNotNull(uri?.toString())).toString()) },
                onLaunchError = { e ->
                    host.settle.reject(callId, "NotSupportedError", "No app on this device can pick photos: $e")
                },
            ).start(request)
        }
    }

    // ---- Camera capture (TakePicture) ----

    private class CaptureTarget(val file: File, val createdByUs: Boolean)

    private fun validateCapturePath(rawPath: String): File {
        if (!rawPath.startsWith("/")) {
            throw CaptureError("InvalidAccessError", "takePicture: path is outside shareable app directories: $rawPath")
        }
        val rawFile = File(rawPath)
        val parentCanonical = try {
            rawFile.parentFile?.canonicalFile
        } catch (e: IOException) {
            throw CaptureError("InvalidAccessError", "takePicture: cannot resolve path $rawPath: ${e.message ?: ""}")
        } ?: throw CaptureError("InvalidAccessError", "takePicture: path is outside shareable app directories: $rawPath")

        val canonical = try {
            File(parentCanonical, rawFile.name).canonicalFile
        } catch (_: IOException) {
            File(parentCanonical, rawFile.name)
        }
        val roots = ShareFileProvider.shareableRoots(host.app)
        if (!ShareFileProvider.isInShareableRoots(canonical, roots)) {
            throw CaptureError("InvalidAccessError", "takePicture: path is outside shareable app directories: $rawPath")
        }
        if (!parentCanonical.exists() || !parentCanonical.isDirectory) {
            throw CaptureError("NotFoundError", "takePicture: parent directory does not exist: $rawPath")
        }
        if (canonical.exists()) {
            if (canonical.isDirectory || !canonical.isFile) {
                throw CaptureError("InvalidAccessError", "takePicture: cannot overwrite a directory: $rawPath")
            }
            if (!canonical.canWrite()) {
                throw CaptureError("InvalidAccessError", "takePicture: file is not writable: $rawPath")
            }
        }
        return canonical
    }

    private fun prepareCaptureTarget(validated: File?): CaptureTarget {
        if (validated == null) {
            val file = try {
                File.createTempFile("nacre-camera-", ".jpg", host.app.cacheDir).canonicalFile
            } catch (e: IOException) {
                throw CaptureError("OperationError", "takePicture: failed to create output file: ${e.message ?: ""}")
            }
            return CaptureTarget(file, createdByUs = true)
        }
        if (validated.exists()) {
            return CaptureTarget(validated, createdByUs = false)
        }
        val created = try {
            validated.createNewFile()
        } catch (e: IOException) {
            throw CaptureError("OperationError", "takePicture: failed to create output file: ${e.message ?: ""}")
        }
        if (!created && !validated.exists()) {
            throw CaptureError("OperationError", "takePicture: failed to create output file: ${validated.path}")
        }
        return CaptureTarget(validated, createdByUs = true)
    }

    private fun takePicture(activity: Activity, args: List<*>, callId: Int) {
        val component = activity as? ComponentActivity
            ?: throw NacreTypeError("the activity must extend androidx.activity.ComponentActivity")

        val rawPath = args.getOrNull(0)?.let {
            it as? String ?: throw NacreTypeError("takePicture: options.path must be a string")
        }
        val validated = try {
            rawPath?.let { validateCapturePath(it) }
        } catch (e: CaptureError) {
            host.settle.reject(callId, e.errorName, e.message ?: "")
            return
        }

        // Android requires runtime CAMERA permission whenever the App's manifest declares CAMERA
        @Suppress("DEPRECATION")
        val requested = host.app.packageManager.getPackageInfo(
            host.app.packageName, PackageManager.GET_PERMISSIONS
        ).requestedPermissions ?: emptyArray()
        if (Manifest.permission.CAMERA in requested &&
            activity.checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED
        ) {
            host.settle.reject(callId, "NotAllowedError",
                               "takePicture: android.permission.CAMERA is declared in the manifest but has not been granted")
            return
        }

        val target = try {
            prepareCaptureTarget(validated)
        } catch (e: CaptureError) {
            host.settle.reject(callId, e.errorName, e.message ?: "")
            return
        }

        val uri = try {
            ShareFileProvider.contentUri(host.app, target.file)
        } catch (e: IllegalArgumentException) {
            if (target.createdByUs) target.file.delete()
            host.settle.reject(callId, "InvalidAccessError",
                               "takePicture: path cannot be shared with camera via FileProvider: ${target.file.path}")
            return
        }

        val cleanup = { if (target.createdByUs) { target.file.delete(); Unit } }
        OneShotActivityResult(
            activity = component,
            key = "nacre.takePicture.$callId",
            contract = TakePicture(),
            destroyMessage = "The activity was destroyed before the user took a picture",
            callId = callId,
            onResult = { taken ->
                if (taken) {
                    host.settle.json(callId, JSONObject.quote(target.file.path))
                } else {
                    cleanup()
                    host.settle.json(callId, "null")
                }
            },
            onCleanup = cleanup,
            onLaunchError = { e ->
                val name = when (e) {
                    is SecurityException -> "NotAllowedError"
                    is ActivityNotFoundException -> "NotSupportedError"
                    else -> "OperationError"
                }
                host.settle.reject(callId, name, "takePicture: $e")
            },
        ).start(uri)
    }

    private class CaptureError(val errorName: String, message: String) : Exception(message)

    // One activity result request: registered when it starts, unregistered when it settles
    // (answered or the activity destroyed), whichever comes first
    private inner class OneShotActivityResult<I, O>(
        private val activity: ComponentActivity,
        private val key: String,
        private val contract: ActivityResultContract<I, O>,
        private val destroyMessage: String,
        private val callId: Int,
        private val onResult: (O) -> Unit,
        private val onCleanup: () -> Unit = {},
        private val onLaunchError: (Exception) -> Unit,
    ) {
        private var settled = false
        private var launcher: ActivityResultLauncher<I>? = null
        private val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_DESTROY) {
                settle {
                    onCleanup()
                    host.settle.reject(callId, "AbortError", destroyMessage)
                }
            }
        }

        fun start(input: I) {
            if (activity.isDestroyed || activity.lifecycle.currentState == Lifecycle.State.DESTROYED) {
                settle {
                    onCleanup()
                    host.settle.reject(callId, "AbortError", destroyMessage)
                }
                return
            }
            val l = activity.activityResultRegistry.register(key, contract) { result ->
                settle { onResult(result) }
            }
            launcher = l
            activity.lifecycle.addObserver(observer)
            try {
                l.launch(input)
            } catch (e: Exception) {
                settle {
                    onCleanup()
                    onLaunchError(e)
                }
            }
        }

        private inline fun settle(body: () -> Unit) {
            if (settled) return
            settled = true
            activity.lifecycle.removeObserver(observer)
            // Unregistered after the registry has finished handing out this answer
            launcher?.let { l -> main.post { l.unregister() } }
            body()
        }
    }

    // ---- ContentResolver: writing ----

    override fun read(target: Any, name: String): String? {
        if (target !is ContentResolver || name != "persistedUriPermissions") return null
        val list = JSONArray()
        for (p in target.persistedUriPermissions) {
            list.put(
                JSONObject()
                    .put("uri", p.uri.toString())
                    .put("isReadPermission", p.isReadPermission)
                    .put("isWritePermission", p.isWritePermission)
                    .put("persistedTime", p.persistedTime),
            )
        }
        return list.toString()
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target !is ContentResolver) return null
        if (name != "takePersistableUriPermission" && name != "releasePersistableUriPermission") return null
        val uriText = args.getOrNull(0) as? String ?: throw NacreTypeError("$name: expected a string")
        var flags = 0
        if (args.getOrNull(1) == true) flags = flags or Intent.FLAG_GRANT_READ_URI_PERMISSION
        if (args.getOrNull(2) == true) flags = flags or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
        if (flags == 0) throw NacreTypeError("$name: read or write must be true")
        return try {
            val uri = Uri.parse(uriText)
            if (name == "takePersistableUriPermission") target.takePersistableUriPermission(uri, flags)
            else target.releasePersistableUriPermission(uri, flags)
            "null"
        } catch (e: Exception) {
            failure(name, uriText, e).toString()
        }
    }

    private fun contentValues(value: Any?, objects: List<Any?>, where: String): ContentValues {
        val map = value as? Map<*, *> ?: throw NacreTypeError("$where: expected an object of column values")
        val values = ContentValues()
        for ((k, v) in map) {
            val key = k as? String ?: throw NacreTypeError("$where: column names must be strings")
            if (key.isEmpty()) throw NacreTypeError("$where: a column name is empty")
            when (v) {
                null -> values.putNull(key)
                is String -> values.put(key, v)
                is Boolean -> values.put(key, v)
                is Double -> if (v == Math.rint(v) && Math.abs(v) <= MAX_SAFE) values.put(key, v.toLong()) else values.put(key, v)
                is Map<*, *> -> {
                    val index = (v["@blob"] as? Number)?.toInt()
                    val blob = index?.let { objects.getOrNull(it) } as? NacreBlob
                        ?: throw NacreTypeError("$where: unsupported value for column $key")
                    values.put(key, blob.data)
                }
                else -> throw NacreTypeError("$where: unsupported value for column $key")
            }
        }
        return values
    }

    private fun background(callId: Int, name: String, uri: String, work: () -> String) {
        writers.execute {
            try {
                host.settle.json(callId, work())
            } catch (e: OutOfMemoryError) {
                host.settle.reject(callId, "RangeError", outOfMemoryText(e))
            } catch (e: Throwable) {
                host.settle.json(callId, failure(name, uri, e).toString())
            }
        }
    }

    // Java exception -> Web DOMException name
    private fun failure(method: String, uri: String, e: Throwable): JSONObject {
        val text = e.message ?: ""
        val name = when {
            e is SecurityException -> "NotAllowedError"
            e is FileNotFoundException -> "NotFoundError"
            "ENOSPC" in text || "No space left" in text -> "QuotaExceededError"
            else -> "OperationError"
        }
        val phrase = when (name) {
            "NotAllowedError" -> "this App may not do this"
            "NotFoundError" -> "there is nothing at this address"
            "QuotaExceededError" -> "no space left on the device"
            else -> "the provider refused"
        }
        val error = JSONObject()
            .put("name", name)
            .put("message", "$method: $phrase: $uri")
            .put("exception", e.javaClass.simpleName)
            .put("detail", text)
        return JSONObject().put("@error", error)
    }

    companion object {
        private const val MAX_SAFE = 9007199254740991.0

        // MediaStore.MediaColumns, all there from Android 11 (INFERRED_DATE and OEM_METADATA are
        // added from Android 16). DATA is left out: deprecated, and writing it is refused
        private val COLUMNS = listOf(
            "ALBUM" to MediaStore.MediaColumns.ALBUM,
            "ALBUM_ARTIST" to MediaStore.MediaColumns.ALBUM_ARTIST,
            "ARTIST" to MediaStore.MediaColumns.ARTIST,
            "AUTHOR" to MediaStore.MediaColumns.AUTHOR,
            "BITRATE" to MediaStore.MediaColumns.BITRATE,
            "BUCKET_DISPLAY_NAME" to MediaStore.MediaColumns.BUCKET_DISPLAY_NAME,
            "BUCKET_ID" to MediaStore.MediaColumns.BUCKET_ID,
            "CAPTURE_FRAMERATE" to MediaStore.MediaColumns.CAPTURE_FRAMERATE,
            "CD_TRACK_NUMBER" to MediaStore.MediaColumns.CD_TRACK_NUMBER,
            "COMPILATION" to MediaStore.MediaColumns.COMPILATION,
            "COMPOSER" to MediaStore.MediaColumns.COMPOSER,
            "DATE_ADDED" to MediaStore.MediaColumns.DATE_ADDED,
            "DATE_EXPIRES" to MediaStore.MediaColumns.DATE_EXPIRES,
            "DATE_MODIFIED" to MediaStore.MediaColumns.DATE_MODIFIED,
            "DATE_TAKEN" to MediaStore.MediaColumns.DATE_TAKEN,
            "DISC_NUMBER" to MediaStore.MediaColumns.DISC_NUMBER,
            "DISPLAY_NAME" to MediaStore.MediaColumns.DISPLAY_NAME,
            "DOCUMENT_ID" to MediaStore.MediaColumns.DOCUMENT_ID,
            "DURATION" to MediaStore.MediaColumns.DURATION,
            "GENERATION_ADDED" to MediaStore.MediaColumns.GENERATION_ADDED,
            "GENERATION_MODIFIED" to MediaStore.MediaColumns.GENERATION_MODIFIED,
            "GENRE" to MediaStore.MediaColumns.GENRE,
            "HEIGHT" to MediaStore.MediaColumns.HEIGHT,
            "INSTANCE_ID" to MediaStore.MediaColumns.INSTANCE_ID,
            "IS_DOWNLOAD" to MediaStore.MediaColumns.IS_DOWNLOAD,
            "IS_DRM" to MediaStore.MediaColumns.IS_DRM,
            "IS_FAVORITE" to MediaStore.MediaColumns.IS_FAVORITE,
            "IS_PENDING" to MediaStore.MediaColumns.IS_PENDING,
            "IS_TRASHED" to MediaStore.MediaColumns.IS_TRASHED,
            "MIME_TYPE" to MediaStore.MediaColumns.MIME_TYPE,
            "NUM_TRACKS" to MediaStore.MediaColumns.NUM_TRACKS,
            "ORIENTATION" to MediaStore.MediaColumns.ORIENTATION,
            "ORIGINAL_DOCUMENT_ID" to MediaStore.MediaColumns.ORIGINAL_DOCUMENT_ID,
            "OWNER_PACKAGE_NAME" to MediaStore.MediaColumns.OWNER_PACKAGE_NAME,
            "RELATIVE_PATH" to MediaStore.MediaColumns.RELATIVE_PATH,
            "RESOLUTION" to MediaStore.MediaColumns.RESOLUTION,
            "SIZE" to MediaStore.MediaColumns.SIZE,
            "TITLE" to MediaStore.MediaColumns.TITLE,
            "VOLUME_NAME" to MediaStore.MediaColumns.VOLUME_NAME,
            "WIDTH" to MediaStore.MediaColumns.WIDTH,
            "WRITER" to MediaStore.MediaColumns.WRITER,
            "XMP" to MediaStore.MediaColumns.XMP,
            "YEAR" to MediaStore.MediaColumns.YEAR,
        )
    }
}
