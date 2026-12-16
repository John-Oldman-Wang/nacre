package nacre.barcode

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.content.pm.PackageManager
import android.graphics.Matrix
import android.os.Handler
import android.os.Looper
import android.view.View
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.FocusMeteringAction
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.camera.view.transform.CoordinateTransform
import androidx.camera.view.transform.ImageProxyTransformFactory
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.LifecycleOwner
import com.google.mlkit.vision.barcode.BarcodeScanner
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.common.InputImage
import nacre.runtime.NacreExtensionHost
import nacre.runtime.NacreExtensionTypeError
import org.json.JSONObject
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicLong

internal class BarcodePreviewSession(
    private val host: NacreExtensionHost,
    val previewView: PreviewView,
) {
    private val main = Handler(Looper.getMainLooper())
    private val mainExecutor = ContextCompat.getMainExecutor(host.app)
    private val analysisExecutor: ExecutorService = Executors.newSingleThreadExecutor { r ->
        Thread(r, "nacre.barcode.analysis").apply { isDaemon = true }
    }

    private var lensFacing: Int = CameraSelector.LENS_FACING_BACK
    private var formatCodes: IntArray? = null
    @Volatile
    private var scanningEnabled: Boolean = true
    private var torchEnabled: Boolean = false
    private var targetZoomRatio: Float = 1f
    @Volatile
    private var detectSubscribed: Boolean = false

    private var cameraProvider: ProcessCameraProvider? = null
    private var previewUseCase: Preview? = null
    private var analysisUseCase: ImageAnalysis? = null
    private var camera: Camera? = null
    private var scanner: BarcodeScanner? = null

    @Volatile
    private var running: Boolean = false
    private var disposed: Boolean = false
    private val generation = AtomicLong(0L)

    private var observedLifecycle: Lifecycle? = null
    private val lifecycleObserver = LifecycleEventObserver { _, event ->
        if (event == Lifecycle.Event.ON_DESTROY) {
            stopInternal(emitStop = true)
        }
    }

    private val attachListener = object : View.OnAttachStateChangeListener {
        override fun onViewAttachedToWindow(v: View) {}
        override fun onViewDetachedFromWindow(v: View) {
            stopInternal(emitStop = true)
        }
    }

    init {
        previewView.scaleType = PreviewView.ScaleType.FILL_CENTER
        previewView.addOnAttachStateChangeListener(attachListener)
    }

    fun setScaleType(value: PreviewView.ScaleType) {
        previewView.scaleType = value
    }

    fun getLensFacing(): Int = lensFacing

    fun setLensFacing(facing: Int) {
        if (lensFacing == facing) return
        lensFacing = facing
        if (running) {
            rebindRunningCamera()
        }
    }

    fun getFormatCodes(): IntArray? = formatCodes?.copyOf()

    fun setFormatCodes(codes: IntArray?) {
        formatCodes = codes?.copyOf()
        if (running) {
            synchronized(this) {
                scanner?.close()
                scanner = BarcodeScanning.getClient(BarcodeTypes.buildScannerOptions(formatCodes))
            }
        }
    }

    fun isScanning(): Boolean = scanningEnabled

    fun setScanning(enabled: Boolean) {
        scanningEnabled = enabled
    }

    fun isTorch(): Boolean = torchEnabled

    fun setTorch(enabled: Boolean) {
        torchEnabled = enabled
        if (running) {
            camera?.cameraControl?.enableTorch(enabled)
        }
    }

    fun getZoomRatio(): Float = targetZoomRatio

    fun setZoomRatio(ratio: Float) {
        targetZoomRatio = ratio
        applyZoomToActiveCamera()
    }

    fun isRunning(): Boolean = running

    fun hasTorch(): Boolean = running && (camera?.cameraInfo?.hasFlashUnit() == true)

    fun minZoomRatio(): Float =
        if (running) camera?.cameraInfo?.zoomState?.value?.minZoomRatio ?: 1f else 1f

    fun maxZoomRatio(): Float =
        if (running) camera?.cameraInfo?.zoomState?.value?.maxZoomRatio ?: 1f else 1f

    fun setDetectSubscribed(on: Boolean) {
        detectSubscribed = on
    }

    fun start(callId: Int) {
        if (disposed || !previewView.isAttachedToWindow) {
            host.settle.reject(callId, "InvalidStateError", "BarcodePreviewView is not attached to an activity window")
            return
        }
        val owner = findLifecycleOwner(previewView.context)
        if (owner == null || owner.lifecycle.currentState == Lifecycle.State.DESTROYED) {
            host.settle.reject(callId, "InvalidStateError", "BarcodePreviewView has no active LifecycleOwner")
            return
        }
        if (ContextCompat.checkSelfPermission(host.app, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            emitError("NotAllowedError", "android.permission.CAMERA permission is not granted")
            host.settle.reject(callId, "NotAllowedError", "android.permission.CAMERA permission is not granted")
            return
        }
        if (running) {
            host.settle.json(callId, "null")
            return
        }

        val myGen = generation.incrementAndGet()
        val future = try {
            ProcessCameraProvider.getInstance(host.app)
        } catch (t: Throwable) {
            val msg = t.message ?: "failed to obtain ProcessCameraProvider"
            emitError("OperationError", msg)
            host.settle.reject(callId, "OperationError", msg)
            return
        }

        future.addListener({
            if (disposed || generation.get() != myGen) {
                host.settle.reject(callId, "AbortError", "Camera start was cancelled")
                return@addListener
            }
            if (!previewView.isAttachedToWindow || owner.lifecycle.currentState == Lifecycle.State.DESTROYED) {
                host.settle.reject(callId, "InvalidStateError", "BarcodePreviewView detached before camera started")
                return@addListener
            }
            val provider = try {
                future.get()
            } catch (t: Throwable) {
                val cause = t.cause ?: t
                val msg = cause.message ?: "failed to initialize camera provider"
                emitError("OperationError", msg)
                host.settle.reject(callId, "OperationError", msg)
                return@addListener
            }
            try {
                bindProvider(provider, owner, myGen)
                host.settle.json(callId, "null")
            } catch (e: NotFoundFailure) {
                emitError("NotFoundError", e.message ?: "requested camera is not available")
                host.settle.reject(callId, "NotFoundError", e.message ?: "requested camera is not available")
            } catch (t: Throwable) {
                val msg = t.message ?: "failed to bind camera preview"
                emitError("OperationError", msg)
                host.settle.reject(callId, "OperationError", msg)
            }
        }, mainExecutor)
    }

    fun stop(callId: Int) {
        stopInternal(emitStop = true)
        host.settle.json(callId, "null")
    }

    fun focusAt(xDp: Double, yDp: Double, callId: Int) {
        if (!xDp.isFinite() || !yDp.isFinite()) {
            throw NacreExtensionTypeError("focusAt: coordinates must be finite numbers")
        }
        val activeCamera = camera
        if (!running || activeCamera == null || !previewView.isAttachedToWindow) {
            host.settle.reject(callId, "InvalidStateError", "BarcodePreviewView is not running")
            return
        }
        val density = previewView.resources.displayMetrics.density
        val point = previewView.meteringPointFactory.createPoint(
            (xDp * density).toFloat(),
            (yDp * density).toFloat(),
        )
        val action = FocusMeteringAction.Builder(point).build()
        val future = activeCamera.cameraControl.startFocusAndMetering(action)
        future.addListener({
            try {
                future.get()
                host.settle.json(callId, "null")
            } catch (t: Throwable) {
                val cause = t.cause ?: t
                host.settle.reject(callId, "OperationError", cause.message ?: "focusAndMetering failed")
            }
        }, mainExecutor)
    }

    private fun rebindRunningCamera() {
        val provider = cameraProvider ?: return
        val owner = findLifecycleOwner(previewView.context)
        if (owner == null || owner.lifecycle.currentState == Lifecycle.State.DESTROYED || !previewView.isAttachedToWindow) {
            stopInternal(emitStop = true)
            return
        }
        val myGen = generation.get()
        try {
            bindProvider(provider, owner, myGen, fromRebind = true)
        } catch (e: NotFoundFailure) {
            stopInternal(emitStop = true)
            emitError("NotFoundError", e.message ?: "requested camera is not available")
        } catch (t: Throwable) {
            stopInternal(emitStop = true)
            emitError("OperationError", t.message ?: "failed to switch camera lens")
        }
    }

    private class NotFoundFailure(message: String) : RuntimeException(message)

    private fun bindProvider(
        provider: ProcessCameraProvider,
        owner: LifecycleOwner,
        expectedGen: Long,
        fromRebind: Boolean = false,
    ) {
        val selector = CameraSelector.Builder().requireLensFacing(lensFacing).build()
        if (!provider.hasCamera(selector)) {
            throw NotFoundFailure("no camera available for lensFacing=${BarcodeTypes.lensFacings.name(lensFacing)}")
        }

        // Unbind any previous use cases created by this view before rebinding.
        unbindUseCases(provider)

        val preview = Preview.Builder().build().also {
            it.surfaceProvider = previewView.surfaceProvider
        }
        val analysis = ImageAnalysis.Builder()
            .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
            .build()

        synchronized(this) {
            scanner?.close()
            scanner = BarcodeScanning.getClient(BarcodeTypes.buildScannerOptions(formatCodes))
        }

        analysis.setAnalyzer(analysisExecutor) { imageProxy ->
            analyzeFrame(imageProxy, expectedGen)
        }

        val boundCamera = provider.bindToLifecycle(owner, selector, preview, analysis)

        cameraProvider = provider
        previewUseCase = preview
        analysisUseCase = analysis
        camera = boundCamera
        if (observedLifecycle !== owner.lifecycle) {
            observedLifecycle?.removeObserver(lifecycleObserver)
            observedLifecycle = owner.lifecycle
            owner.lifecycle.addObserver(lifecycleObserver)
        }

        val wasRunning = running
        running = true
        if (torchEnabled && boundCamera.cameraInfo.hasFlashUnit()) {
            boundCamera.cameraControl.enableTorch(true)
        }
        applyZoomToActiveCamera()

        if (!wasRunning && !fromRebind) {
            host.emitter.plain(previewView, "start")
        }
    }

    private fun applyZoomToActiveCamera() {
        val activeCamera = camera ?: return
        if (!running) return
        val zoomState = activeCamera.cameraInfo.zoomState.value
        val minZ = zoomState?.minZoomRatio ?: 1f
        val maxZ = zoomState?.maxZoomRatio ?: 1f
        val clamped = targetZoomRatio.coerceIn(minZ, maxZ)
        activeCamera.cameraControl.setZoomRatio(clamped)
    }

    @SuppressLint("UnsafeOptInUsageError")
    private fun analyzeFrame(imageProxy: ImageProxy, expectedGen: Long) {
        val mediaImage = imageProxy.image
        if (disposed || !running || !scanningEnabled || generation.get() != expectedGen || mediaImage == null) {
            imageProxy.close()
            return
        }
        val currentScanner = synchronized(this) { scanner }
        if (currentScanner == null) {
            imageProxy.close()
            return
        }
        val sourceTransform = ImageProxyTransformFactory().apply {
            isUsingRotationDegrees = true
        }.getOutputTransform(imageProxy)
        val inputImage = InputImage.fromMediaImage(mediaImage, imageProxy.imageInfo.rotationDegrees)
        currentScanner.process(inputImage)
            .addOnSuccessListener(mainExecutor) { barcodes ->
                if (disposed || !running || !scanningEnabled || generation.get() != expectedGen) return@addOnSuccessListener
                if (barcodes.isEmpty()) return@addOnSuccessListener
                val targetTransform = previewView.outputTransform
                val matrix = if (targetTransform != null) {
                    val ct = CoordinateTransform(sourceTransform, targetTransform)
                    Matrix().also { m -> ct.transform(m) }
                } else {
                    null
                }
                val density = previewView.resources.displayMetrics.density
                val array = BarcodeTypes.serializeBarcodes(barcodes, matrix, density)
                val payload = JSONObject().put("barcodes", array).toString()
                host.emitter.json(previewView, "detect", payload, "BarcodeDetectEvent")
            }
            .addOnCompleteListener(analysisExecutor) {
                imageProxy.close()
            }
    }

    private fun unbindUseCases(provider: ProcessCameraProvider) {
        val p = previewUseCase
        val a = analysisUseCase
        if (p != null || a != null) {
            val list = listOfNotNull(p, a).toTypedArray()
            provider.unbind(*list)
        }
        previewUseCase = null
        analysisUseCase = null
        camera = null
    }

    fun stopInternal(emitStop: Boolean) {
        generation.incrementAndGet()
        val wasRunning = running
        running = false
        val runnable = Runnable {
            cameraProvider?.let { unbindUseCases(it) }
            synchronized(this) {
                scanner?.close()
                scanner = null
            }
            if (emitStop && wasRunning && !disposed) {
                host.emitter.plain(previewView, "stop")
            }
        }
        if (Looper.myLooper() == Looper.getMainLooper()) {
            runnable.run()
        } else {
            main.post(runnable)
        }
    }

    fun dispose() {
        if (disposed) return
        stopInternal(emitStop = false)
        disposed = true
        previewView.removeOnAttachStateChangeListener(attachListener)
        observedLifecycle?.removeObserver(lifecycleObserver)
        observedLifecycle = null
        analysisExecutor.shutdownNow()
    }

    private fun emitError(name: String, message: String) {
        host.emitter.json(previewView, "error", JSONObject.quote("$name: $message"), "ErrorEvent")
    }

    private tailrec fun findLifecycleOwner(ctx: Context?): LifecycleOwner? = when (ctx) {
        is LifecycleOwner -> ctx
        is ContextWrapper -> findLifecycleOwner(ctx.baseContext)
        else -> null
    }
}
