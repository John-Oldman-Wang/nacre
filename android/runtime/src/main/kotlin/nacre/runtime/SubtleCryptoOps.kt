// The operations crypto.subtle hands down (core/builtin/parts/29-subtle-crypto.js), on the system's
// JCA providers. No crypto library is bundled.
//
// Everything the Web Crypto standard specifies (parameter checks, PKCS#7 padding, which error comes
// when) is done in the built-in script. These functions only run one operation on the bytes they
// are given and keep nothing: the key bytes arrive with every request.
//
// What JCA has directly: digests, HMAC, AES-CBC, AES-CTR, AES-GCM. Built here from those:
//   AES-KW (RFC 3394) from AES-ECB, one block at a time: Android has no AES key wrap that takes
//          arbitrary bytes on every version
//   PBKDF2 from HMAC: the system's PBKDF2 takes the password as characters, not bytes
//   HKDF (RFC 5869) from HMAC: Android has no HKDF
package nacre.runtime

import java.security.MessageDigest
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import javax.crypto.Cipher
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.IvParameterSpec
import javax.crypto.spec.SecretKeySpec

internal class SubtleCryptoOps(private val settle: Settle) {
    // Several operations may run at once (four digests in parallel); each takes a thread
    private val work: ExecutorService = Executors.newCachedThreadPool { r ->
        Thread(r, "nacre.crypto").apply { isDaemon = true }
    }

    fun run(op: String, hash: String, iterations: Int, length: Int, inputs: Array<ByteArray>,
            callId: Int) {
        work.execute {
            val result = try {
                operation(op, hash, iterations, length, inputs)
            } catch (e: OutOfMemoryError) {
                settle.reject(callId, "RangeError", outOfMemoryText(e))
                return@execute
            } catch (e: Exception) {
                // A wrong AES-GCM tag (AEADBadTagException), a provider that refuses the
                // parameters: the operation failed
                null
            }
            if (result == null) settle.reject(callId, "OperationError", "the operation failed")
            else settle.bytes(callId, result)
        }
    }

    fun close() {
        work.shutdownNow()
    }

    private fun operation(op: String, hash: String, iterations: Int, length: Int,
                          inputs: Array<ByteArray>): ByteArray? {
        fun has(n: Int) = inputs.size == n
        return when {
            op == "digest" && has(1) -> MessageDigest.getInstance(hash).digest(inputs[0])
            op == "hmac" && has(2) -> hmac(hash, inputs[0]).doFinal(inputs[1])
            op == "aes-cbc-encrypt" && has(3) ->
                aes("AES/CBC/NoPadding", Cipher.ENCRYPT_MODE, inputs[0], IvParameterSpec(inputs[1]))
                    .doFinal(inputs[2])
            op == "aes-cbc-decrypt" && has(3) ->
                aes("AES/CBC/NoPadding", Cipher.DECRYPT_MODE, inputs[0], IvParameterSpec(inputs[1]))
                    .doFinal(inputs[2])
            op == "aes-ctr" && has(3) ->
                aes("AES/CTR/NoPadding", Cipher.ENCRYPT_MODE, inputs[0], IvParameterSpec(inputs[1]))
                    .doFinal(inputs[2])
            op == "aes-gcm-encrypt" && has(4) -> gcm(Cipher.ENCRYPT_MODE, inputs)
            op == "aes-gcm-decrypt" && has(4) -> gcm(Cipher.DECRYPT_MODE, inputs)
            op == "aes-kw-wrap" && has(2) -> keyWrap(inputs[0], inputs[1])
            op == "aes-kw-unwrap" && has(2) -> keyUnwrap(inputs[0], inputs[1])
            op == "pbkdf2" && has(2) -> pbkdf2(hash, inputs[0], inputs[1], iterations, length)
            op == "hkdf" && has(3) -> hkdf(hash, inputs[0], inputs[1], inputs[2], length)
            else -> null
        }
    }

    private fun aes(transformation: String, mode: Int, key: ByteArray,
                    params: java.security.spec.AlgorithmParameterSpec?): Cipher {
        val cipher = Cipher.getInstance(transformation)
        val spec = SecretKeySpec(key, "AES")
        if (params == null) cipher.init(mode, spec) else cipher.init(mode, spec, params)
        return cipher
    }

    // AES-GCM with a 128-bit tag. The output of encryption, and the input of decryption, is the
    // ciphertext followed by the tag, as in Web Crypto
    private fun gcm(mode: Int, inputs: Array<ByteArray>): ByteArray {
        val cipher = aes("AES/GCM/NoPadding", mode, inputs[0], GCMParameterSpec(128, inputs[1]))
        if (inputs[2].isNotEmpty()) cipher.updateAAD(inputs[2])
        return cipher.doFinal(inputs[3])
    }

