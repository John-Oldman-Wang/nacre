// Hardware-backed (default TEE when available; StrongBox and user authentication are not
// required) non-exportable AES-GCM key management and encryption/decryption via AndroidKeyStore.
// The JS side is in builtin/parts/65-keystore.js.
//
// All AndroidKeyStore and Cipher operations run serially on a single background executor so
// KeyStore access stays thread-safe and never blocks the main Looper. Binary inputs (plaintext,
// ciphertext, IV, AAD) arrive as Blobs among objects; binary outputs settle via settle.bytes(),
// while structured metadata and caught Java exceptions settle via settle.json().
package nacre.runtime

import android.app.Application
import android.os.Build
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyInfo
import android.security.keystore.KeyProperties
import org.json.JSONArray
import org.json.JSONObject
import java.security.KeyStore as JavaKeyStore
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec

internal class KeyStoreDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Application::class.java to "Application",
        JavaKeyStore::class.java to "KeyStore",
    )

    private val securityLevels = EnumTable(
        "software" to KeyProperties.SECURITY_LEVEL_SOFTWARE,
        "trustedEnvironment" to KeyProperties.SECURITY_LEVEL_TRUSTED_ENVIRONMENT,
        "strongBox" to KeyProperties.SECURITY_LEVEL_STRONGBOX,
        "unknownSecure" to KeyProperties.SECURITY_LEVEL_UNKNOWN_SECURE,
        "unknown" to KeyProperties.SECURITY_LEVEL_UNKNOWN,
    )

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "keyStoreSecurityLevel" to securityLevels,
    )

    private val worker: ExecutorService = Executors.newSingleThreadExecutor { r ->
        Thread(r, "nacre.keystore").apply { isDaemon = true }
    }

    private var store: JavaKeyStore? = null

    private fun keyStore(): JavaKeyStore {
        var existing = store
        if (existing == null) {
            existing = JavaKeyStore.getInstance(PROVIDER).apply { load(null) }
            store = existing
        }
        return existing
    }

    override fun close() {
        worker.shutdownNow()
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Application && name == "keyStore") return keyStore()
        return NOT_MINE
    }

    override fun callAsync(
        target: Any,
        name: String,
        args: List<*>,
        objects: List<Any?>,
        callId: Int,
    ): Boolean {
        if (target !is JavaKeyStore) return false
        when (name) {
            "generateKey" -> {
                val alias = requireAlias(args, 0, name)
                val keySize = (args.getOrNull(1) as? Number)?.toInt()
                    ?: throw NacreTypeError("$name: expected integer keySize")
                val overwrite = args.getOrNull(2) as? Boolean
                    ?: throw NacreTypeError("$name: expected boolean overwrite")
                runAsync(callId, name) {
                    val ks = keyStore()
                    if (!overwrite && ks.containsAlias(alias)) {
                        host.settle.reject(callId, "InvalidModificationError",
                                           "$name: key alias '$alias' already exists")
                        return@runAsync
                    }
                    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, PROVIDER)
                    val spec = KeyGenParameterSpec.Builder(
                        alias,
                        KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
                    )
                        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                        .setKeySize(keySize)
                        .setRandomizedEncryptionRequired(true)
                        .build()
                    generator.init(spec)
                    generator.generateKey()
                    host.settle.json(callId, "null")
                }
            }
            "hasKey" -> {
                val alias = requireAlias(args, 0, name)
                runAsync(callId, name) {
                    val ks = keyStore()
                    val exists = ks.containsAlias(alias) &&
                        ks.entryInstanceOf(alias, JavaKeyStore.SecretKeyEntry::class.java)
                    host.settle.json(callId, if (exists) "true" else "false")
                }
            }
            "deleteKey" -> {
                val alias = requireAlias(args, 0, name)
                runAsync(callId, name) {
                    val ks = keyStore()
                    if (ks.containsAlias(alias)) ks.deleteEntry(alias)
                    host.settle.json(callId, "null")
                }
            }
            "aliases" -> {
                runAsync(callId, name) {
                    val ks = keyStore()
                    val arr = JSONArray()
                    val e = ks.aliases()
                    while (e.hasMoreElements()) arr.put(e.nextElement())
                    host.settle.json(callId, arr.toString())
                }
            }
            "getKeyInfo" -> {
                val alias = requireAlias(args, 0, name)
                runAsync(callId, name) {
                    val ks = keyStore()
                    val key = ks.getKey(alias, null) as? SecretKey
                    if (key == null) {
                        host.settle.json(callId, "null")
                        return@runAsync
                    }
                    val factory = SecretKeyFactory.getInstance(key.algorithm, PROVIDER)
                    val info = factory.getKeySpec(key, KeyInfo::class.java) as KeyInfo
                    @Suppress("DEPRECATION")
                    val insideHardware = info.isInsideSecureHardware
                    val level: Any = if (Build.VERSION.SDK_INT >= 31) {
                        securityLevels.name(info.securityLevel) ?: "unknown"
                    } else {
                        JSONObject.NULL
                    }
                    val obj = JSONObject()
                        .put("keySize", info.keySize)
                        .put("isInsideSecureHardware", insideHardware)
                        .put("securityLevel", level)
                    host.settle.json(callId, obj.toString())
                }
            }
            "encrypt" -> {
                val alias = requireAlias(args, 0, name)
                val dataBlob = objects.getOrNull(1) as? NacreBlob
                    ?: throw NacreTypeError("$name: expected a Blob for data")
                val aadBlob = objects.getOrNull(2)?.let {
                    it as? NacreBlob ?: throw NacreTypeError("$name: expected a Blob for aad")
                }
                val plain = dataBlob.data
                val aad = aadBlob?.data
                runAsync(callId, name) {
                    val ks = keyStore()
                    val key = ks.getKey(alias, null) as? SecretKey
                    if (key == null) {
                        host.settle.reject(callId, "NotFoundError",
                                           "$name: key alias '$alias' was not found")
                        return@runAsync
                    }
                    val cipher = Cipher.getInstance(TRANSFORMATION)
                    cipher.init(Cipher.ENCRYPT_MODE, key)
                    if (aad != null) cipher.updateAAD(aad)
                    val iv = cipher.iv
                    if (iv == null || iv.size != GCM_IV_BYTES) {
                        host.settle.reject(callId, "OperationError",
                                           "$name: unexpected GCM IV length ${iv?.size ?: 0}")
                        return@runAsync
                    }
                    val encrypted = cipher.doFinal(plain)
                    val combined = ByteArray(GCM_IV_BYTES + encrypted.size)
                    System.arraycopy(iv, 0, combined, 0, GCM_IV_BYTES)
                    System.arraycopy(encrypted, 0, combined, GCM_IV_BYTES, encrypted.size)
                    host.settle.bytes(callId, combined)
                }
            }
            "decrypt" -> {
                val alias = requireAlias(args, 0, name)
                val cipherBlob = objects.getOrNull(1) as? NacreBlob
                    ?: throw NacreTypeError("$name: expected a Blob for ciphertext")
                val ivBlob = objects.getOrNull(2) as? NacreBlob
                    ?: throw NacreTypeError("$name: expected a Blob for iv")
                val aadBlob = objects.getOrNull(3)?.let {
                    it as? NacreBlob ?: throw NacreTypeError("$name: expected a Blob for aad")
                }
                val cipherBytes = cipherBlob.data
                val ivBytes = ivBlob.data
                val aad = aadBlob?.data
                runAsync(callId, name) {
                    if (ivBytes.size != GCM_IV_BYTES) {
                        host.settle.reject(callId, "RangeError",
                                           "$name: iv must be $GCM_IV_BYTES bytes, got ${ivBytes.size}")
                        return@runAsync
                    }
                    val ks = keyStore()
                    val key = ks.getKey(alias, null) as? SecretKey
                    if (key == null) {
                        host.settle.reject(callId, "NotFoundError",
                                           "$name: key alias '$alias' was not found")
                        return@runAsync
                    }
                    if (cipherBytes.size < GCM_TAG_BYTES) {
                        host.settle.reject(callId, "OperationError",
                                           "$name: ciphertext is shorter than the 128-bit GCM tag")
                        return@runAsync
                    }
                    val cipher = Cipher.getInstance(TRANSFORMATION)
                    cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(GCM_TAG_BITS, ivBytes))
                    if (aad != null) cipher.updateAAD(aad)
                    val plain = cipher.doFinal(cipherBytes)
                    host.settle.bytes(callId, plain)
                }
            }
            else -> return false
        }
        return true
    }

    private fun requireAlias(args: List<*>, index: Int, where: String): String {
        val alias = args.getOrNull(index) as? String
        if (alias.isNullOrEmpty()) throw NacreTypeError("$where: alias must be a non-empty string")
        return alias
    }

    private fun runAsync(callId: Int, where: String, block: () -> Unit) {
        worker.execute {
            try {
                block()
            } catch (oom: OutOfMemoryError) {
                host.settle.reject(callId, "RangeError", oom.message ?: "Out of memory")
            } catch (t: Throwable) {
                host.settle.json(callId, errorPayload(where, t))
            }
        }
    }

    private fun errorPayload(where: String, t: Throwable): String {
        val detail = t.message ?: t.toString()
        val payload = JSONObject().put(
            "@error",
            JSONObject()
                .put("name", "OperationError")
                .put("message", "$where: $detail")
                .put("exception", t::class.java.simpleName)
                .put("detail", detail),
        )
        return payload.toString()
    }

    private companion object {
        const val PROVIDER = "AndroidKeyStore"
        const val TRANSFORMATION = "AES/GCM/NoPadding"
        const val GCM_IV_BYTES = 12
        const val GCM_TAG_BYTES = 16
        const val GCM_TAG_BITS = 128
    }
}
