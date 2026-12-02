// The image group: decoding (Java's ImageDecoder), Bitmap, BitmapDrawable, AnimatedImageDrawable,
// ImageView. The JS side is in builtin/parts/34-image.js.
//
// Following the general rules for binding classes:
// - Bitmap and animated images are value objects; reads and writes go straight to the native
//   object.
// - BitmapDrawable keeps its state only in JS; each time it is used on an attached view, JS has
//   this side build one for that activity (a "place"). Each place of an animated image is an
//   AnimatedImagePlace (see that file).
// - JS is the source of truth for ImageView's state; this side only sets it and does not read back.
//
// Decoding is done on background threads (Java's decoding is synchronous, and decoding a large
// image on the main thread stalls it) and settled with settle when done. Exceptions thrown by Java
// itself (DecodeException, FileNotFoundException...) reject with the exception's simple class name.
// Values arrive already in the units native wants (lengths in pixels, colors as unsigned ARGB
// integers); JS has checked them once, this side only validates.
package nacre.runtime

import android.content.res.Resources
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.graphics.PorterDuff
import android.graphics.Rect
import android.graphics.Shader
import android.graphics.drawable.Animatable2
import android.graphics.drawable.AnimatedImageDrawable
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.os.Build
import android.widget.ImageView
import org.json.JSONObject
import java.nio.ByteBuffer
import java.util.IdentityHashMap
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

