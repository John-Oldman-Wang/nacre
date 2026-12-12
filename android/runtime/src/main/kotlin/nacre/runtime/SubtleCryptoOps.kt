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

import android.os.Build
import java.math.BigInteger
import java.security.AlgorithmParameters
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.MessageDigest
import java.security.NoSuchAlgorithmException
import java.security.Signature
import java.security.interfaces.ECPrivateKey
import java.security.interfaces.ECPublicKey
import java.security.interfaces.RSAKey
import java.security.spec.ECGenParameterSpec
import java.security.spec.ECParameterSpec
import java.security.spec.ECPoint
import java.security.spec.ECPrivateKeySpec
import java.security.spec.ECPublicKeySpec
import java.security.spec.PKCS8EncodedKeySpec
import java.security.spec.RSAKeyGenParameterSpec
import java.security.spec.X509EncodedKeySpec
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import javax.crypto.Cipher
import javax.crypto.KeyAgreement
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.IvParameterSpec
import javax.crypto.spec.SecretKeySpec

internal class SubtleCryptoOps(private val settle: Settle) {
    // Several operations may run at once (four digests in parallel); each takes a thread
    private val work: ExecutorService = Executors.newCachedThreadPool { r ->
        Thread(r, "nacre.crypto").apply { isDaemon = true }
    }

    private class UnsupportedAlgorithmException : Exception()