    // HMAC with the given key. SecretKeySpec refuses an empty key; HMAC pads the key with zeros to
    // the hash's block size, so one zero byte gives the same result as no key
    private fun hmac(hash: String, key: ByteArray): Mac {
        val name = "Hmac" + hash.replace("-", "")
        val mac = Mac.getInstance(name)
        mac.init(SecretKeySpec(if (key.isEmpty()) ByteArray(1) else key, name))
        return mac
    }

    // PBKDF2 (RFC 8018 section 5.2). The iteration count is an unsigned 32-bit number from JS
    private fun pbkdf2(hash: String, password: ByteArray, salt: ByteArray, iterations: Int,
                       length: Int): ByteArray? {
        val count = iterations.toLong() and 0xffffffffL
        if (count == 0L || length <= 0) return null
        val mac = hmac(hash, password)
        val size = mac.macLength
        val out = ByteArray(length)
        val u = ByteArray(size)
        val t = ByteArray(size)
        var block = 1
        var at = 0
        while (at < length) {
            mac.update(salt)
            mac.update(byteArrayOf((block ushr 24).toByte(), (block ushr 16).toByte(),
                                   (block ushr 8).toByte(), block.toByte()))
            mac.doFinal(u, 0)
            u.copyInto(t)
            for (i in 1 until count) {
                mac.update(u)
                mac.doFinal(u, 0)
                for (j in 0 until size) t[j] = (t[j].toInt() xor u[j].toInt()).toByte()
            }
            val n = minOf(size, length - at)
            t.copyInto(out, at, 0, n)
            at += n
            block++
        }
        return out
    }

    // HKDF (RFC 5869): extract, then expand. An empty salt is a string of zeros as long as the hash
    // (section 2.2)
    private fun hkdf(hash: String, ikm: ByteArray, salt: ByteArray, info: ByteArray,
                     length: Int): ByteArray? {
        val extract = hmac(hash, salt)
        val prk = extract.doFinal(ikm)
        val mac = hmac(hash, prk)
        if (length <= 0 || length > 255 * mac.macLength) return null
        val out = ByteArray(length)
        var previous = ByteArray(0)
        var at = 0
        var counter = 1
        while (at < length) {
            mac.update(previous)
            mac.update(info)
            mac.update(counter.toByte())
            previous = mac.doFinal()
            val n = minOf(previous.size, length - at)
            previous.copyInto(out, at, 0, n)
            at += n
            counter++
        }
        return out
    }

    // AES key wrap (RFC 3394 section 2.2.1) with the default IV A6A6A6A6A6A6A6A6
    private fun keyWrap(kek: ByteArray, data: ByteArray): ByteArray? {
        if (data.size < 16 || data.size % 8 != 0) return null
        val cipher = aes("AES/ECB/NoPadding", Cipher.ENCRYPT_MODE, kek, null)
        val n = data.size / 8
        val a = ByteArray(8) { 0xA6.toByte() }
        val r = data.copyOf()
        val block = ByteArray(16)
        for (j in 0 until 6) {
            for (i in 1..n) {
                a.copyInto(block, 0)
                r.copyInto(block, 8, (i - 1) * 8, i * 8)
                val b = cipher.doFinal(block)
                val t = n.toLong() * j + i
                for (k in 0 until 8) a[k] = (b[k].toInt() xor (t ushr (56 - 8 * k)).toInt()).toByte()
                b.copyInto(r, (i - 1) * 8, 8, 16)
            }
        }
        return a + r
    }

    // AES key unwrap (RFC 3394 section 2.2.2). null when the integrity check fails
    private fun keyUnwrap(kek: ByteArray, data: ByteArray): ByteArray? {
        if (data.size < 24 || data.size % 8 != 0) return null
        val cipher = aes("AES/ECB/NoPadding", Cipher.DECRYPT_MODE, kek, null)
        val n = data.size / 8 - 1
        val a = data.copyOfRange(0, 8)
        val r = data.copyOfRange(8, data.size)
        val block = ByteArray(16)
        for (j in 5 downTo 0) {
            for (i in n downTo 1) {
                val t = n.toLong() * j + i
                for (k in 0 until 8) block[k] = (a[k].toInt() xor (t ushr (56 - 8 * k)).toInt()).toByte()
                r.copyInto(block, 8, (i - 1) * 8, i * 8)
                val b = cipher.doFinal(block)
                b.copyInto(a, 0, 0, 8)
                b.copyInto(r, (i - 1) * 8, 8, 16)
            }
        }
        // Constant time: every byte of the check value is compared
        var diff = 0
        for (k in 0 until 8) diff = diff or (a[k].toInt() xor 0xA6.toByte().toInt())
        return if (diff == 0) r else null
    }
}