internal class ImageDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        // The decoding source: one is built per decode and thrown away after use, never handed to
        // JS (JS gives a path or bytes directly)
        ImageDecoder.Source::class.java to "@imageSource",
        Bitmap::class.java to "Bitmap",
        BitmapDrawable::class.java to "BitmapDrawable",
        AnimatedImageDrawable::class.java to "AnimatedImageDrawable",
        // One place of an animated image, only for JS's native stand-in
        AnimatedImagePlace::class.java to "@animatedImagePlace",
        ImageView::class.java to "ImageView",
    )

    // Threads used for decoding. Two: several images can be decoded at once without taking all the
    // cores at a time
    private val decoders: ExecutorService = Executors.newFixedThreadPool(2) { r ->
        Thread(r, "nacre.image.decode").apply { isDaemon = true }
    }

    override fun close() {
        decoders.shutdownNow()
    }

    // ---- Enums ----

    private val allocators = EnumTable(
        "default" to ImageDecoder.ALLOCATOR_DEFAULT,
        "software" to ImageDecoder.ALLOCATOR_SOFTWARE,
        "sharedMemory" to ImageDecoder.ALLOCATOR_SHARED_MEMORY,
        "hardware" to ImageDecoder.ALLOCATOR_HARDWARE)

    private val memoryPolicies = EnumTable(
        "lowRam" to ImageDecoder.MEMORY_POLICY_LOW_RAM,
        "default" to ImageDecoder.MEMORY_POLICY_DEFAULT)

    private val scaleTypes = EnumTable(
        "matrix" to ImageView.ScaleType.MATRIX,
        "fitXY" to ImageView.ScaleType.FIT_XY,
        "fitStart" to ImageView.ScaleType.FIT_START,
        "fitCenter" to ImageView.ScaleType.FIT_CENTER,
        "fitEnd" to ImageView.ScaleType.FIT_END,
        "center" to ImageView.ScaleType.CENTER,
        "centerCrop" to ImageView.ScaleType.CENTER_CROP,
        "centerInside" to ImageView.ScaleType.CENTER_INSIDE)

    // Shader.TileMode. DECAL only exists from API 31; on 11 it is not in the table (written in JS
    // it is an unknown name)
    private val tileModes: EnumTable<Shader.TileMode> =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            EnumTable("clamp" to Shader.TileMode.CLAMP, "repeat" to Shader.TileMode.REPEAT,
                      "mirror" to Shader.TileMode.MIRROR, "decal" to Shader.TileMode.DECAL)
        } else {
            EnumTable("clamp" to Shader.TileMode.CLAMP, "repeat" to Shader.TileMode.REPEAT,
                      "mirror" to Shader.TileMode.MIRROR)
        }

    // PorterDuff.Mode: underscores removed and converted to camel case (SRC_ATOP -> srcAtop), in
    // Java's order
    private val porterDuffModes = EnumTable(*PorterDuff.Mode.values().map { camel(it.name) to it }.toTypedArray())

    // The sentinel for AnimatedImageDrawable.repeatCount: play forever
    private val repeatCounts = EnumTable("infinite" to AnimatedImageDrawable.REPEAT_INFINITE)

    // The names are handed to JS (fetched once at startup), and misspelled names are caught on the
    // spot in JS. Table names must be unique across all domains
    override val enums: Map<String, EnumTable<*>> = mapOf(
        "imageAllocator" to allocators,
        "imageMemoryPolicy" to memoryPolicies,
        "scaleType" to scaleTypes,
        "bitmapTileMode" to tileModes,
        "porterDuffMode" to porterDuffModes,
        "repeatCount" to repeatCounts,
    )

    // ---- Value validation (JS has already converted per Web IDL and checked ranges) ----

    private fun int(v: Any?, what: String): Int =
        (v as? Double)?.toInt() ?: throw NacreTypeError("$what must be a number")

    private fun bool(v: Any?, what: String): Boolean =
        v as? Boolean ?: throw NacreTypeError("$what must be a boolean")

    private fun color(v: Any?, what: String): Int {
        val d = v as? Double ?: throw NacreTypeError("$what must be a color")
        if (d < 0 || d > 0xFFFFFFFFL.toDouble() || d != Math.floor(d)) throw NacreTypeError("$what must be a color")
        return d.toLong().toInt()
    }

    private fun quote(s: String): String = JSONObject.quote(s)

    private fun argb(c: Int): String = (c.toLong() and 0xFFFFFFFFL).toString()

    // ---- Constructing objects ----

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? = when (className) {
        // Source: a Blob, or a path in assets/ (using the App's assets, not an activity's). The
        // path is only opened when decoding, so a missing file is rejected at decode time
        "@imageSource" -> {
            val blob = objects.getOrNull(0) as? NacreBlob
            val path = args.getOrNull(0) as? String
            when {
                blob != null -> ImageDecoder.createSource(ByteBuffer.wrap(blob.data))
                path != null -> ImageDecoder.createSource(host.app.assets, "$PROJECT_ASSETS/$path")
                else -> throw NacreTypeError("AImageDecoder: expected a Blob or a path")
            }
        }
        // A place: Resources is not used (no activity is borrowed); the density is that of the
        // activity JS passed (dpi). If the bitmap was recycled nothing is drawn: a detached view
        // re-attached after its bitmap was recycled ends up here
        "BitmapDrawable" -> {
            val o = objects.getOrNull(0)
            if (o != null && o !is Bitmap) throw NacreTypeError("BitmapDrawable: argument 1 must be a Bitmap")
            val bitmap = (o as Bitmap?)?.takeUnless { it.isRecycled }
            BitmapDrawable(null as Resources?, bitmap).apply { setTargetDensity(int(args.getOrNull(1), "density")) }
        }
        "@animatedImagePlace" -> AnimatedImagePlace(
            objects.getOrNull(0) as? AnimatedImageDrawable
                ?: throw NacreTypeError("AnimatedImageDrawable: argument 1 must be an AnimatedImageDrawable"))
        "ImageView" -> ImageView(
            objects.getOrNull(0) as? android.content.Context
                ?: throw NacreTypeError("ImageView: argument 1 must be a Context"))
        // Bitmap and AnimatedImageDrawable are only created by decoding and class methods
        else -> throw NacreTypeError("Illegal constructor: $className cannot be constructed")
    }

    // ---- Reading properties: of value objects ----

    override fun read(target: Any, name: String): String? = when (target) {
        is Bitmap -> readBitmap(target, name)
        is AnimatedImageDrawable -> readAnimated(target, name)
        else -> null
    }

    private fun readBitmap(b: Bitmap, name: String): String? = when (name) {
        "width" -> b.width.toString()
        "height" -> b.height.toString()
        "config" -> b.config?.let { quote(camel(it.name)) } ?: "null"
        "density" -> if (b.density == Bitmap.DENSITY_NONE) "null" else b.density.toString()
        "byteCount" -> b.byteCount.toString()
        "allocationByteCount" -> b.allocationByteCount.toString()
        "isMutable" -> b.isMutable.toString()
        "isPremultiplied" -> b.isPremultiplied.toString()
        "hasAlpha" -> b.hasAlpha().toString()
        "isRecycled" -> b.isRecycled.toString()
        // The fields JS uses to check arguments, read in one go
        "@info" -> JSONObject()
            .put("width", b.width)
            .put("height", b.height)
            .put("config", b.config?.let { camel(it.name) } ?: JSONObject.NULL)
            .put("isRecycled", b.isRecycled)
            .toString()
        else -> null
    }

    private fun readAnimated(d: AnimatedImageDrawable, name: String): String? = when (name) {
        "repeatCount" -> repeatCounts.name(d.repeatCount)?.let(::quote) ?: d.repeatCount.toString()
        "isRunning" -> d.isRunning.toString()
        else -> null
    }

    // ---- Writing properties ----

    override fun write(target: Any, name: String, value: Any?): Boolean {
        when {
            target is Bitmap && name == "density" ->
                target.density = if (value == null) Bitmap.DENSITY_NONE else int(value, name)
            // null means no tiling
            target is BitmapDrawable && name == "tileModeX" ->
                target.tileModeX = value?.let { tileModes.forArgument(name, it) }
            target is BitmapDrawable && name == "tileModeY" ->
                target.tileModeY = value?.let { tileModes.forArgument(name, it) }
            target is BitmapDrawable && name == "isFilterBitmap" -> target.isFilterBitmap = bool(value, name)
            target is AnimatedImageDrawable && name == "repeatCount" ->
                target.repeatCount = if (value is String) repeatCounts.forArgument(name, value) else int(value, name)
            target is ImageView -> return writeImageView(target, name, value)
            else -> return false
        }
        return true
    }

    private fun writeImageView(v: ImageView, name: String, value: Any?): Boolean {
        when (name) {
            "scaleType" -> v.scaleType = scaleTypes.forArgument(name, value)
            "adjustViewBounds" -> v.adjustViewBounds = bool(value, name)
            // Pixels; null means no limit
            "maxWidth" -> v.maxWidth = if (value == null) Int.MAX_VALUE else int(value, name)
            "maxHeight" -> v.maxHeight = if (value == null) Int.MAX_VALUE else int(value, name)
            // 0–255
            "imageAlpha" -> v.imageAlpha = int(value, name)
            "cropToPadding" -> v.cropToPadding = bool(value, name)
            else -> return false
        }
        return true
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        when {
            target is Bitmap && name == "getPixel" ->
                return argb(target.getPixel(int(args.getOrNull(0), name), int(args.getOrNull(1), name)))
            target is Bitmap && name == "recycle" -> target.recycle()
            target is AnimatedImageDrawable && name == "start" -> target.start()
            target is AnimatedImageDrawable && name == "stop" -> target.stop()
            // drawable is the place JS built in this activity
            target is ImageView && name == "setImageDrawable" -> {
                val o = objects.getOrNull(0)
                if (o != null && o !is Drawable) throw NacreTypeError("setImageDrawable: argument 1 must be a Drawable")
                target.setImageDrawable(o as Drawable?)
            }
            // Tint: color and blend mode; a null color removes it
            target is ImageView && name == "@colorFilter" -> {
                val c = args.getOrNull(0)
                if (c == null) target.clearColorFilter()
                else target.setColorFilter(color(c, "colorFilter"), porterDuffModes.forArgument("mode", args.getOrNull(1)))
            }
            else -> return null
        }
        return "null"
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? = when {
        // The two Bitmap class methods cross the bridge on the source bitmap (Java may return the
        // source bitmap as is, and the same object must get the same wrapper)
        target is Bitmap && name == "createScaledBitmap" -> Bitmap.createScaledBitmap(
            target, int(args.getOrNull(0), name), int(args.getOrNull(1), name), bool(args.getOrNull(2), name))
        target is Bitmap && name == "createBitmap" -> Bitmap.createBitmap(
            target, int(args.getOrNull(0), name), int(args.getOrNull(1), name),
            int(args.getOrNull(2), name), int(args.getOrNull(3), name))
        else -> NOT_MINE
    }

    // ---- Decoding: done in the background, settled through a Promise ----

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is ImageDecoder.Source) return false
        when (name) {
            "decodeHeader" -> decoders.execute { settleFailures(callId) { decodeHeader(target, callId) } }
            "decodeBitmap", "decodeDrawable" -> {
                // The settings are fully validated here first (on the main thread). Throwing inside
                // an async call would leave the Promise hanging, so it rejects by itself
                val settings = try {
                    Settings.from(args.getOrNull(0) as? Map<*, *>, this)
                } catch (e: NacreTypeError) {
                    host.settle.reject(callId, "TypeError", e.message ?: "")
                    return true
                }
                decoders.execute {
                    settleFailures(callId) {
                        val listener = ImageDecoder.OnHeaderDecodedListener { decoder, _, _ -> settings.apply(decoder) }
                        val result: Any = if (name == "decodeBitmap") {
                            ImageDecoder.decodeBitmap(target, listener)
                        } else {
                            // A still image returns the decoded bitmap, and JS wraps it in its own
                            // BitmapDrawable (state kept only in JS)
                            when (val d = ImageDecoder.decodeDrawable(target, listener)) {
                                is AnimatedImageDrawable -> d
                                is BitmapDrawable -> d.bitmap
                                else -> throw NacreTypeError("decodeDrawable: ${d.javaClass.simpleName} is not supported")
                            }
                        }
                        host.settle.obj(callId, result)
                    }
                }
            }
            else -> return false
        }
        return true
    }

    // Header only: as soon as the ImageInfo is available, abort by throwing our own exception,
    // without decoding a single pixel. ImageInfo cannot be used after the callback returns, so it
    // is copied into JSON on the spot
    private class HeaderOnly(val json: String) : RuntimeException()

    private fun decodeHeader(source: ImageDecoder.Source, callId: Int) {
        try {
            ImageDecoder.decodeDrawable(source) { _, info, _ ->
                throw HeaderOnly(JSONObject()
                    .put("width", info.size.width)
                    .put("height", info.size.height)
                    .put("mimeType", info.mimeType)
                    .put("isAnimated", info.isAnimated)
                    .toString())
            }
            throw IllegalStateException("decodeHeader: the header listener was not called")
        } catch (header: HeaderOnly) {
            host.settle.json(callId, header.json)
        }
    }

    private inline fun settleFailures(callId: Int, block: () -> Unit) {
        try {
            block()
        } catch (e: NacreTypeError) {
            host.settle.reject(callId, "TypeError", e.message ?: "")
        } catch (e: Throwable) {
            host.settle.reject(callId, e.javaClass.simpleName, e.message ?: "")
        }
    }

    // Decoding settings: the set... calls in OnHeaderDecodedListener, written by JS as one object
    // (JS does not implement Java interfaces). Sizes are pixels; crop is [x, y, width, height]
    private class Settings(
        val targetSize: IntArray?, val targetSampleSize: Int?, val crop: Rect?, val allocator: Int?,
        val mutableRequired: Boolean?, val unpremultipliedRequired: Boolean?, val memorySizePolicy: Int?,
        val decodeAsAlphaMaskEnabled: Boolean?,
    ) {
        fun apply(d: ImageDecoder) {
            targetSize?.let { d.setTargetSize(it[0], it[1]) }
            targetSampleSize?.let { d.setTargetSampleSize(it) }
            crop?.let { d.crop = it }
            allocator?.let { d.allocator = it }
            mutableRequired?.let { d.isMutableRequired = it }
            unpremultipliedRequired?.let { d.isUnpremultipliedRequired = it }
            memorySizePolicy?.let { d.memorySizePolicy = it }
            decodeAsAlphaMaskEnabled?.let { d.isDecodeAsAlphaMaskEnabled = it }
        }

        companion object {
            fun from(map: Map<*, *>?, domain: ImageDomain): Settings {
                if (map == null) return Settings(null, null, null, null, null, null, null, null)
                fun ints(key: String, n: Int): IntArray? {
                    val v = map[key] ?: return null
                    val list = v as? List<*> ?: throw NacreTypeError("$key must be an object")
                    if (list.size != n) throw NacreTypeError("$key must be an object")
                    return IntArray(n) { domain.int(list[it], key) }
                }
                fun boolOf(key: String) = map[key]?.let { domain.bool(it, key) }
                val crop = ints("crop", 4)?.let { Rect(it[0], it[1], it[0] + it[2], it[1] + it[3]) }
                return Settings(
                    targetSize = ints("targetSize", 2),
                    targetSampleSize = map["targetSampleSize"]?.let { domain.int(it, "targetSampleSize") },
                    crop = crop,
                    allocator = map["allocator"]?.let { domain.allocators.forArgument("allocator", it) },
                    mutableRequired = boolOf("mutableRequired"),
                    unpremultipliedRequired = boolOf("unpremultipliedRequired"),
                    memorySizePolicy = map["memorySizePolicy"]?.let {
                        domain.memoryPolicies.forArgument("memorySizePolicy", it)
                    },
                    decodeAsAlphaMaskEnabled = boolOf("decodeAsAlphaMaskEnabled"),
                )
            }
        }
    }

    // ---- Class-level methods ----

    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? =
        if (className == "AImageDecoder" && name == "isMimeTypeSupported") {
            val mime = args.getOrNull(0) as? String ?: throw NacreTypeError("isMimeTypeSupported: expected a string")
            ImageDecoder.isMimeTypeSupported(mime).toString()
        } else {
            null
        }

    // ---- Animated image events: the callback is only installed when someone subscribes ----

    private class Watch(val callback: Animatable2.AnimationCallback, val types: MutableSet<String>)
    private val watches = IdentityHashMap<AnimatedImageDrawable, Watch>()

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val d = target as? AnimatedImageDrawable ?: return false
        if (type != "animationstart" && type != "animationend") return false
        if (on) {
            val watch = watches.getOrPut(d) {
                // The callback receives the Drawable itself, not an id: the wrapper may have been
                // collected and is rebuilt when dispatching
                val callback = object : Animatable2.AnimationCallback() {
                    override fun onAnimationStart(drawable: Drawable) = emit(drawable, "animationstart")
                    override fun onAnimationEnd(drawable: Drawable) = emit(drawable, "animationend")
                }
                d.registerAnimationCallback(callback)
                Watch(callback, HashSet())
            }
            watch.types.add(type)
        } else {
            val watch = watches[d] ?: return true
            watch.types.remove(type)
            if (watch.types.isEmpty()) {
                d.unregisterAnimationCallback(watch.callback)
                watches.remove(d)
            }
        }
        return true
    }

    private fun emit(drawable: Drawable, type: String) {
        val d = drawable as? AnimatedImageDrawable ?: return
        if (watches[d]?.types?.contains(type) == true) host.emitter.plain(d, type)
    }

    companion object {
        // Location of the project's assets/ in the package (same as the text group's
        // Typeface.createFromAsset; the CLI copies them here, see js.assetsTo in
        // packages/android/nacre-android.json)
        const val PROJECT_ASSETS = "app"

        // ARGB_8888 -> argb8888, RGBA_F16 -> rgbaF16, SRC_ATOP -> srcAtop: first segment lowercase,
        // every following segment capitalized
        fun camel(name: String): String = name.split('_').mapIndexed { i, part ->
            if (i == 0) part.lowercase() else part.lowercase().replaceFirstChar { it.uppercase() }
        }.joinToString("")
    }
}