    fun run(op: String, hash: String, iterations: Int, length: Int, inputs: Array<ByteArray>,
            callId: Int) {
        work.execute {
            val result = try {
                operation(op, hash, iterations, length, inputs)
            } catch (_: UnsupportedAlgorithmException) {
                settle.reject(callId, "NotSupportedError", "algorithm is not supported")
                return@execute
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
            op == "rsa-generate" && has(0) -> rsaGenerate(iterations)
            op == "rsa-public" && has(2) -> rsaRaw(true, inputs[0], inputs[1])
            op == "rsa-private" && has(2) -> rsaRaw(false, inputs[0], inputs[1])
            op == "ec-generate" && has(0) -> ecGenerate(hash)
            op == "ec-sign" && has(2) -> ecSign(hash, inputs[0], inputs[1])
            op == "ec-verify" && has(3) -> ecVerify(hash, inputs[0], inputs[1], inputs[2])
            op == "ec-ecdh" && has(2) -> ecEcdh(hash, inputs[0], inputs[1])
            op == "okp-ed25519-generate" && has(0) -> okpGenerate("Ed25519")
            op == "okp-ed25519-sign" && has(2) -> okpEd25519Sign(inputs[0], inputs[1])
            op == "okp-ed25519-verify" && has(3) -> okpEd25519Verify(inputs[0], inputs[1], inputs[2])
            op == "okp-x25519-generate" && has(0) -> okpGenerate("X25519")
            op == "okp-x25519-derive" && has(2) -> okpX25519Derive(inputs[0], inputs[1])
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

    private fun packPair(a: ByteArray, b: ByteArray): ByteArray {
        val out = ByteArray(4 + a.size + b.size)
        val n = a.size
        out[0] = (n ushr 24).toByte()
        out[1] = (n ushr 16).toByte()
        out[2] = (n ushr 8).toByte()
        out[3] = n.toByte()
        a.copyInto(out, 4)
        b.copyInto(out, 4 + n)
        return out
    }

    private fun fixedUnsigned(value: BigInteger, size: Int): ByteArray {
        val raw = value.toByteArray()
        val out = ByteArray(size)
        val srcOff = if (raw.size > size && raw[0] == 0.toByte()) 1 else 0
        val copyLen = minOf(size, raw.size - srcOff)
        raw.copyInto(out, size - copyLen, srcOff, srcOff + copyLen)
        return out
    }

    private fun rsaGenerate(bits: Int): ByteArray? {
        if (bits < 512) return null
        val kpg = KeyPairGenerator.getInstance("RSA")
        kpg.initialize(RSAKeyGenParameterSpec(bits, RSAKeyGenParameterSpec.F4))
        val kp = kpg.generateKeyPair()
        return packPair(kp.public.encoded, kp.private.encoded)
    }

    private fun rsaRaw(isPublic: Boolean, keyBytes: ByteArray, block: ByteArray): ByteArray? {
        val kf = KeyFactory.getInstance("RSA")
        val key = if (isPublic) kf.generatePublic(X509EncodedKeySpec(keyBytes))
        else kf.generatePrivate(PKCS8EncodedKeySpec(keyBytes))
        val k = (((key as RSAKey).modulus.bitLength()) + 7) / 8
        val cipher = Cipher.getInstance("RSA/ECB/NoPadding")
        cipher.init(if (isPublic) Cipher.ENCRYPT_MODE else Cipher.DECRYPT_MODE, key)
        val raw = cipher.doFinal(block)
        if (raw.size == k) return raw
        if (raw.size > k) return raw.copyOfRange(raw.size - k, raw.size)
        val out = ByteArray(k)
        raw.copyInto(out, k - raw.size)
        return out
    }

    private fun ecSpecFor(curve: String): Pair<ECParameterSpec, Int>? {
        val (jcaCurve, coordBytes) = when (curve) {
            "P-256" -> "secp256r1" to 32
            "P-384" -> "secp384r1" to 48
            "P-521" -> "secp521r1" to 66
            else -> return null
        }
        val params = AlgorithmParameters.getInstance("EC")
        params.init(ECGenParameterSpec(jcaCurve))
        return params.getParameterSpec(ECParameterSpec::class.java) to coordBytes
    }

    private fun ecdsaAlg(hash: String): String? = when (hash) {
        "SHA-1" -> "SHA1withECDSA"
        "SHA-256" -> "SHA256withECDSA"
        "SHA-384" -> "SHA384withECDSA"
        "SHA-512" -> "SHA512withECDSA"
        else -> null
    }

    private fun ecPublicKey(spec: ECParameterSpec, coordBytes: Int, x963: ByteArray): ECPublicKey? {
        if (x963.size != 1 + 2 * coordBytes || x963[0] != 0x04.toByte()) return null
        val x = BigInteger(1, x963.copyOfRange(1, 1 + coordBytes))
        val y = BigInteger(1, x963.copyOfRange(1 + coordBytes, x963.size))
        return KeyFactory.getInstance("EC").generatePublic(ECPublicKeySpec(ECPoint(x, y), spec)) as ECPublicKey
    }

    private fun ecGenerate(curve: String): ByteArray? {
        val (spec, coordBytes) = ecSpecFor(curve) ?: return null
        val kpg = KeyPairGenerator.getInstance("EC")
        kpg.initialize(spec)
        val kp = kpg.generateKeyPair()
        val pub = kp.public as ECPublicKey
        val priv = kp.private as ECPrivateKey
        val x963 = ByteArray(1 + 2 * coordBytes)
        x963[0] = 0x04
        fixedUnsigned(pub.w.affineX, coordBytes).copyInto(x963, 1)
        fixedUnsigned(pub.w.affineY, coordBytes).copyInto(x963, 1 + coordBytes)
        return packPair(x963, fixedUnsigned(priv.s, coordBytes))
    }

    private fun readDerLen(b: ByteArray, pos: IntArray): Int? {
        if (pos[0] >= b.size) return null
        val f = b[pos[0]++].toInt() and 0xff
        if ((f and 0x80) == 0) return f
        val n = f and 0x7f
        if (n == 0 || n > 2 || pos[0] + n > b.size) return null
        var len = 0
        for (i in 0 until n) len = (len shl 8) or (b[pos[0]++].toInt() and 0xff)
        return len
    }

    private fun derToP1363(der: ByteArray, coordBytes: Int): ByteArray? {
        val pos = intArrayOf(0)
        if (der.isEmpty() || der[pos[0]++] != 0x30.toByte()) return null
        val seqLen = readDerLen(der, pos) ?: return null
        if (pos[0] + seqLen != der.size) return null
        val out = ByteArray(2 * coordBytes)
        for (part in 0 until 2) {
            if (pos[0] >= der.size || der[pos[0]++] != 0x02.toByte()) return null
            val len = readDerLen(der, pos) ?: return null
            if (len <= 0 || pos[0] + len > der.size) return null
            val intBytes = der.copyOfRange(pos[0], pos[0] + len)
            pos[0] += len
            fixedUnsigned(BigInteger(1, intBytes), coordBytes).copyInto(out, part * coordBytes)
        }
        return if (pos[0] == der.size) out else null
    }

    private fun encodeDerInt(unsignedBytes: ByteArray): ByteArray {
        var i = 0
        while (i < unsignedBytes.size - 1 && unsignedBytes[i] == 0.toByte()) i++
        val needZero = (unsignedBytes[i].toInt() and 0x80) != 0
        val len = unsignedBytes.size - i + (if (needZero) 1 else 0)
        val out = ByteArray(2 + len)
        out[0] = 0x02
        out[1] = len.toByte()
        var at = 2
        if (needZero) out[at++] = 0
        unsignedBytes.copyInto(out, at, i, unsignedBytes.size)
        return out
    }

    private fun p1363ToDer(p1363: ByteArray): ByteArray {
        val half = p1363.size / 2
        val r = encodeDerInt(p1363.copyOfRange(0, half))
        val s = encodeDerInt(p1363.copyOfRange(half, p1363.size))
        val total = r.size + s.size
        val header = if (total < 128) byteArrayOf(0x30, total.toByte())
        else byteArrayOf(0x30, 0x81.toByte(), total.toByte())
        return header + r + s
    }

    private fun ecSign(specText: String, d: ByteArray, data: ByteArray): ByteArray? {
        val parts = specText.split('|')
        if (parts.size != 2) return null
        val (spec, coordBytes) = ecSpecFor(parts[0]) ?: return null
        val alg = ecdsaAlg(parts[1]) ?: return null
        val priv = KeyFactory.getInstance("EC").generatePrivate(ECPrivateKeySpec(BigInteger(1, d), spec))
        val sig = Signature.getInstance(alg)
        sig.initSign(priv)
        sig.update(data)
        return derToP1363(sig.sign(), coordBytes)
    }

    private fun ecVerify(specText: String, pubX963: ByteArray, p1363: ByteArray, data: ByteArray): ByteArray? {
        val parts = specText.split('|')
        if (parts.size != 2) return null
        val (spec, coordBytes) = ecSpecFor(parts[0]) ?: return null
        val alg = ecdsaAlg(parts[1]) ?: return null
        val pub = ecPublicKey(spec, coordBytes, pubX963) ?: return null
        if (p1363.size != 2 * coordBytes) return byteArrayOf(0)
        return try {
            val sig = Signature.getInstance(alg)
            sig.initVerify(pub)
            sig.update(data)
            byteArrayOf(if (sig.verify(p1363ToDer(p1363))) 1 else 0)
        } catch (_: Exception) {
            byteArrayOf(0)
        }
    }

    private fun ecEcdh(curve: String, d: ByteArray, peerX963: ByteArray): ByteArray? {
        val (spec, coordBytes) = ecSpecFor(curve) ?: return null
        val priv = KeyFactory.getInstance("EC").generatePrivate(ECPrivateKeySpec(BigInteger(1, d), spec))
        val peer = ecPublicKey(spec, coordBytes, peerX963) ?: return null
        val ka = KeyAgreement.getInstance("ECDH")
        ka.init(priv)
        ka.doPhase(peer, true)
        val secret = ka.generateSecret()
        return if (secret.size == coordBytes) secret else fixedUnsigned(BigInteger(1, secret), coordBytes)
    }

    private val ed25519SpkiPrefix = byteArrayOf(
        0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00,
    )
    private val ed25519Pkcs8Prefix = byteArrayOf(
        0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20,
    )
    private val x25519SpkiPrefix = byteArrayOf(
        0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x6e, 0x03, 0x21, 0x00,
    )
    private val x25519Pkcs8Prefix = byteArrayOf(
        0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x6e, 0x04, 0x22, 0x04, 0x20,
    )

    private fun requireOkpJca() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            throw UnsupportedAlgorithmException()
        }
    }

    private fun extractOkpPub(spki: ByteArray): ByteArray? {
        val pos = intArrayOf(0)
        if (spki.isEmpty() || spki[pos[0]++] != 0x30.toByte()) return null
        val seqLen = readDerLen(spki, pos) ?: return null
        if (pos[0] + seqLen != spki.size) return null
        if (pos[0] >= spki.size || spki[pos[0]++] != 0x30.toByte()) return null
        val algLen = readDerLen(spki, pos) ?: return null
        pos[0] += algLen
        if (pos[0] >= spki.size || spki[pos[0]++] != 0x03.toByte()) return null
        val bitsLen = readDerLen(spki, pos) ?: return null
        if (bitsLen != 33 || pos[0] + bitsLen > spki.size || spki[pos[0]] != 0.toByte()) return null
        return spki.copyOfRange(pos[0] + 1, pos[0] + 33)
    }

    private fun extractOkpPriv(pkcs8: ByteArray): ByteArray? {
        val pos = intArrayOf(0)
        if (pkcs8.isEmpty() || pkcs8[pos[0]++] != 0x30.toByte()) return null
        val seqLen = readDerLen(pkcs8, pos) ?: return null
        if (pos[0] + seqLen != pkcs8.size) return null
        if (pos[0] >= pkcs8.size || pkcs8[pos[0]++] != 0x02.toByte()) return null
        val verLen = readDerLen(pkcs8, pos) ?: return null
        pos[0] += verLen
        if (pos[0] >= pkcs8.size || pkcs8[pos[0]++] != 0x30.toByte()) return null
        val algLen = readDerLen(pkcs8, pos) ?: return null
        pos[0] += algLen
        if (pos[0] >= pkcs8.size || pkcs8[pos[0]++] != 0x04.toByte()) return null
        val outerLen = readDerLen(pkcs8, pos) ?: return null
        if (pos[0] + outerLen > pkcs8.size) return null
        if (pos[0] >= pkcs8.size || pkcs8[pos[0]++] != 0x04.toByte()) return null
        val innerLen = readDerLen(pkcs8, pos) ?: return null
        if (innerLen != 32 || pos[0] + 32 > pkcs8.size) return null
        return pkcs8.copyOfRange(pos[0], pos[0] + 32)
    }

    private fun okpGenerate(alg: String): ByteArray? {
        requireOkpJca()
        val kp = try {
            KeyPairGenerator.getInstance(alg).generateKeyPair()
        } catch (_: NoSuchAlgorithmException) {
            throw UnsupportedAlgorithmException()
        }
        val pub = extractOkpPub(kp.public.encoded) ?: return null
        val priv = extractOkpPriv(kp.private.encoded) ?: return null
        return packPair(pub, priv)
    }

    private fun okpEd25519Sign(seed: ByteArray, data: ByteArray): ByteArray? {
        requireOkpJca()
        if (seed.size != 32) return null
        val kf: KeyFactory
        val sig: Signature
        try {
            kf = KeyFactory.getInstance("Ed25519")
            sig = Signature.getInstance("Ed25519")
        } catch (_: NoSuchAlgorithmException) {
            throw UnsupportedAlgorithmException()
        }
        val priv = kf.generatePrivate(PKCS8EncodedKeySpec(ed25519Pkcs8Prefix + seed))
        sig.initSign(priv)
        sig.update(data)
        return sig.sign()
    }

    private fun okpEd25519Verify(pubBytes: ByteArray, sigBytes: ByteArray, data: ByteArray): ByteArray? {
        requireOkpJca()
        if (pubBytes.size != 32) return null
        if (sigBytes.size != 64) return byteArrayOf(0)
        val kf: KeyFactory
        val sig: Signature
        try {
            kf = KeyFactory.getInstance("Ed25519")
            sig = Signature.getInstance("Ed25519")
        } catch (_: NoSuchAlgorithmException) {
            throw UnsupportedAlgorithmException()
        }
        return try {
            val pub = kf.generatePublic(X509EncodedKeySpec(ed25519SpkiPrefix + pubBytes))
            sig.initVerify(pub)
            sig.update(data)
            byteArrayOf(if (sig.verify(sigBytes)) 1 else 0)
        } catch (_: Exception) {
            byteArrayOf(0)
        }
    }

    private fun okpX25519Derive(privBytes: ByteArray, peerBytes: ByteArray): ByteArray? {
        requireOkpJca()
        if (privBytes.size != 32 || peerBytes.size != 32) return null
        val kf: KeyFactory
        val ka: KeyAgreement
        try {
            kf = KeyFactory.getInstance("X25519")
            ka = KeyAgreement.getInstance("X25519")
        } catch (_: NoSuchAlgorithmException) {
            throw UnsupportedAlgorithmException()
        }
        val priv = kf.generatePrivate(PKCS8EncodedKeySpec(x25519Pkcs8Prefix + privBytes))
        val peer = kf.generatePublic(X509EncodedKeySpec(x25519SpkiPrefix + peerBytes))
        ka.init(priv)
        ka.doPhase(peer, true)
        val secret = ka.generateSecret()
        if (secret.size != 32 || secret.all { it == 0.toByte() }) return null
        return secret
    }
}
