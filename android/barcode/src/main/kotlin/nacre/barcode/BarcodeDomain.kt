package nacre.barcode

import android.content.Context
import android.graphics.Bitmap
import android.os.Build
import androidx.camera.view.PreviewView
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.common.InputImage
import nacre.runtime.NacreEnumTable
import nacre.runtime.NacreExtensionDomain
import nacre.runtime.NacreExtensionHost
import nacre.runtime.NacreExtensionRegistry
import nacre.runtime.NacreExtensionProvider
import nacre.runtime.NacreExtensionTypeError
import org.json.JSONObject
import java.util.WeakHashMap
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/** Entry point discovered by NacreRuntime via `<meta-data android:value="nacre.extension.provider" />`. */
object BarcodeExtensionProvider : NacreExtensionProvider {
    override fun register(registry: NacreExtensionRegistry) {
        registry.addDomain { host -> BarcodeDomain(host) }
        registry.addBuiltinPart("nacre/extensions/barcode/barcode.js")
    }
}

private class BarcodeScannerHandle

internal class BarcodeDomain(host: NacreExtensionHost) : NacreExtensionDomain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        PreviewView::class.java to "BarcodePreviewView",
        BarcodeScannerHandle::class.java to "BarcodeScanner",
    )

    override val enums: Map<String, NacreEnumTable<*>> = mapOf(
        "barcodePreviewScaleType" to BarcodeTypes.scaleTypes,
        "barcodeLensFacing" to BarcodeTypes.lensFacings,
    )

    private val scannerHandle = BarcodeScannerHandle()
    private val sessions = WeakHashMap<PreviewView, BarcodePreviewSession>()
    private val scanExecutor: ExecutorService = Executors.newSingleThreadExecutor { r ->
        Thread(r, "nacre.barcode.bitmap").apply { isDaemon = true }
    }

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? {
        if (className != "BarcodePreviewView") return null
        val context = objects.getOrNull(0) as? Context
            ?: throw NacreExtensionTypeError("new BarcodePreviewView: argument 1 must be a Context")
        val view = PreviewView(context)
        sessions[view] = BarcodePreviewSession(host, view)
        return view
    }

    override fun classObject(className: String, name: String): Any? {
        if (className == "BarcodeScanner" && name == "nacre:scanner") return scannerHandle
        return NOT_MINE
    }

    override fun read(target: Any, name: String): String? {
        val session = (target as? PreviewView)?.let(sessions::get) ?: return null
        return when (name) {
            "scaleType" -> JSONObject.quote(BarcodeTypes.scaleTypes.name(target.scaleType) ?: "fillCenter")
            "lensFacing" -> JSONObject.quote(BarcodeTypes.lensFacings.name(session.getLensFacing()) ?: "back")
            "formats" -> BarcodeTypes.formatNamesJson(session.getFormatCodes())
            "scanning" -> session.isScanning().toString()
            "torch" -> session.isTorch().toString()
            "zoomRatio" -> session.getZoomRatio().toDouble().toString()
            "running" -> session.isRunning().toString()
            "hasTorch" -> session.hasTorch().toString()
            "minZoomRatio" -> session.minZoomRatio().toDouble().toString()
            "maxZoomRatio" -> session.maxZoomRatio().toDouble().toString()
            else -> null
        }
    }

    override fun write(target: Any, name: String, value: Any?): Boolean {
        val session = (target as? PreviewView)?.let(sessions::get) ?: return false
        when (name) {
            "scaleType" -> session.setScaleType(BarcodeTypes.scaleTypes.forProperty("scaleType", value))
            "lensFacing" -> session.setLensFacing(BarcodeTypes.lensFacings.forProperty("lensFacing", value))
            "formats" -> session.setFormatCodes(BarcodeTypes.parseFormats(value, "formats"))
            "scanning" -> session.setScanning(value as? Boolean ?: throw NacreExtensionTypeError("scanning must be a boolean"))
            "torch" -> session.setTorch(value as? Boolean ?: throw NacreExtensionTypeError("torch must be a boolean"))
            "zoomRatio" -> {
                val n = (value as? Number)?.toDouble()
                    ?: throw NacreExtensionTypeError("zoomRatio must be a finite positive number")
                if (!n.isFinite() || n <= 0.0) {
                    throw NacreExtensionTypeError("zoomRatio must be a finite positive number")
                }
                session.setZoomRatio(n.toFloat())
            }
            else -> return false
        }
        return true
    }

    override fun callAsync(
        target: Any,
        name: String,
        args: List<*>,
        objects: List<Any?>,
        callId: Int,
    ): Boolean {
        if (target === scannerHandle && name == "scanBitmap") {
            scanBitmap(objects.getOrNull(0), args.getOrNull(1), args.getOrNull(2), callId)
            return true
        }
        val session = (target as? PreviewView)?.let(sessions::get) ?: return false
        return try {
            when (name) {
                "start" -> { session.start(callId); true }
                "stop" -> { session.stop(callId); true }
                "focusAt" -> {
                    val x = (args.getOrNull(0) as? Number)?.toDouble()
                        ?: throw NacreExtensionTypeError("focusAt: x must be a number")
                    val y = (args.getOrNull(1) as? Number)?.toDouble()
                        ?: throw NacreExtensionTypeError("focusAt: y must be a number")
                    session.focusAt(x, y, callId)
                    true
                }
                else -> false
            }
        } catch (e: NacreExtensionTypeError) {
            host.settle.reject(callId, "TypeError", e.message ?: "TypeError")
            true
        }
    }

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val session = (target as? PreviewView)?.let(sessions::get) ?: return false
        return when (type) {
            "detect" -> {
                session.setDetectSubscribed(on)
                true
            }
            "start", "stop", "error" -> true
            else -> false
        }
    }

    private fun scanBitmap(bitmapObj: Any?, formatsArg: Any?, rotationArg: Any?, callId: Int) {
        val bitmap = bitmapObj as? Bitmap
        if (bitmap == null) {
            host.settle.reject(callId, "TypeError", "BarcodeScanner.scanBitmap: argument 1 must be a Bitmap")
            return
        }
        val codes = try {
            BarcodeTypes.parseFormats(formatsArg, "BarcodeScanner.scanBitmap")
        } catch (e: NacreExtensionTypeError) {
            host.settle.reject(callId, "TypeError", e.message ?: "TypeError")
            return
        }
        val rotation = when (val n = (rotationArg as? Number)?.toDouble()) {
            null -> if (rotationArg == null) 0 else {
                host.settle.reject(callId, "TypeError", "BarcodeScanner.scanBitmap: rotationDegrees must be 0, 90, 180, or 270")
                return
            }
            0.0, 90.0, 180.0, 270.0 -> n.toInt()
            else -> {
                host.settle.reject(callId, "TypeError", "BarcodeScanner.scanBitmap: rotationDegrees must be 0, 90, 180, or 270")
                return
            }
        }
        if (bitmap.isRecycled) {
            host.settle.reject(callId, "InvalidStateError", "BarcodeScanner.scanBitmap: Bitmap is recycled")
            return
        }
        if (Build.VERSION.SDK_INT >= 26 && bitmap.config == Bitmap.Config.HARDWARE) {
            host.settle.reject(callId, "InvalidStateError", "BarcodeScanner.scanBitmap: HARDWARE Bitmap cannot be read on CPU")
            return
        }
        scanExecutor.execute {
            if (bitmap.isRecycled) {
                host.settle.reject(callId, "InvalidStateError", "BarcodeScanner.scanBitmap: Bitmap was recycled before scanning")
                return@execute
            }
            var client: com.google.mlkit.vision.barcode.BarcodeScanner? = null
            try {
                client = BarcodeScanning.getClient(BarcodeTypes.buildScannerOptions(codes))
                val image = InputImage.fromBitmap(bitmap, rotation)
                val found = Tasks.await(client.process(image))
                val json = BarcodeTypes.serializeBarcodes(found, null, 1f).toString()
                host.settle.json(callId, json)
            } catch (t: Throwable) {
                val cause = t.cause ?: t
                val msg = cause.message ?: "barcode scanning failed"
                host.settle.reject(callId, "OperationError", msg)
            } finally {
                try {
                    client?.close()
                } catch (_: Throwable) {
                }
            }
        }
    }

    override fun close() {
        for (session in sessions.values) {
            session.dispose()
        }
        sessions.clear()
        scanExecutor.shutdownNow()
    }
}
