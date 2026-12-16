package nacre.barcode

import com.google.mlkit.vision.barcode.common.Barcode
import nacre.runtime.NacreExtensionTypeError
import nacre.runtime.NacreExtensionWarning
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Test

class BarcodeUnitTest {
    @Test
    fun enumTablesMatchContract() {
        assertEquals(
            listOf("fillStart", "fillCenter", "fillEnd", "fitStart", "fitCenter", "fitEnd"),
            BarcodeTypes.scaleTypes.names,
        )
        assertEquals(listOf("back", "front"), BarcodeTypes.lensFacings.names)
        assertThrows(NacreExtensionWarning::class.java) {
            BarcodeTypes.scaleTypes.forProperty("scaleType", "centerCrop")
        }
        assertThrows(NacreExtensionTypeError::class.java) {
            BarcodeTypes.lensFacings.forArgument("lensFacing", "external")
        }
    }

    @Test
    fun parseFormatsValidatesAndDeduplicates() {
        assertNull(BarcodeTypes.parseFormats(null, "test"))
        assertArrayEquals(
            intArrayOf(Barcode.FORMAT_QR_CODE, Barcode.FORMAT_EAN_13),
            BarcodeTypes.parseFormats(listOf("qrCode", "ean13", "qrCode"), "test"),
        )
        assertThrows(NacreExtensionTypeError::class.java) {
            BarcodeTypes.parseFormats(emptyList<String>(), "test")
        }
        assertThrows(NacreExtensionTypeError::class.java) {
            BarcodeTypes.parseFormats(listOf("qrCode", "unknown"), "test")
        }
        assertThrows(NacreExtensionTypeError::class.java) {
            BarcodeTypes.parseFormats("qrCode", "test")
        }
    }

    @Test
    fun formatAndValueTypeMappingsCoverAllEntries() {
        assertEquals("qrCode", BarcodeTypes.formatName(Barcode.FORMAT_QR_CODE))
        assertEquals("dataMatrix", BarcodeTypes.formatName(Barcode.FORMAT_DATA_MATRIX))
        assertEquals("unknown", BarcodeTypes.formatName(-1))

        assertEquals("url", BarcodeTypes.valueTypeName(Barcode.TYPE_URL))
        assertEquals("driverLicense", BarcodeTypes.valueTypeName(Barcode.TYPE_DRIVER_LICENSE))
        assertEquals("unknown", BarcodeTypes.valueTypeName(Barcode.TYPE_UNKNOWN))
    }
}
