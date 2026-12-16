package nacre.barcode

import android.graphics.Matrix
import android.graphics.Point
import android.graphics.Rect
import android.graphics.RectF
import android.util.Base64
import androidx.camera.core.CameraSelector
import androidx.camera.view.PreviewView
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.common.Barcode
import nacre.runtime.NacreEnumTable
import nacre.runtime.NacreExtensionTypeError
import org.json.JSONArray
import org.json.JSONObject

internal object BarcodeTypes {
    val scaleTypes = NacreEnumTable(
        "fillStart" to PreviewView.ScaleType.FILL_START,
        "fillCenter" to PreviewView.ScaleType.FILL_CENTER,
        "fillEnd" to PreviewView.ScaleType.FILL_END,
        "fitStart" to PreviewView.ScaleType.FIT_START,
        "fitCenter" to PreviewView.ScaleType.FIT_CENTER,
        "fitEnd" to PreviewView.ScaleType.FIT_END,
    )

    val lensFacings = NacreEnumTable(
        "back" to CameraSelector.LENS_FACING_BACK,
        "front" to CameraSelector.LENS_FACING_FRONT,
    )

    private val formatPairs = listOf(
        "code128" to Barcode.FORMAT_CODE_128,
        "code39" to Barcode.FORMAT_CODE_39,
        "code93" to Barcode.FORMAT_CODE_93,
        "codabar" to Barcode.FORMAT_CODABAR,
        "ean13" to Barcode.FORMAT_EAN_13,
        "ean8" to Barcode.FORMAT_EAN_8,
        "itf" to Barcode.FORMAT_ITF,
        "upca" to Barcode.FORMAT_UPC_A,
        "upce" to Barcode.FORMAT_UPC_E,
        "qrCode" to Barcode.FORMAT_QR_CODE,
        "pdf417" to Barcode.FORMAT_PDF417,
        "aztec" to Barcode.FORMAT_AZTEC,
        "dataMatrix" to Barcode.FORMAT_DATA_MATRIX,
    )

    private val nameToFormat = formatPairs.toMap()
    private val formatToName = formatPairs.associate { it.second to it.first }
    val validFormatNames: String = formatPairs.joinToString(" / ") { it.first }

    private val valueTypeToName = mapOf(
        Barcode.TYPE_UNKNOWN to "unknown",
        Barcode.TYPE_CONTACT_INFO to "contactInfo",
        Barcode.TYPE_EMAIL to "email",
        Barcode.TYPE_ISBN to "isbn",
        Barcode.TYPE_PHONE to "phone",
        Barcode.TYPE_PRODUCT to "product",
        Barcode.TYPE_SMS to "sms",
        Barcode.TYPE_TEXT to "text",
        Barcode.TYPE_URL to "url",
        Barcode.TYPE_WIFI to "wifi",
        Barcode.TYPE_GEO to "geo",
        Barcode.TYPE_CALENDAR_EVENT to "calendarEvent",
        Barcode.TYPE_DRIVER_LICENSE to "driverLicense",
    )

    fun parseFormats(value: Any?, where: String): IntArray? {
        if (value == null) return null
        val list = value as? List<*>
            ?: throw NacreExtensionTypeError("$where: formats must be an array of BarcodeFormat strings or null")
        if (list.isEmpty()) {
            throw NacreExtensionTypeError("$where: formats must not be empty; pass null to detect all formats")
        }
        val out = LinkedHashSet<Int>()
        for (item in list) {
            val s = item as? String
            val code = if (s != null) nameToFormat[s] else null
            if (code == null) {
                throw NacreExtensionTypeError("$where: unknown BarcodeFormat ${if (item is String) "\"$item\"" else item}; expected one of: $validFormatNames")
            }
            out.add(code)
        }
        return out.toIntArray()
    }

    fun formatNamesJson(codes: IntArray?): String {
        if (codes == null) return "null"
        val arr = JSONArray()
        for (c in codes) arr.put(formatToName[c] ?: "unknown")
        return arr.toString()
    }

    fun buildScannerOptions(codes: IntArray?): BarcodeScannerOptions {
        val builder = BarcodeScannerOptions.Builder()
        if (codes == null || codes.isEmpty()) {
            builder.setBarcodeFormats(Barcode.FORMAT_ALL_FORMATS)
        } else if (codes.size == 1) {
            builder.setBarcodeFormats(codes[0])
        } else {
            builder.setBarcodeFormats(codes[0], *codes.copyOfRange(1, codes.size))
        }
        return builder.build()
    }

    fun formatName(code: Int): String = formatToName[code] ?: "unknown"

    fun valueTypeName(valueType: Int): String = valueTypeToName[valueType] ?: "unknown"

    fun serializeBarcodes(barcodes: List<Barcode>, matrix: Matrix?, divisor: Float): JSONArray {
        val arr = JSONArray()
        for (b in barcodes) {
            arr.put(serializeOne(b, matrix, divisor))
        }
        return arr
    }

    internal fun serializeOne(
        barcode: Barcode,
        matrix: Matrix?,
        divisor: Float,
    ): JSONObject {
        val scale = if (divisor > 0f) divisor else 1f
        val obj = JSONObject()
        obj.put("format", formatName(barcode.format))
        obj.put("valueType", valueTypeName(barcode.valueType))
        obj.put("rawValue", barcode.rawValue ?: JSONObject.NULL)
        obj.put("displayValue", barcode.displayValue ?: JSONObject.NULL)
        val rawBytes = barcode.rawBytes
        obj.put(
            "rawBytesBase64",
            if (rawBytes != null) Base64.encodeToString(rawBytes, Base64.NO_WRAP) else JSONObject.NULL,
        )
        obj.put("boundingBox", serializeBoundingBox(barcode.boundingBox, matrix, scale))
        obj.put("cornerPoints", serializeCornerPoints(barcode.cornerPoints, matrix, scale))
        return obj
    }

    internal fun serializeBoundingBox(rect: Rect?, matrix: Matrix?, divisor: Float): Any {
        if (rect == null) return JSONObject.NULL
        val rf = RectF(rect)
        matrix?.mapRect(rf)
        return JSONObject()
            .put("left", (rf.left / divisor).toDouble())
            .put("top", (rf.top / divisor).toDouble())
            .put("right", (rf.right / divisor).toDouble())
            .put("bottom", (rf.bottom / divisor).toDouble())
    }

    internal fun serializeCornerPoints(points: Array<Point>?, matrix: Matrix?, divisor: Float): Any {
        if (points == null) return JSONObject.NULL
        val coords = FloatArray(points.size * 2)
        for (i in points.indices) {
            coords[i * 2] = points[i].x.toFloat()
            coords[i * 2 + 1] = points[i].y.toFloat()
        }
        matrix?.mapPoints(coords)
        val arr = JSONArray()
        for (i in points.indices) {
            arr.put(
                JSONObject()
                    .put("x", (coords[i * 2] / divisor).toDouble())
                    .put("y", (coords[i * 2 + 1] / divisor).toDouble()),
            )
        }
        return arr
    }
}
