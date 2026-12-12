// Temporary: runs every example in the crypto.subtle docs and compares its output with the
// documented result. Not committed.
/** @param {import("../main.js").StepContext} ctx */
export async function stepCryptoSubtleDocs(ctx) {
  const { assert } = ctx;
  console.log('--- crypto.subtle docs ---');
  /** @type {[string, string[], (log: (...a: unknown[]) => void) => Promise<unknown>][]} */
  const cases = [
    ["subtle-crypto.md #0", ["ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", "22", "你好"], async (log) => {
      async function main() {
        const subtle = crypto.subtle;
        const encoder = new TextEncoder();

        // 1. 摘要：结果是 32 字节，写成 64 个十六进制字符
        const hash = await subtle.digest('SHA-256', encoder.encode('abc'));
        const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
        log(hex);

        // 2. 生成密钥，用 12 字节的随机 IV 加密
        const key = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const sealed = await subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode('你好'));
        log(sealed.byteLength);

        // 3. 用同一个密钥和 IV 解密
        const opened = await subtle.decrypt({ name: 'AES-GCM', iv }, key, sealed);
        log(new TextDecoder().decode(opened));
      }
      return main();
    }],
    ["crypto-key.md #0", ["true secret false", "{\"name\":\"HMAC\",\"hash\":{\"name\":\"SHA-256\"},\"length\":512} sign,verify"], async (log) => {
      async function main() {
        const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['verify', 'sign']);
        log(key instanceof CryptoKey, key.type, key.extractable);
        log(JSON.stringify(key.algorithm), key.usages.join(','));
      }
      return main();
    }],
    ["crypto/subtle.md #0", ["true true", "20"], async (log) => {
      async function main() {
        log(crypto.subtle === crypto.subtle, crypto.subtle instanceof SubtleCrypto);
        const hash = await crypto.subtle.digest('SHA-1', new Uint8Array(0));
        log(hash.byteLength);
      }
      return main();
    }],
    ["subtle-crypto/decrypt.md #0", ["16 hello"], async (log) => {
      async function main() {
        const key = await crypto.subtle.generateKey({ name: 'AES-CBC', length: 256 }, false, ['encrypt', 'decrypt']);
        const iv = crypto.getRandomValues(new Uint8Array(16));
        const sealed = await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, new TextEncoder().encode('hello'));
        const opened = await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, key, sealed);
        log(sealed.byteLength, new TextDecoder().decode(opened));
      }
      return main();
    }],
    ["subtle-crypto/decrypt.md #1", ["OperationError"], async (log) => {
      async function main() {
        const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode('pay 10')));
        sealed[0] ^= 1;
        try {
          await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, sealed);
        } catch (err) {
          log(/** @type {DOMException} */ (err).name);
        }
      }
      return main();
    }],
    ["subtle-crypto/derivebits.md #0", ["ea6c014dc72d6f8ccd1ed92ace1d41f0d8de8957"], async (log) => {
      async function main() {
        const encoder = new TextEncoder();
        const password = await crypto.subtle.importKey('raw', encoder.encode('password'), 'PBKDF2', false, ['deriveBits']);
        const bits = await crypto.subtle.deriveBits(
          { name: 'PBKDF2', hash: 'SHA-1', salt: encoder.encode('salt'), iterations: 2 }, password, 160);
        log(Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join(''));
      }
      return main();
    }],
    ["subtle-crypto/derivekey.md #0", ["{\"name\":\"AES-GCM\",\"length\":256}"], async (log) => {
      async function main() {
        const encoder = new TextEncoder();
        const password = await crypto.subtle.importKey('raw', encoder.encode('correct horse battery staple'), 'PBKDF2', false, ['deriveKey']);
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const key = await crypto.subtle.deriveKey(
          { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
          password,
          { name: 'AES-GCM', length: 256 },
          false,
          ['encrypt', 'decrypt'],
        );
        log(JSON.stringify(key.algorithm));
      }
      return main();
    }],
    ["subtle-crypto/digest.md #0", ["ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"], async (log) => {
      async function main() {
        const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('abc'));
        const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
        log(hex);
      }
      return main();
    }],
    ["subtle-crypto/digest.md #1", ["SHA-1 20", "SHA-256 32", "SHA-384 48", "SHA-512 64"], async (log) => {
      async function main() {
        const empty = new Uint8Array(0);
        for (const name of ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) {
          const hash = await crypto.subtle.digest(name, empty);
          log(name, hash.byteLength);
        }
      }
      return main();
    }],
    ["subtle-crypto/encrypt.md #0", ["5 21"], async (log) => {
      async function main() {
        const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const data = new TextEncoder().encode('hello');
        const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
        log(data.byteLength, sealed.byteLength);
      }
      return main();
    }],
    ["subtle-crypto/encrypt.md #1", ["OperationError"], async (log) => {
      async function main() {
        const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 128 }, false, ['encrypt', 'decrypt']);
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const encoder = new TextEncoder();
        const params = { name: 'AES-GCM', iv, additionalData: encoder.encode('record-42') };
        const sealed = await crypto.subtle.encrypt(params, key, encoder.encode('secret'));
        try {
          await crypto.subtle.decrypt({ ...params, additionalData: encoder.encode('record-43') }, key, sealed);
        } catch (err) {
          log(/** @type {DOMException} */ (err).name);
        }
      }
      return main();
    }],
    ["subtle-crypto/exportkey.md #0", ["{\"alg\":\"HS256\",\"ext\":true,\"k\":\"CwsLCwsLCwsLCwsLCwsLCw\",\"key_ops\":[\"sign\",\"verify\"],\"kty\":\"oct\"}", "16"], async (log) => {
      async function main() {
        const bytes = new Uint8Array(16).fill(0x0b);
        const key = await crypto.subtle.importKey('raw', bytes, { name: 'HMAC', hash: 'SHA-256' }, true, ['verify', 'sign']);
        log(JSON.stringify(await crypto.subtle.exportKey('jwk', key)));
        log((await crypto.subtle.exportKey('raw', key)).byteLength);
      }
      return main();
    }],
    ["subtle-crypto/generatekey.md #0", ["secret false {\"name\":\"AES-GCM\",\"length\":256} encrypt,decrypt"], async (log) => {
      async function main() {
        const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        log(key.type, key.extractable, JSON.stringify(key.algorithm), key.usages.join(','));
      }
      return main();
    }],
    ["subtle-crypto/generatekey.md #1", ["64"], async (log) => {
      async function main() {
        const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, true, ['sign', 'verify']);
        const raw = await crypto.subtle.exportKey('raw', key);
        log(raw.byteLength);
      }
      return main();
    }],
    ["subtle-crypto/importkey.md #0", ["{\"name\":\"AES-GCM\",\"length\":256}"], async (log) => {
      async function main() {
        const bytes = crypto.getRandomValues(new Uint8Array(32));
        const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
        log(JSON.stringify(key.algorithm));
      }
      return main();
    }],
    ["subtle-crypto/importkey.md #1", ["PBKDF2 false"], async (log) => {
      async function main() {
        const password = new TextEncoder().encode('correct horse battery staple');
        const key = await crypto.subtle.importKey('raw', password, 'PBKDF2', false, ['deriveKey']);
        log(key.algorithm.name, key.extractable);
      }
      return main();
    }],
    ["subtle-crypto/importkey.md #2", ["{\"name\":\"AES-CBC\",\"length\":128}"], async (log) => {
      async function main() {
        const jwk = { kty: 'oct', k: 'K34VFiiu0qar9xWICc9PPA', alg: 'A128CBC' };
        const key = await crypto.subtle.importKey('jwk', jwk, 'AES-CBC', true, ['encrypt', 'decrypt']);
        log(JSON.stringify(key.algorithm));
      }
      return main();
    }],
    ["subtle-crypto/sign.md #0", ["5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843"], async (log) => {
      async function main() {
        const encoder = new TextEncoder();
        const key = await crypto.subtle.importKey('raw', encoder.encode('Jefe'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const signature = await crypto.subtle.sign('HMAC', key, encoder.encode('what do ya want for nothing?'));
        log(Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, '0')).join(''));
      }
      return main();
    }],
    ["subtle-crypto/unwrapkey.md #0", ["{\"name\":\"AES-GCM\",\"length\":256} false decrypt"], async (log) => {
      async function main() {
        const kek = await crypto.subtle.generateKey({ name: 'AES-KW', length: 256 }, false, ['wrapKey', 'unwrapKey']);
        const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
        const wrapped = await crypto.subtle.wrapKey('raw', key, kek, 'AES-KW');

        const again = await crypto.subtle.unwrapKey('raw', wrapped, kek, 'AES-KW', 'AES-GCM', false, ['decrypt']);
        log(JSON.stringify(again.algorithm), again.extractable, again.usages.join(','));
      }
      return main();
    }],
    ["subtle-crypto/verify.md #0", ["true", "false"], async (log) => {
      async function main() {
        const encoder = new TextEncoder();
        const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
        const data = encoder.encode('amount=10');
        const signature = await crypto.subtle.sign('HMAC', key, data);
        log(await crypto.subtle.verify('HMAC', key, signature, data));
        log(await crypto.subtle.verify('HMAC', key, signature, encoder.encode('amount=99')));
      }
      return main();
    }],
    ["subtle-crypto/wrapkey.md #0", ["40"], async (log) => {
      async function main() {
        const kek = await crypto.subtle.generateKey({ name: 'AES-KW', length: 256 }, false, ['wrapKey', 'unwrapKey']);
        const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
        const wrapped = await crypto.subtle.wrapKey('raw', key, kek, 'AES-KW');
        log(wrapped.byteLength);
      }
      return main();
    }],
    ["crypto-key/algorithm.md #0", ["{\"name\":\"HMAC\",\"hash\":{\"name\":\"SHA-384\"},\"length\":1024}"], async (log) => {
      async function main() {
        const key = await crypto.subtle.generateKey({ name: 'hmac', hash: 'sha-384' }, false, ['sign']);
        log(JSON.stringify(key.algorithm));
      }
      return main();
    }],
    ["crypto-key/extractable.md #0", ["false", "InvalidAccessError"], async (log) => {
      async function main() {
        const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 128 }, false, ['encrypt']);
        log(key.extractable);
        try {
          await crypto.subtle.exportKey('raw', key);
        } catch (err) {
          log(/** @type {DOMException} */ (err).name);
        }
      }
      return main();
    }],
    ["crypto-key/type.md #0", ["secret"], async (log) => {
      async function main() {
        const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 128 }, false, ['encrypt']);
        log(key.type);
      }
      return main();
    }],
    ["crypto-key/usages.md #0", ["encrypt,decrypt"], async (log) => {
      async function main() {
        const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 128 }, false, ['decrypt', 'encrypt', 'decrypt']);
        log(key.usages.join(','));
      }
      return main();
    }],
  ];
  for (const [name, expected, fn] of cases) {
    /** @type {string[]} */
    const got = [];
    try { await fn((...a) => got.push(a.map(String).join(' '))); } catch (err) {
      got.push('THREW ' + (err instanceof Error ? err.name + ': ' + err.message : String(err)));
    }
    assert('文档示例 ' + name, got.join(' | '), expected.join(' | '));
  }
}
