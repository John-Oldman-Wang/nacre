// Copied from acceptance/src/steps/crypto-subtle.js, unchanged.
//
// crypto.subtle: digests, HMAC, AES (GCM, CBC, CTR, KW), PBKDF2 and HKDF, as in the Web Cryptography
// API. The known-answer vectors come from the documents named above each table. The same file is
// copied to acceptance-android, and both platforms must print the same results.

/** @param {import("../main.js").StepContext} ctx */
export async function stepCryptoSubtle(ctx) {
  const { assert } = ctx;
  console.log('--- crypto.subtle ---');

  // Each part runs on its own: if one throws halfway, that is recorded as a failure and the parts
  // after it still run
  /** @param {string} name @param {() => Promise<void>} body */
  const part = async (name, body) => {
    console.log('  -- ' + name + ' --');
    try {
      await body();
    } catch (err) {
      assert('「' + name + '」这一段跑完了',
             err instanceof Error ? err.name + ': ' + err.message : String(err), '跑完了');
    }
  };

  await part('对象和类', () => partObjects(assert));
  await part('digest', () => partDigest(assert));
  await part('generateKey 和 CryptoKey', () => partGenerateKey(assert));
  await part('importKey 和 exportKey', () => partImportExport(assert));
  await part('AES-CBC', () => partAesCbc(assert));
  await part('AES-CTR', () => partAesCtr(assert));
  await part('AES-GCM', () => partAesGcm(assert));
  await part('HMAC', () => partHmac(assert));
  await part('PBKDF2', () => partPbkdf2(assert));
  await part('HKDF', () => partHkdf(assert));
  await part('deriveKey', () => partDeriveKey(assert));
  await part('wrapKey 和 unwrapKey', () => partWrap(assert));
  await part('structuredClone', () => partClone(assert));
  await part('后台做、不卡主线程', () => partBackground(assert));
}

/** @typedef {import("../main.js").StepContext["assert"]} Assert */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const encoder = new TextEncoder();
/** @param {string} text */
const utf8 = (text) => encoder.encode(text);

/** @param {string} text */
const bytes = (text) => {
  const out = new Uint8Array(text.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(text.slice(2 * i, 2 * i + 2), 16);
  return out;
};

/** @param {ArrayBuffer | ArrayBufferView} data */
const hex = (data) => {
  const view = data instanceof ArrayBuffer
    ? new Uint8Array(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  return Array.from(view, (b) => b.toString(16).padStart(2, '0')).join('');
};

/** @param {...Uint8Array} parts */
const concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};

/** @param {number} n @param {number} [fill] */
const filled = (n, fill = 0) => new Uint8Array(n).fill(fill);

// The promise-returning methods never throw: every error, argument conversion included, comes back
// as a rejection (Web IDL). So a synchronous throw counts as wrong too. TypeError must be a real
// TypeError; the other names must be DOMExceptions
/** @param {Assert} assert @param {string} label @param {() => Promise<unknown>} run @param {string} name */
const rejects = async (assert, label, run, name) => {
  /** @type {Promise<unknown>} */
  let pending;
  try {
    pending = run();
  } catch (err) {
    assert(label, '同步抛了 ' + (err instanceof Error ? err.name : String(err)), name);
    return;
  }
  let got;
  try {
    await pending;
    got = '兑现了';
  } catch (err) {
    if (!(err instanceof Error)) {
      got = '拒绝的不是错误对象：' + String(err);
    } else if (name === 'TypeError') {
      got = err instanceof TypeError ? err.name : err.name + '（不是 TypeError 的实例）';
    } else {
      got = err instanceof DOMException ? err.name : err.name + '（不是 DOMException）';
    }
  }
  assert(label, got, name);
};

/** @param {() => unknown} run */
const syncError = (run) => {
  try { run(); return '没抛'; } catch (err) { return err instanceof Error ? err.name : String(err); }
};

const subtle = () => crypto.subtle;

/**
 * @param {string} keyHex
 * @param {AlgorithmIdentifier | HmacImportParams} algorithm
 * @param {KeyUsage[]} usages
 * @param {boolean} [extractable]
 */
const rawKey = (keyHex, algorithm, usages, extractable = true) =>
  subtle().importKey('raw', bytes(keyHex), algorithm, extractable, usages);

/** @param {CryptoKey} key */
const exportRaw = async (key) => hex(await subtle().exportKey('raw', key));

// ---------------------------------------------------------------------------
// Known-answer vectors
// ---------------------------------------------------------------------------

// HMAC-SHA-256 / 384 / 512: RFC 4231 section 4, test cases 1-7 (case 5 is truncated to 128 bits)
const HMAC_RFC4231 = [
  { n: 1, key: '0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b',
    data: '4869205468657265',
    sha256: 'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7',
    sha384: 'afd03944d84895626b0825f4ab46907f15f9dadbe4101ec682aa034c7cebc59cfaea9ea9076ede7f4af152e8b2fa9cb6',
    sha512: '87aa7cdea5ef619d4ff0b4241a1d6cb02379f4e2ce4ec2787ad0b30545e17cdedaa833b7d6b8a702038b274eaea3f4e4be9d914eeb61f1702e696c203a126854' },
  { n: 2, key: '4a656665',
    data: '7768617420646f2079612077616e7420666f72206e6f7468696e673f',
    sha256: '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
    sha384: 'af45d2e376484031617f78d2b58a6b1b9c7ef464f5a01b47e42ec3736322445e8e2240ca5e69e2c78b3239ecfab21649',
    sha512: '164b7a7bfcf819e2e395fbe73b56e0a387bd64222e831fd610270cd7ea2505549758bf75c05a994a6d034f65f8f0e6fdcaeab1a34d4a6b4b636e070a38bce737' },
  { n: 3, key: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    data: 'dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd',
    sha256: '773ea91e36800e46854db8ebd09181a72959098b3ef8c122d9635514ced565fe',
    sha384: '88062608d3e6ad8a0aa2ace014c8a86f0aa635d947ac9febe83ef4e55966144b2a5ab39dc13814b94e3ab6e101a34f27',
    sha512: 'fa73b0089d56a284efb0f0756c890be9b1b5dbdd8ee81a3655f83e33b2279d39bf3e848279a722c806b485a47e67c807b946a337bee8942674278859e13292fb' },
  { n: 4, key: '0102030405060708090a0b0c0d0e0f10111213141516171819',
    data: 'cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd',
    sha256: '82558a389a443c0ea4cc819899f2083a85f0faa3e578f8077a2e3ff46729665b',
    sha384: '3e8a69b7783c25851933ab6290af6ca77a9981480850009cc5577c6e1f573b4e6801dd23c4a7d679ccf8a386c674cffb',
    sha512: 'b0ba465637458c6990e5a8c5f61d4af7e576d97ff94b872de76f8050361ee3dba91ca5c11aa25eb4d679275cc5788063a5f19741120c4f2de2adebeb10a298dd' },
  { n: 5, key: '0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c',
    data: '546573742057697468205472756e636174696f6e',
    sha256: 'a3b6167473100ee06e0c796c2955552b',
    sha384: '3abf34c3503b2a23a46efc619baef897',
    sha512: '415fad6271580a531d4179bc891d87a6', truncate: 16 },
  { n: 6, key: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    data: '54657374205573696e67204c6172676572205468616e20426c6f636b2d53697a65204b6579202d2048617368204b6579204669727374',
    sha256: '60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54',
    sha384: '4ece084485813e9088d2c63a041bc5b44f9ef1012a2b588f3cd11f05033ac4c60c2ef6ab4030fe8296248df163f44952',
    sha512: '80b24263c7c1a3ebb71493c1dd7be8b49b46d1f41b4aeec1121b013783f8f3526b56d037e05f2598bd0fd2215d6a1e5295e64f73f63f0aec8b915a985d786598' },
  { n: 7, key: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    data: '5468697320697320612074657374207573696e672061206c6172676572207468616e20626c6f636b2d73697a65206b657920616e642061206c6172676572207468616e20626c6f636b2d73697a6520646174612e20546865206b6579206e6565647320746f20626520686173686564206265666f7265206265696e6720757365642062792074686520484d414320616c676f726974686d2e',
    sha256: '9b09ffa71b942fcb27635fbcd5b0e944bfdc63644f0713938a7f51535c3a35e2',
    sha384: '6617178e941f020d351e2f254e8fd32c602420feb0b8fb9adccebb82461e99c5a678cc31e799176d3860e6110c46523e',
    sha512: 'e37b6a775dc87dbaa4dfa9f96e5e3ffddebd71f8867289865df5a32d20cdc944b6022cac3c4982b10d5eeb55c3e4de15134676fb6de0446065c97440fa8c6a58' },
];
// HMAC-SHA-1: RFC 2202 section 3, test cases 1-7
const HMAC_RFC2202 = [
  { n: 1, key: '0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b',
    data: '4869205468657265', mac: 'b617318655057264e28bc0b6fb378c8ef146be00' },
  { n: 2, key: '4a656665',
    data: '7768617420646f2079612077616e7420666f72206e6f7468696e673f', mac: 'effcdf6ae5eb2fa2d27416d5f184df9c259a7c79' },
  { n: 3, key: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    data: 'dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd', mac: '125d7342b9ac11cd91a39af48aa17b4f63f175d3' },
  { n: 4, key: '0102030405060708090a0b0c0d0e0f10111213141516171819',
    data: 'cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd', mac: '4c9007f4026250c6bc8414f9bf50c86c2d7235da' },
  { n: 5, key: '0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c',
    data: '546573742057697468205472756e636174696f6e', mac: '4c1a03424b55e07fe7f27be1d58bb9324a9a5a04' },
  { n: 6, key: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    data: '54657374205573696e67204c6172676572205468616e20426c6f636b2d53697a65204b6579202d2048617368204b6579204669727374', mac: 'aa4ae5e15272d00e95705637ce8a3b55ed402112' },
  { n: 7, key: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    data: '54657374205573696e67204c6172676572205468616e20426c6f636b2d53697a65204b657920616e64204c6172676572205468616e204f6e6520426c6f636b2d53697a652044617461', mac: 'e8e99d0f45237d786d6bbaa7965c7808bbff1a91' },
];
// HKDF: RFC 5869 appendix A, test cases 1-7 (case 7 has no salt: an empty one is the same, RFC 5869 section 2.2)
const HKDF_RFC5869 = [
  { n: 1, hash: 'SHA-256', ikm: '0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b',
    salt: '000102030405060708090a0b0c',
    info: 'f0f1f2f3f4f5f6f7f8f9', length: 42,
    okm: '3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865' },
  { n: 2, hash: 'SHA-256', ikm: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142434445464748494a4b4c4d4e4f',
    salt: '606162636465666768696a6b6c6d6e6f707172737475767778797a7b7c7d7e7f808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9fa0a1a2a3a4a5a6a7a8a9aaabacadaeaf',
    info: 'b0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff', length: 82,
    okm: 'b11e398dc80327a1c8e7f78c596a49344f012eda2d4efad8a050cc4c19afa97c59045a99cac7827271cb41c65e590e09da3275600c2f09b8367793a9aca3db71cc30c58179ec3e87c14c01d5c1f3434f1d87' },
  { n: 3, hash: 'SHA-256', ikm: '0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b',
    salt: '',
    info: '', length: 42,
    okm: '8da4e775a563c18f715f802a063c5a31b8a11f5c5ee1879ec3454e5f3c738d2d9d201395faa4b61a96c8' },
  { n: 4, hash: 'SHA-1', ikm: '0b0b0b0b0b0b0b0b0b0b0b',
    salt: '000102030405060708090a0b0c',
    info: 'f0f1f2f3f4f5f6f7f8f9', length: 42,
    okm: '085a01ea1b10f36933068b56efa5ad81a4f14b822f5b091568a9cdd4f155fda2c22e422478d305f3f896' },
  { n: 5, hash: 'SHA-1', ikm: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f404142434445464748494a4b4c4d4e4f',
    salt: '606162636465666768696a6b6c6d6e6f707172737475767778797a7b7c7d7e7f808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9fa0a1a2a3a4a5a6a7a8a9aaabacadaeaf',
    info: 'b0b1b2b3b4b5b6b7b8b9babbbcbdbebfc0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedfe0e1e2e3e4e5e6e7e8e9eaebecedeeeff0f1f2f3f4f5f6f7f8f9fafbfcfdfeff', length: 82,
    okm: '0bd770a74d1160f7c9f12cd5912a06ebff6adcae899d92191fe4305673ba2ffe8fa3f1a4e5ad79f3f334b3b202b2173c486ea37ce3d397ed034c7f9dfeb15c5e927336d0441f4c4300e2cff0d0900b52d3b4' },
  { n: 6, hash: 'SHA-1', ikm: '0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b',
    salt: '',
    info: '', length: 42,
    okm: '0ac1af7002b3d761d1e55298da9d0506b9ae52057220a306e07b6b87e8df21d0ea00033de03984d34918' },
  { n: 7, hash: 'SHA-1', ikm: '0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c',
    salt: '',
    info: '', length: 42,
    okm: '2c91117204d745f3500d636a62f64f0ab3bae548aa53d423b0d1f27ebba6f5e5673a081d70cce7acfc48' },
];
// PBKDF2: RFC 6070 section 2 (HMAC-SHA-1; the 16777216-iteration case is left out) and RFC 7914 section 11 (HMAC-SHA-256)
const PBKDF2_VECTORS = [
  { hash: 'SHA-1', password: '70617373776f7264', salt: '73616c74',
    iterations: 1, dk: '0c60c80f961f0e71f3a9b524af6012062fe037a6' },
  { hash: 'SHA-1', password: '70617373776f7264', salt: '73616c74',
    iterations: 2, dk: 'ea6c014dc72d6f8ccd1ed92ace1d41f0d8de8957' },
  { hash: 'SHA-1', password: '70617373776f7264', salt: '73616c74',
    iterations: 4096, dk: '4b007901b765489abead49d926f721d065a429c1' },
  { hash: 'SHA-1', password: '70617373776f726450415353574f524470617373776f7264', salt: '73616c7453414c5473616c7453414c5473616c7453414c5473616c7453414c5473616c74',
    iterations: 4096, dk: '3d2eec4fe41c849b80c8d83662c0e44a8b291a964cf2f07038' },
  { hash: 'SHA-1', password: '7061737300776f7264', salt: '7361006c74',
    iterations: 4096, dk: '56fa6aa75548099dcc37d7f03425e0c3' },
  { hash: 'SHA-256', password: '706173737764', salt: '73616c74',
    iterations: 1, dk: '55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783' },
  { hash: 'SHA-256', password: '50617373776f7264', salt: '4e61436c',
    iterations: 80000, dk: '4ddcd8f60b98be21830cee5ef22701f9641a4418d04c0414aeff08876b34ab56a1d425a1225833549adb841b51c9b3176a272bdebba1d078478f62b397f33c8d' },
];
// AES key wrap: RFC 3394 section 4.1-4.6
const AES_KW_RFC3394 = [
  { n: '4.1', kek: '000102030405060708090a0b0c0d0e0f',
    keyData: '00112233445566778899aabbccddeeff',
    wrapped: '1fa68b0a8112b447aef34bd8fb5a7b829d3e862371d2cfe5' },
  { n: '4.2', kek: '000102030405060708090a0b0c0d0e0f1011121314151617',
    keyData: '00112233445566778899aabbccddeeff',
    wrapped: '96778b25ae6ca435f92b5b97c050aed2468ab8a17ad84e5d' },
  { n: '4.3', kek: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f',
    keyData: '00112233445566778899aabbccddeeff',
    wrapped: '64e8c3f9ce0f5ba263e9777905818a2a93c8191e7d6e8ae7' },
  { n: '4.4', kek: '000102030405060708090a0b0c0d0e0f1011121314151617',
    keyData: '00112233445566778899aabbccddeeff0001020304050607',
    wrapped: '031d33264e15d33268f24ec260743edce1c6c7ddee725a936ba814915c6762d2' },
  { n: '4.5', kek: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f',
    keyData: '00112233445566778899aabbccddeeff0001020304050607',
    wrapped: 'a8f9bc1612c68b3ff6e6f4fbe30e71e4769c8b80a32cb8958cd5d17d6b254da1' },
  { n: '4.6', kek: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f',
    keyData: '00112233445566778899aabbccddeeff000102030405060708090a0b0c0d0e0f',
    wrapped: '28c9f404c4b810f4cbccb35cfb87f8263f5786e2d80ed326cbc7f0e71a99f43bfb988b9b7a02dd21' },
];
// AES-CBC and AES-CTR: NIST SP 800-38A appendix F.2 and F.5 (the four-block messages; iv is the IV or the initial counter)
const SP800_38A = [
  { mode: 'CBC', bits: 128, key: '2b7e151628aed2a6abf7158809cf4f3c',
    iv: '000102030405060708090a0b0c0d0e0f',
    plaintext: '6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e5130c81c46a35ce411e5fbc1191a0a52eff69f2445df4f9b17ad2b417be66c3710',
    ciphertext: '7649abac8119b246cee98e9b12e9197d5086cb9b507219ee95db113a917678b273bed6b8e3c1743b7116e69e222295163ff1caa1681fac09120eca307586e1a7' },
  { mode: 'CBC', bits: 192, key: '8e73b0f7da0e6452c810f32b809079e562f8ead2522c6b7b',
    iv: '000102030405060708090a0b0c0d0e0f',
    plaintext: '6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e5130c81c46a35ce411e5fbc1191a0a52eff69f2445df4f9b17ad2b417be66c3710',
    ciphertext: '4f021db243bc633d7178183a9fa071e8b4d9ada9ad7dedf4e5e738763f69145a571b242012fb7ae07fa9baac3df102e008b0e27988598881d920a9e64f5615cd' },
  { mode: 'CBC', bits: 256, key: '603deb1015ca71be2b73aef0857d77811f352c073b6108d72d9810a30914dff4',
    iv: '000102030405060708090a0b0c0d0e0f',
    plaintext: '6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e5130c81c46a35ce411e5fbc1191a0a52eff69f2445df4f9b17ad2b417be66c3710',
    ciphertext: 'f58c4c04d6e5f1ba779eabfb5f7bfbd69cfc4e967edb808d679f777bc6702c7d39f23369a9d9bacfa530e26304231461b2eb05e2c39be9fcda6c19078c6a9d1b' },
  { mode: 'CTR', bits: 128, key: '2b7e151628aed2a6abf7158809cf4f3c',
    iv: 'f0f1f2f3f4f5f6f7f8f9fafbfcfdfeff',
    plaintext: '6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e5130c81c46a35ce411e5fbc1191a0a52eff69f2445df4f9b17ad2b417be66c3710',
    ciphertext: '874d6191b620e3261bef6864990db6ce9806f66b7970fdff8617187bb9fffdff5ae4df3edbd5d35e5b4f09020db03eab1e031dda2fbe03d1792170a0f3009cee' },
  { mode: 'CTR', bits: 192, key: '8e73b0f7da0e6452c810f32b809079e562f8ead2522c6b7b',
    iv: 'f0f1f2f3f4f5f6f7f8f9fafbfcfdfeff',
    plaintext: '6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e5130c81c46a35ce411e5fbc1191a0a52eff69f2445df4f9b17ad2b417be66c3710',
    ciphertext: '1abc932417521ca24f2b0459fe7e6e0b090339ec0aa6faefd5ccc2c6f4ce8e941e36b26bd1ebc670d1bd1d665620abf74f78a7f6d29809585a97daec58c6b050' },
  { mode: 'CTR', bits: 256, key: '603deb1015ca71be2b73aef0857d77811f352c073b6108d72d9810a30914dff4',
    iv: 'f0f1f2f3f4f5f6f7f8f9fafbfcfdfeff',
    plaintext: '6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e5130c81c46a35ce411e5fbc1191a0a52eff69f2445df4f9b17ad2b417be66c3710',
    ciphertext: '601ec313775789a5b7a7f504bbf3d228f443e3ca4d62b59aca84e990cacaf5c52b0930daa23de94ce87017ba2d84988ddfc9c58db67aada613c2dd08457941a6' },
];
// AES-GCM: test cases from McGrew and Viega, "The Galois/Counter Mode of Operation (GCM)", appendix B
// (the test vectors NIST publishes with the mode). Cases 5, 11 and 17 have an 8-byte IV
const GCM_VECTORS = [
  { n: 1, key: '00000000000000000000000000000000', iv: '000000000000000000000000', aad: '',
    plaintext: '', ciphertext: '', tag: '58e2fccefa7e3061367f1d57a4e7455a' },
  { n: 2, key: '00000000000000000000000000000000', iv: '000000000000000000000000', aad: '',
    plaintext: '00000000000000000000000000000000', ciphertext: '0388dace60b6a392f328c2b971b2fe78',
    tag: 'ab6e47d42cec13bdf53a67b21257bddf' },
  { n: 3, key: 'feffe9928665731c6d6a8f9467308308',
    iv: 'cafebabefacedbaddecaf888',
    aad: '',
    plaintext: 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b391aafd255',
    ciphertext: '42831ec2217774244b7221b784d0d49ce3aa212f2c02a4e035c17e2329aca12e21d514b25466931c7d8f6a5aac84aa051ba30b396a0aac973d58e091473f5985',
    tag: '4d5c2af327cd64a62cf35abd2ba6fab4' },
  { n: 4, key: 'feffe9928665731c6d6a8f9467308308',
    iv: 'cafebabefacedbaddecaf888',
    aad: 'feedfacedeadbeeffeedfacedeadbeefabaddad2',
    plaintext: 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39',
    ciphertext: '42831ec2217774244b7221b784d0d49ce3aa212f2c02a4e035c17e2329aca12e21d514b25466931c7d8f6a5aac84aa051ba30b396a0aac973d58e091',
    tag: '5bc94fbc3221a5db94fae95ae7121a47' },
  { n: 5, key: 'feffe9928665731c6d6a8f9467308308',
    iv: 'cafebabefacedbad',
    aad: 'feedfacedeadbeeffeedfacedeadbeefabaddad2',
    plaintext: 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39',
    ciphertext: '61353b4c2806934a777ff51fa22a4755699b2a714fcdc6f83766e5f97b6c742373806900e49f24b22b097544d4896b424989b5e1ebac0f07c23f4598',
    tag: '3612d2e79e3b0785561be14aaca2fccb' },
  { n: 6, key: 'feffe9928665731c6d6a8f9467308308',
    iv: '9313225df88406e555909c5aff5269aa6a7a9538534f7da1e4c303d2a318a728c3c0c95156809539fcf0e2429a6b525416aedbf5a0de6a57a637b39b',
    aad: 'feedfacedeadbeeffeedfacedeadbeefabaddad2',
    plaintext: 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39',
    ciphertext: '8ce24998625615b603a033aca13fb894be9112a5c3a211a8ba262a3cca7e2ca701e4a9a4fba43c90ccdcb281d48c7c6fd62875d2aca417034c34aee5',
    tag: '619cc5aefffe0bfa462af43c1699d050' },
  { n: 9, key: 'feffe9928665731c6d6a8f9467308308feffe9928665731c',
    iv: 'cafebabefacedbaddecaf888',
    aad: '',
    plaintext: 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b391aafd255',
    ciphertext: '3980ca0b3c00e841eb06fac4872a2757859e1ceaa6efd984628593b40ca1e19c7d773d00c144c525ac619d18c84a3f4718e2448b2fe324d9ccda2710acade256',
    tag: '9924a7c8587336bfb118024db8674a14' },
  { n: 10, key: 'feffe9928665731c6d6a8f9467308308feffe9928665731c',
    iv: 'cafebabefacedbaddecaf888',
    aad: 'feedfacedeadbeeffeedfacedeadbeefabaddad2',
    plaintext: 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39',
    ciphertext: '3980ca0b3c00e841eb06fac4872a2757859e1ceaa6efd984628593b40ca1e19c7d773d00c144c525ac619d18c84a3f4718e2448b2fe324d9ccda2710',
    tag: '2519498e80f1478f37ba55bd6d27618c' },
  { n: 11, key: 'feffe9928665731c6d6a8f9467308308feffe9928665731c',
    iv: 'cafebabefacedbad',
    aad: 'feedfacedeadbeeffeedfacedeadbeefabaddad2',
    plaintext: 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39',
    ciphertext: '0f10f599ae14a154ed24b36e25324db8c566632ef2bbb34f8347280fc4507057fddc29df9a471f75c66541d4d4dad1c9e93a19a58e8b473fa0f062f7',
    tag: '65dcc57fcf623a24094fcca40d3533f8' },
  { n: 12, key: 'feffe9928665731c6d6a8f9467308308feffe9928665731c',
    iv: '9313225df88406e555909c5aff5269aa6a7a9538534f7da1e4c303d2a318a728c3c0c95156809539fcf0e2429a6b525416aedbf5a0de6a57a637b39b',
    aad: 'feedfacedeadbeeffeedfacedeadbeefabaddad2',
    plaintext: 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39',
    ciphertext: 'd27e88681ce3243c4830165a8fdcf9ff1de9a1d8e6b447ef6ef7b79828666e4581e79012af34ddd9e2f037589b292db3e67c036745fa22e7e9b7373b',
    tag: 'dcf566ff291c25bbb8568fc3d376a6d9' },
  { n: 15, key: 'feffe9928665731c6d6a8f9467308308feffe9928665731c6d6a8f9467308308',
    iv: 'cafebabefacedbaddecaf888',
    aad: '',
    plaintext: 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b391aafd255',
    ciphertext: '522dc1f099567d07f47f37a32a84427d643a8cdcbfe5c0c97598a2bd2555d1aa8cb08e48590dbb3da7b08b1056828838c5f61e6393ba7a0abcc9f662898015ad',
    tag: 'b094dac5d93471bdec1a502270e3cc6c' },
  { n: 16, key: 'feffe9928665731c6d6a8f9467308308feffe9928665731c6d6a8f9467308308',
    iv: 'cafebabefacedbaddecaf888',
    aad: 'feedfacedeadbeeffeedfacedeadbeefabaddad2',
    plaintext: 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39',
    ciphertext: '522dc1f099567d07f47f37a32a84427d643a8cdcbfe5c0c97598a2bd2555d1aa8cb08e48590dbb3da7b08b1056828838c5f61e6393ba7a0abcc9f662',
    tag: '76fc6ece0f4e1768cddf8853bb2d551b' },
  { n: 17, key: 'feffe9928665731c6d6a8f9467308308feffe9928665731c6d6a8f9467308308',
    iv: 'cafebabefacedbad',
    aad: 'feedfacedeadbeeffeedfacedeadbeefabaddad2',
    plaintext: 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39',
    ciphertext: 'c3762df1ca787d32ae47c13bf19844cbaf1ae14d0b976afac52ff7d79bba9de0feb582d33934a4f0954cc2363bc73f7862ac430e64abe499f47c9b1f',
    tag: '3a337dbf46a792c45e454913fe2ea8f2' },
  { n: 18, key: 'feffe9928665731c6d6a8f9467308308feffe9928665731c6d6a8f9467308308',
    iv: '9313225df88406e555909c5aff5269aa6a7a9538534f7da1e4c303d2a318a728c3c0c95156809539fcf0e2429a6b525416aedbf5a0de6a57a637b39b',
    aad: 'feedfacedeadbeeffeedfacedeadbeefabaddad2',
    plaintext: 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39',
    ciphertext: '5a8def2f0c9e53f1f75d7853659e2a20eeb2b22aafde6419a058ab4f6f746bf40fc0c3b780f244452da3ebf1c5d82cdea2418997200ef82e44ae7e3f',
    tag: 'a44a8266ee1c8eb0c8b5d4cf5ae9f19a' },
];

// SHA: the FIPS 180-2 examples ("abc", the 448-bit message, a million "a") and the empty message
const DIGESTS = {
  'SHA-1': {
    abc: 'a9993e364706816aba3e25717850c26c9cd0d89d',
    empty: 'da39a3ee5e6b4b0d3255bfef95601890afd80709',
    long: '84983e441c3bd26ebaae4aa1f95129e5e54670f1',
    million: '34aa973cd4c4daa4f61eeb2bdbad27316534016f',
  },
  'SHA-256': {
    abc: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    empty: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    long: '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    million: 'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0',
  },
  'SHA-384': {
    abc: 'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
    empty: '38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b',
    long: '3391fdddfc8dc7393707a65b1b4709397cf8b1d162af05abfe8f450de5f36bc6b0455a8520bc4e6f5fe95b1fe3c8452b',
    million: '9d0e1809716474cb086e834e310a4a1ced149e9c00f248527972cec5704c2a5b07b8b3dc38ecc4ebae97ddd87f3d8985',
  },
  'SHA-512': {
    abc: 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
    empty: 'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e',
    long: '204a8fc6dda82f0a0ced7beb8e08a41657c16ef468b228a8279be331a703c33596fd15c13b1b07f9aa1d3bea57789ca031ad85c7a71dd70354ec631238ca3445',
    million: 'e718483d0ce769644e2e42c7bc15b4638e1f98b13b2044285632a803afa973ebde0ff244877ea60a4cb0432ce577c31beb009c5c2c49aa2e4eadb217ad8cc09b',
  },
};

// AES-CTR where the counter's low bits roll over, with an all-zero 128-bit key and two zero
// blocks. Only the low `length` bits of the counter count up; the bits above them stay as they
// were (the 0x01 in the first rows, the 0x01 above bit 64 in the 65-bit row). The 64-bit rows
// cross the boundary between the counter's two 64-bit halves
const CTR_ROLLOVER = [
  { counter: '000000000000000000000000000001ff', length: 8,
    out: 'cf7512278cd5454f819d89ea35bb3862fb56cc09b680b1d07c5a52149e29f07c' },
  { counter: '000000000000000000000000000001ff', length: 16,
    out: 'cf7512278cd5454f819d89ea35bb38625f5ad3c42b9489557bb63bf49ecf5f8a' },
  { counter: '000000000000000000000000000001ff', length: 128,
    out: 'cf7512278cd5454f819d89ea35bb38625f5ad3c42b9489557bb63bf49ecf5f8a' },
  { counter: '0000000000000000ffffffffffffffff', length: 64,
    out: '747cb9267e59fa9e4e615668db0909bc66e94bd4ef8a2c3b884cfa59ca342b2e' },
  { counter: '0000000000000000ffffffffffffffff', length: 65,
    out: '747cb9267e59fa9e4e615668db0909bc788bcd111ecf73d4e78d2e21bef55460' },
  { counter: '0000000000000001ffffffffffffffff', length: 65,
    out: '7add10f24e7245863c677d27e9f0fdb866e94bd4ef8a2c3b884cfa59ca342b2e' },
  { counter: '0000000000000000ffffffffffffffff', length: 128,
    out: '747cb9267e59fa9e4e615668db0909bc788bcd111ecf73d4e78d2e21bef55460' },
  { counter: 'ffffffffffffffffffffffffffffffff', length: 128,
    out: '3f5b8cc9ea855a0afa7347d23e8d664e66e94bd4ef8a2c3b884cfa59ca342b2e' },
  { counter: '00000000000000000000000000000001', length: 1,
    out: '58e2fccefa7e3061367f1d57a4e7455a66e94bd4ef8a2c3b884cfa59ca342b2e' },
];

// The algorithms of the Web Cryptography API that this runtime does not have yet
const NOT_YET = [
  { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
  { name: 'RSA-PSS', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
  { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
  { name: 'ECDSA', namedCurve: 'P-256' },
  { name: 'ECDH', namedCurve: 'P-256' },
  { name: 'Ed25519' },
  { name: 'X25519' },
];

// ---------------------------------------------------------------------------
// The objects
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partObjects(assert) {
  const s = crypto.subtle;
  assert('crypto.subtle 是 SubtleCrypto 的实例', s instanceof SubtleCrypto, true);
  assert('每次读到的是同一个对象', crypto.subtle === s, true);
  assert('subtle 是 Crypto 原型上的只读访问器',
         typeof Object.getOwnPropertyDescriptor(Crypto.prototype, 'subtle')?.get + ',' +
         typeof Object.getOwnPropertyDescriptor(Crypto.prototype, 'subtle')?.set, 'function,undefined');
  assert('toString 的标签', Object.prototype.toString.call(s), '[object SubtleCrypto]');
  // @ts-expect-error the constructor is private
  assert('SubtleCrypto 不能 new', syncError(() => new SubtleCrypto()), 'TypeError');
  // @ts-expect-error the constructor is private
  assert('CryptoKey 不能 new', syncError(() => new CryptoKey()), 'TypeError');
  const methods = ['encrypt', 'decrypt', 'sign', 'verify', 'digest', 'generateKey', 'deriveKey',
                   'deriveBits', 'importKey', 'exportKey', 'wrapKey', 'unwrapKey'];
  assert('12 个方法都在原型上',
         methods.filter((m) => typeof Object.getOwnPropertyDescriptor(SubtleCrypto.prototype, m)?.value === 'function').length, 12);

  // Errors come back as rejections, even for a wrong `this` or missing arguments
  const loose = /** @type {any} */ (s.digest);
  /** @type {any} */
  let pending = null;
  let threw = false;
  try { pending = loose.call({}, 'SHA-256', new Uint8Array(1)); } catch { threw = true; }
  assert('this 不对时不同步抛', threw, false);
  await rejects(assert, 'this 不对：拒绝成 TypeError', () => pending, 'TypeError');
  // @ts-expect-error the data is missing
  await rejects(assert, '少了参数：TypeError', () => s.digest('SHA-256'), 'TypeError');

  // The result arrives later, never on the spot
  let settled = false;
  const later = s.digest('SHA-256', new Uint8Array(1)).then(() => { settled = true; });
  assert('当场还没兑现', settled, false);
  await later;
  assert('之后兑现了', settled, true);
}

// ---------------------------------------------------------------------------
// digest
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partDigest(assert) {
  const s = subtle();
  const long = utf8('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq');
  const million = filled(1000000, 0x61);
  for (const [name, expected] of Object.entries(DIGESTS)) {
    assert(name + '("abc")', hex(await s.digest(name, utf8('abc'))), expected.abc);
    assert(name + '(空)', hex(await s.digest(name, new Uint8Array(0))), expected.empty);
    assert(name + '(448 位的消息)', hex(await s.digest(name, long)), expected.long);
    assert(name + '(一百万个 a)', hex(await s.digest(name, million)), expected.million);
  }
  const abc256 = DIGESTS['SHA-256'].abc;
  const result = await s.digest('SHA-256', utf8('abc'));
  assert('结果是 ArrayBuffer', result instanceof ArrayBuffer, true);
  assert('名字不分大小写', hex(await s.digest('sha-256', utf8('abc'))), abc256);
  assert('写成对象 { name }', hex(await s.digest({ name: 'Sha-256' }, utf8('abc'))), abc256);

  // Every kind of BufferSource; only the bytes the view covers are hashed
  const padded = utf8('xxabcyy');
  assert('ArrayBuffer', hex(await s.digest('SHA-256', bytes('616263').buffer)), abc256);
  assert('Uint8Array 的子视图', hex(await s.digest('SHA-256', padded.subarray(2, 5))), abc256);
  assert('DataView', hex(await s.digest('SHA-256', new DataView(padded.buffer, 2, 3))), abc256);
  assert('Int8Array', hex(await s.digest('SHA-256', new Int8Array(padded.buffer, 2, 3))), abc256);

  // The bytes are copied when the method is called: changing them afterwards changes nothing
  const data = utf8('abc');
  const pending = s.digest('SHA-256', data);
  data[0] = 0x7a;
  assert('调用之后改数据不影响结果', hex(await pending), abc256);

  for (const name of ['SHA-224', 'SHA3-256', 'MD5', 'SHA-512/256']) {
    await rejects(assert, name + '：NotSupportedError', () => s.digest(name, data), 'NotSupportedError');
  }
  await rejects(assert, '名字是数 42：NotSupportedError', () => s.digest(/** @type {any} */ (42), data), 'NotSupportedError');
  // @ts-expect-error name is required
  await rejects(assert, '对象里没有 name：TypeError', () => s.digest({}, data), 'TypeError');
  // @ts-expect-error a string is not a BufferSource
  await rejects(assert, '数据是字符串：TypeError', () => s.digest('SHA-256', 'abc'), 'TypeError');
  // @ts-expect-error a plain array is not a BufferSource
  await rejects(assert, '数据是普通数组：TypeError', () => s.digest('SHA-256', [1, 2, 3]), 'TypeError');
}

// ---------------------------------------------------------------------------
// generateKey and CryptoKey
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partGenerateKey(assert) {
  const s = subtle();
  const key = await s.generateKey({ name: 'aes-gcm', length: 256 }, true, ['decrypt', 'encrypt', 'decrypt']);
  const algorithm = /** @type {AesKeyAlgorithm} */ (key.algorithm);
  assert('生成的是 CryptoKey', key instanceof CryptoKey, true);
  assert('type', key.type, 'secret');
  assert('extractable', key.extractable, true);
  assert('algorithm.name 规范成标准写法', algorithm.name, 'AES-GCM');
  assert('algorithm.length', algorithm.length, 256);
  assert('algorithm 只有 name 和 length', Object.keys(algorithm).join(','), 'name,length');
  assert('usages 去重、按规范的顺序排', key.usages.join(','), 'encrypt,decrypt');
  assert('algorithm 每次读到同一个对象', key.algorithm === key.algorithm, true);
  assert('usages 每次读到同一个数组', key.usages === key.usages, true);
  assert('四个属性在原型上，键上没有自己的属性', Object.keys(key).length, 0);
  assert('toString 的标签', Object.prototype.toString.call(key), '[object CryptoKey]');
  const typeGetter = /** @type {() => unknown} */ (Object.getOwnPropertyDescriptor(CryptoKey.prototype, 'type')?.get);
  assert('拿别的对象读 type：TypeError', syncError(() => typeGetter.call({})), 'TypeError');
  const raw = await s.exportKey('raw', key);
  assert('导出 32 字节', raw.byteLength, 32);
  const other = await s.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
  assert('两次生成的不一样', hex(raw) !== (await exportRaw(other)), true);

  /** @type {[string, number, KeyUsage[]][]} */
  const aes = [['AES-CBC', 128, ['encrypt', 'decrypt']], ['AES-CTR', 192, ['encrypt']],
               ['AES-KW', 256, ['wrapKey', 'unwrapKey']], ['AES-GCM', 128, ['wrapKey']]];
  for (const [name, length, usages] of aes) {
    const k = await s.generateKey({ name, length }, true, usages);
    assert(name + ' ' + length + ' 位：导出 ' + length / 8 + ' 字节', (await s.exportKey('raw', k)).byteLength, length / 8);
  }
  const fixed = await s.generateKey({ name: 'AES-CBC', length: 128 }, false, ['encrypt']);
  assert('不可导出的 extractable', fixed.extractable, false);
  await rejects(assert, '不可导出的导出：InvalidAccessError', () => s.exportKey('raw', fixed), 'InvalidAccessError');
  const truthy = await s.generateKey({ name: 'AES-CBC', length: 128 }, /** @type {any} */ (1), ['encrypt']);
  assert('extractable 照 Boolean() 转换：1 是 true', truthy.extractable, true);

  // HMAC: without a length the key is one block of the hash
  /** @type {[string, number][]} */
  const blocks = [['SHA-1', 512], ['SHA-256', 512], ['SHA-384', 1024], ['SHA-512', 1024]];
  for (const [hash, bits] of blocks) {
    const k = await s.generateKey({ name: 'HMAC', hash }, true, ['sign']);
    assert('HMAC ' + hash + ' 默认 ' + bits + ' 位', /** @type {HmacKeyAlgorithm} */ (k.algorithm).length, bits);
    assert('HMAC ' + hash + ' 导出 ' + bits / 8 + ' 字节', (await s.exportKey('raw', k)).byteLength, bits / 8);
  }
  const hmac = await s.generateKey({ name: 'hmac', hash: { name: 'sha-256' }, length: 256 }, true, ['verify', 'sign']);
  const hmacAlgorithm = /** @type {HmacKeyAlgorithm} */ (hmac.algorithm);
  assert('HMAC 的 algorithm', JSON.stringify(hmacAlgorithm), '{"name":"HMAC","hash":{"name":"SHA-256"},"length":256}');
  assert('HMAC 的 usages', hmac.usages.join(','), 'sign,verify');
  assert('HMAC 256 位导出 32 字节', (await s.exportKey('raw', hmac)).byteLength, 32);

  await rejects(assert, 'AES 长度 100：OperationError', () => s.generateKey({ name: 'AES-GCM', length: 100 }, true, ['encrypt']), 'OperationError');
  await rejects(assert, 'AES 没给长度：TypeError', () => s.generateKey({ name: 'AES-GCM' }, true, ['encrypt']), 'TypeError');
  await rejects(assert, 'AES 长度 -1：TypeError', () => s.generateKey({ name: 'AES-GCM', length: -1 }, true, ['encrypt']), 'TypeError');
  await rejects(assert, 'AES 长度 65536：TypeError', () => s.generateKey({ name: 'AES-GCM', length: 65536 }, true, ['encrypt']), 'TypeError');
  await rejects(assert, 'AES 长度 NaN：TypeError', () => s.generateKey({ name: 'AES-GCM', length: NaN }, true, ['encrypt']), 'TypeError');
  const fromText = await s.generateKey({ name: 'AES-GCM', length: /** @type {any} */ ('128') }, true, ['encrypt']);
  assert('AES 长度 \'128\' 照 Number() 转换', (await s.exportKey('raw', fromText)).byteLength, 16);
  await rejects(assert, 'AES 用途 sign：SyntaxError', () => s.generateKey({ name: 'AES-GCM', length: 128 }, true, ['sign']), 'SyntaxError');
  await rejects(assert, '先查用途、后查长度', () => s.generateKey({ name: 'AES-GCM', length: 100 }, true, ['sign']), 'SyntaxError');
  await rejects(assert, 'AES-KW 用途 encrypt：SyntaxError', () => s.generateKey({ name: 'AES-KW', length: 128 }, true, ['encrypt']), 'SyntaxError');
  await rejects(assert, '用途是空的：SyntaxError', () => s.generateKey({ name: 'AES-GCM', length: 128 }, true, []), 'SyntaxError');
  // @ts-expect-error not a key usage
  await rejects(assert, '不认识的用途：TypeError', () => s.generateKey({ name: 'AES-GCM', length: 128 }, true, ['foo']), 'TypeError');
  // @ts-expect-error a string is not a sequence
  await rejects(assert, '用途写成字符串：TypeError', () => s.generateKey({ name: 'AES-GCM', length: 128 }, true, 'encrypt'), 'TypeError');
  await rejects(assert, 'HMAC 长度 0：OperationError', () => s.generateKey({ name: 'HMAC', hash: 'SHA-256', length: 0 }, true, ['sign']), 'OperationError');
  await rejects(assert, 'HMAC 长度不是 8 的倍数：NotSupportedError', () => s.generateKey({ name: 'HMAC', hash: 'SHA-256', length: 260 }, true, ['sign']), 'NotSupportedError');
  await rejects(assert, 'HMAC 没给 hash：TypeError', () => s.generateKey({ name: 'HMAC' }, true, ['sign']), 'TypeError');
  await rejects(assert, 'HMAC 的 hash 是 SHA-224：NotSupportedError', () => s.generateKey({ name: 'HMAC', hash: 'SHA-224' }, true, ['sign']), 'NotSupportedError');
  await rejects(assert, 'HMAC 用途 encrypt：SyntaxError', () => s.generateKey({ name: 'HMAC', hash: 'SHA-256' }, true, ['encrypt']), 'SyntaxError');
  await rejects(assert, 'HMAC 用途是空的：SyntaxError', () => s.generateKey({ name: 'HMAC', hash: 'SHA-256' }, true, []), 'SyntaxError');
  for (const name of ['PBKDF2', 'HKDF', 'SHA-256', 'Foo']) {
    await rejects(assert, name + ' 不能生成：NotSupportedError', () => s.generateKey(name, false, ['deriveBits']), 'NotSupportedError');
  }
  for (const algorithm of NOT_YET) {
    await rejects(assert, algorithm.name + ' 还没有：NotSupportedError',
                  () => s.generateKey(/** @type {any} */ (algorithm), true, ['sign']), 'NotSupportedError');
  }
}

// ---------------------------------------------------------------------------
// importKey and exportKey
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partImportExport(assert) {
  const s = subtle();
  const k128 = '2b7e151628aed2a6abf7158809cf4f3c';
  const k256 = '603deb1015ca71be2b73aef0857d77811f352c073b6108d72d9810a30914dff4';
  const aes = await rawKey(k128, 'aes-cbc', ['decrypt', 'encrypt']);
  assert('raw 导入、导出原样', await exportRaw(aes), k128);
  assert('导入的 algorithm', JSON.stringify(aes.algorithm), '{"name":"AES-CBC","length":128}');
  const jwk = await s.exportKey('jwk', aes);
  assert('导出 JWK，键按字母顺序', JSON.stringify(jwk),
         '{"alg":"A128CBC","ext":true,"k":"K34VFiiu0qar9xWICc9PPA","key_ops":["encrypt","decrypt"],"kty":"oct"}');
  const back = await s.importKey('jwk', jwk, 'AES-CBC', true, ['encrypt']);
  assert('导出的 JWK 再导入', await exportRaw(back), k128);
  const bare = await s.importKey('jwk', { kty: 'oct', k: 'YD3rEBXKcb4rc67whX13gR81LAc7YQjXLZgQowkU3_Q' }, 'AES-GCM', true, ['encrypt']);
  assert('JWK 只有 kty 和 k', await exportRaw(bare), k256);
  assert('JWK 里 k 用 base64url 的 - 和 _', JSON.stringify(await s.exportKey('jwk', bare)),
         '{"alg":"A256GCM","ext":true,"k":"YD3rEBXKcb4rc67whX13gR81LAc7YQjXLZgQowkU3_Q","key_ops":["encrypt"],"kty":"oct"}');
  const withUse = await s.importKey('jwk', { kty: 'oct', k: 'K34VFiiu0qar9xWICc9PPA', use: 'enc', alg: 'A128KW', key_ops: ['wrapKey', 'unwrapKey', 'encrypt'], ext: true }, 'AES-KW', false, ['wrapKey']);
  assert('JWK 带 use、alg、key_ops', withUse.usages.join(','), 'wrapKey');

  // The bytes are copied when the method is called
  const source = bytes(k128);
  const pending = s.importKey('raw', source, 'AES-GCM', true, ['encrypt']);
  source.fill(0);
  assert('调用之后改数据不影响导入的键', await exportRaw(await pending), k128);

  const jwkBase = { kty: 'oct', k: 'K34VFiiu0qar9xWICc9PPA' };
  /** @type {[string, JsonWebKey, string, KeyUsage[], boolean][]} */
  const badJwk = [
    ['kty 是 RSA', { ...jwkBase, kty: 'RSA' }, 'AES-GCM', ['encrypt'], true],
    ['没有 k', { kty: 'oct' }, 'AES-GCM', ['encrypt'], true],
    ['k 里有 +', { kty: 'oct', k: 'K34VFiiu0qar9xWICc9P+A' }, 'AES-GCM', ['encrypt'], true],
    ['k 的长度不成立', { kty: 'oct', k: 'K34VFiiu0qar9xWICc9PPAA' }, 'AES-GCM', ['encrypt'], true],
    ['k 是 20 字节', { kty: 'oct', k: 'CwsLCwsLCwsLCwsLCwsLCwsLCws' }, 'AES-GCM', ['encrypt'], true],
    ['alg 的长度对不上', { ...jwkBase, alg: 'A256GCM' }, 'AES-GCM', ['encrypt'], true],
    ['alg 的模式对不上', { ...jwkBase, alg: 'A128CBC' }, 'AES-GCM', ['encrypt'], true],
    ['use 是 sig', { ...jwkBase, use: 'sig' }, 'AES-GCM', ['encrypt'], true],
    ['key_ops 里没有要的用途', { ...jwkBase, key_ops: ['encrypt'] }, 'AES-GCM', ['decrypt'], true],
    ['key_ops 有重复', { ...jwkBase, key_ops: ['encrypt', 'encrypt'] }, 'AES-GCM', ['encrypt'], true],
    ['ext 是 false 却要可导出', { ...jwkBase, ext: false }, 'AES-GCM', ['encrypt'], true],
    ['HMAC 的 alg 对不上 hash', { kty: 'oct', k: 'CwsLCwsLCwsLCwsLCwsLCwsLCws', alg: 'HS384' }, 'HMAC', ['sign'], true],
    ['HMAC 的 use 是 enc', { kty: 'oct', k: 'CwsLCwsLCwsLCwsLCwsLCwsLCws', use: 'enc' }, 'HMAC', ['sign'], true],
  ];
  for (const [label, data, name, usages, extractable] of badJwk) {
    const algorithm = name === 'HMAC' ? { name, hash: 'SHA-256' } : name;
    await rejects(assert, 'JWK ' + label + '：DataError', () => s.importKey('jwk', data, algorithm, extractable, usages), 'DataError');
  }
  const noExt = await s.importKey('jwk', { ...jwkBase, ext: false }, 'AES-GCM', false, ['encrypt']);
  assert('ext 是 false、不要可导出：可以', noExt.extractable, false);
  await rejects(assert, 'raw 20 字节：DataError', () => rawKey('00'.repeat(20), 'AES-GCM', ['encrypt']), 'DataError');
  await rejects(assert, 'raw 0 字节：DataError', () => rawKey('', 'AES-GCM', ['encrypt']), 'DataError');
  await rejects(assert, 'AES 用途 sign：SyntaxError', () => rawKey(k128, 'AES-GCM', ['sign']), 'SyntaxError');
  await rejects(assert, 'AES 用途是空的：SyntaxError', () => rawKey(k128, 'AES-GCM', []), 'SyntaxError');
  // @ts-expect-error key_ops must be an array
  await rejects(assert, 'key_ops 写成字符串：TypeError', () => s.importKey('jwk', { ...jwkBase, key_ops: 'encrypt' }, 'AES-GCM', true, ['encrypt']), 'TypeError');
  // @ts-expect-error jwk takes a JsonWebKey
  await rejects(assert, 'jwk 格式给了字节：TypeError', () => s.importKey('jwk', bytes(k128), 'AES-GCM', true, ['encrypt']), 'TypeError');
  // @ts-expect-error raw takes bytes
  await rejects(assert, 'raw 格式给了对象：TypeError', () => s.importKey('raw', jwkBase, 'AES-GCM', true, ['encrypt']), 'TypeError');
  // @ts-expect-error not a key format
  await rejects(assert, '不认识的格式：TypeError', () => s.importKey('pem', bytes(k128), 'AES-GCM', true, ['encrypt']), 'TypeError');
  for (const format of /** @type {const} */ (['spki', 'pkcs8'])) {
    await rejects(assert, 'AES 用 ' + format + '：NotSupportedError', () => s.importKey(format, bytes(k128), 'AES-GCM', true, ['encrypt']), 'NotSupportedError');
    await rejects(assert, 'HMAC 用 ' + format + '：NotSupportedError', () => s.importKey(format, bytes(k128), { name: 'HMAC', hash: 'SHA-256' }, true, ['sign']), 'NotSupportedError');
  }
  for (const algorithm of NOT_YET) {
    await rejects(assert, '导入 ' + algorithm.name + '：NotSupportedError',
                  () => s.importKey('spki', bytes(k128), /** @type {any} */ (algorithm), true, ['verify']), 'NotSupportedError');
  }

  // HMAC: the length is the key's length in bits
  const hmacHex = '0b'.repeat(20);
  const hmac = await rawKey(hmacHex, { name: 'HMAC', hash: 'SHA-256' }, ['verify', 'sign']);
  assert('HMAC 的 algorithm', JSON.stringify(hmac.algorithm), '{"name":"HMAC","hash":{"name":"SHA-256"},"length":160}');
  assert('HMAC 导出 JWK', JSON.stringify(await s.exportKey('jwk', hmac)),
         '{"alg":"HS256","ext":true,"k":"CwsLCwsLCwsLCwsLCwsLCwsLCws","key_ops":["sign","verify"],"kty":"oct"}');
  /** @type {[string, string][]} */
  const algs = [['SHA-1', 'HS1'], ['SHA-384', 'HS384'], ['SHA-512', 'HS512']];
  for (const [hash, alg] of algs) {
    const k = await rawKey(hmacHex, { name: 'HMAC', hash }, ['sign']);
    assert('HMAC ' + hash + ' 的 JWK alg', (await s.exportKey('jwk', k)).alg, alg);
    const again = await s.importKey('jwk', { kty: 'oct', k: 'CwsLCwsLCwsLCwsLCwsLCwsLCws', alg }, { name: 'HMAC', hash }, true, ['sign']);
    assert('HMAC ' + hash + ' 的 JWK 再导入', await exportRaw(again), hmacHex);
  }
  const sized = await rawKey(hmacHex, { name: 'HMAC', hash: 'SHA-256', length: 160 }, ['sign']);
  assert('HMAC 给了正好的长度', /** @type {HmacKeyAlgorithm} */ (sized.algorithm).length, 160);
  await rejects(assert, 'HMAC 长度 0：DataError', () => rawKey(hmacHex, { name: 'HMAC', hash: 'SHA-256', length: 0 }, ['sign']), 'DataError');
  await rejects(assert, 'HMAC 长度比数据长：DataError', () => rawKey(hmacHex, { name: 'HMAC', hash: 'SHA-256', length: 168 }, ['sign']), 'DataError');
  await rejects(assert, 'HMAC 长度短了一个字节以上：DataError', () => rawKey(hmacHex, { name: 'HMAC', hash: 'SHA-256', length: 152 }, ['sign']), 'DataError');
  await rejects(assert, 'HMAC 长度不是 8 的倍数：NotSupportedError', () => rawKey(hmacHex, { name: 'HMAC', hash: 'SHA-256', length: 156 }, ['sign']), 'NotSupportedError');
  await rejects(assert, 'HMAC 空的键：DataError', () => rawKey('', { name: 'HMAC', hash: 'SHA-256' }, ['sign']), 'DataError');
  await rejects(assert, 'HMAC 用途 decrypt：SyntaxError', () => rawKey(hmacHex, { name: 'HMAC', hash: 'SHA-256' }, ['decrypt']), 'SyntaxError');

  // PBKDF2 and HKDF: raw only, never extractable, and their keys cannot be exported
  for (const name of ['PBKDF2', 'HKDF']) {
    const k = await rawKey('70617373776f7264', name, ['deriveKey', 'deriveBits'], false);
    assert(name + ' 的 algorithm 只有 name', JSON.stringify(k.algorithm), '{"name":"' + name + '"}');
    assert(name + ' 的 usages', k.usages.join(','), 'deriveKey,deriveBits');
    await rejects(assert, name + ' 要可导出：SyntaxError', () => rawKey('70617373776f7264', name, ['deriveBits'], true), 'SyntaxError');
    await rejects(assert, name + ' 用途 encrypt：SyntaxError', () => rawKey('70617373776f7264', name, ['encrypt'], false), 'SyntaxError');
    await rejects(assert, name + ' 用 JWK：NotSupportedError', () => s.importKey('jwk', jwkBase, name, false, ['deriveBits']), 'NotSupportedError');
    await rejects(assert, name + ' 的键不能导出：NotSupportedError', () => s.exportKey('raw', k), 'NotSupportedError');
  }

  await rejects(assert, 'AES 导出成 spki：NotSupportedError', () => s.exportKey('spki', aes), 'NotSupportedError');
  await rejects(assert, 'AES 导出成 pkcs8：NotSupportedError', () => s.exportKey('pkcs8', aes), 'NotSupportedError');
  const locked = await rawKey(k128, 'AES-GCM', ['encrypt'], false);
  await rejects(assert, '不可导出的导出 raw：InvalidAccessError', () => s.exportKey('raw', locked), 'InvalidAccessError');
  await rejects(assert, '不可导出的导出 jwk：InvalidAccessError', () => s.exportKey('jwk', locked), 'InvalidAccessError');
  // @ts-expect-error not a CryptoKey
  await rejects(assert, '导出的不是 CryptoKey：TypeError', () => s.exportKey('raw', {}), 'TypeError');
}

// ---------------------------------------------------------------------------
// AES-CBC
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partAesCbc(assert) {
  const s = subtle();
  for (const v of SP800_38A.filter((x) => x.mode === 'CBC')) {
    const key = await rawKey(v.key, 'AES-CBC', ['encrypt', 'decrypt']);
    const iv = bytes(v.iv);
    const out = new Uint8Array(await s.encrypt({ name: 'AES-CBC', iv }, key, bytes(v.plaintext)));
    assert('CBC-AES' + v.bits + '：加密后多一个填充块', out.length, 80);
    assert('CBC-AES' + v.bits + '：前四块对上 SP 800-38A', hex(out.subarray(0, 64)), v.ciphertext);
    assert('CBC-AES' + v.bits + '：解密回原文', hex(await s.decrypt({ name: 'AES-CBC', iv }, key, out)), v.plaintext);
  }

  // PKCS#7 padding: decrypt just the first block of a message whose last byte we chose
  const key = await rawKey('2b7e151628aed2a6abf7158809cf4f3c', 'AES-CBC', ['encrypt', 'decrypt']);
  const iv = new Uint8Array(16);
  const params = { name: 'AES-CBC', iv };
  /** @param {Uint8Array} plain */
  const firstBlock = async (plain) => new Uint8Array(await s.encrypt(params, key, plain)).subarray(0, 16);
  assert('空的明文加密成 16 字节', (await s.encrypt(params, key, new Uint8Array(0))).byteLength, 16);
  assert('16 字节加密成 32 字节', (await s.encrypt(params, key, filled(16))).byteLength, 32);
  assert('15 字节加密成 16 字节', (await s.encrypt(params, key, filled(15))).byteLength, 16);
  const empty = await s.encrypt(params, key, new Uint8Array(0));
  assert('解密成空的', (await s.decrypt(params, key, empty)).byteLength, 0);
  assert('最后一个字节是 1：去掉 1 个字节',
         hex(await s.decrypt(params, key, await firstBlock(concat(filled(15), bytes('01'))))), '00'.repeat(15));
  assert('整块都是 16：去掉整块',
         (await s.decrypt(params, key, await firstBlock(filled(16, 16)))).byteLength, 0);
  await rejects(assert, '填充是 0：OperationError', async () => s.decrypt(params, key, await firstBlock(filled(16))), 'OperationError');
  await rejects(assert, '填充是 17：OperationError', async () => s.decrypt(params, key, await firstBlock(concat(filled(15), bytes('11')))), 'OperationError');
  await rejects(assert, '填充的字节不一致：OperationError', async () => s.decrypt(params, key, await firstBlock(concat(filled(14), bytes('0102')))), 'OperationError');
  await rejects(assert, '密文 17 字节：OperationError', () => s.decrypt(params, key, filled(17)), 'OperationError');
  await rejects(assert, '密文是空的：OperationError', () => s.decrypt(params, key, new Uint8Array(0)), 'OperationError');
  await rejects(assert, 'iv 15 字节：OperationError', () => s.encrypt({ name: 'AES-CBC', iv: filled(15) }, key, filled(16)), 'OperationError');
  await rejects(assert, 'iv 17 字节：OperationError', () => s.decrypt({ name: 'AES-CBC', iv: filled(17) }, key, filled(16)), 'OperationError');
  await rejects(assert, '没给 iv：TypeError', () => s.encrypt({ name: 'AES-CBC' }, key, filled(16)), 'TypeError');
  const encryptOnly = await rawKey('2b7e151628aed2a6abf7158809cf4f3c', 'AES-CBC', ['encrypt']);
  await rejects(assert, '键没有 decrypt 用途：InvalidAccessError', () => s.decrypt(params, encryptOnly, empty), 'InvalidAccessError');
  await rejects(assert, '算法和键对不上：InvalidAccessError',
                () => s.encrypt({ name: 'AES-GCM', iv: filled(12) }, key, filled(16)), 'InvalidAccessError');
  await rejects(assert, 'HMAC 不能加密：NotSupportedError', () => s.encrypt({ name: 'HMAC' }, key, filled(16)), 'NotSupportedError');

  // Changing the key's algorithm object or usages array changes nothing: they are copies
  const seen = /** @type {any} */ (encryptOnly);
  seen.algorithm.name = 'AES-GCM';
  seen.usages.push('decrypt');
  assert('改了 algorithm 对象照样按 AES-CBC 加密',
         (await s.encrypt(params, encryptOnly, filled(16))).byteLength, 32);
  await rejects(assert, '往 usages 里加了 decrypt 也不能解密', () => s.decrypt(params, encryptOnly, empty), 'InvalidAccessError');
}

// ---------------------------------------------------------------------------
// AES-CTR
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partAesCtr(assert) {
  const s = subtle();
  for (const v of SP800_38A.filter((x) => x.mode === 'CTR')) {
    const key = await rawKey(v.key, 'AES-CTR', ['encrypt', 'decrypt']);
    for (const length of [128, 64]) {
      const params = { name: 'AES-CTR', counter: bytes(v.iv), length };
      assert('CTR-AES' + v.bits + ' 计数 ' + length + ' 位：对上 SP 800-38A',
             hex(await s.encrypt(params, key, bytes(v.plaintext))), v.ciphertext);
    }
    const params = { name: 'AES-CTR', counter: bytes(v.iv), length: 128 };
    assert('CTR-AES' + v.bits + '：解密回原文', hex(await s.decrypt(params, key, bytes(v.ciphertext))), v.plaintext);
    assert('CTR-AES' + v.bits + '：不满一块的 5 字节',
           hex(await s.encrypt(params, key, bytes(v.plaintext).subarray(0, 5))), v.ciphertext.slice(0, 10));
  }
  const zero = await rawKey('00'.repeat(16), 'AES-CTR', ['encrypt']);
  for (const v of CTR_ROLLOVER) {
    assert('计数器 ' + v.counter + ' 只数低 ' + v.length + ' 位',
           hex(await s.encrypt({ name: 'AES-CTR', counter: bytes(v.counter), length: v.length }, zero, filled(32))), v.out);
  }
  const one = bytes('00000000000000000000000000000001');
  await rejects(assert, '计数 1 位、3 块（计数器会重复）：OperationError',
                () => s.encrypt({ name: 'AES-CTR', counter: one, length: 1 }, zero, filled(48)), 'OperationError');
  await rejects(assert, '计数 0 位：OperationError', () => s.encrypt({ name: 'AES-CTR', counter: one, length: 0 }, zero, filled(16)), 'OperationError');
  await rejects(assert, '计数 129 位：OperationError', () => s.encrypt({ name: 'AES-CTR', counter: one, length: 129 }, zero, filled(16)), 'OperationError');
  await rejects(assert, '计数 256 位（不是一个字节）：TypeError', () => s.encrypt({ name: 'AES-CTR', counter: one, length: 256 }, zero, filled(16)), 'TypeError');
  await rejects(assert, '计数器 15 字节：OperationError', () => s.encrypt({ name: 'AES-CTR', counter: filled(15), length: 64 }, zero, filled(16)), 'OperationError');
  await rejects(assert, '没给计数器：TypeError', () => s.encrypt({ name: 'AES-CTR', length: 64 }, zero, filled(16)), 'TypeError');
  await rejects(assert, '没给 length：TypeError', () => s.encrypt({ name: 'AES-CTR', counter: one }, zero, filled(16)), 'TypeError');
}

// ---------------------------------------------------------------------------
// AES-GCM
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partAesGcm(assert) {
  const s = subtle();
  for (const v of GCM_VECTORS) {
    const key = await rawKey(v.key, 'AES-GCM', ['encrypt', 'decrypt']);
    /** @type {AesGcmParams} */
    const params = { name: 'AES-GCM', iv: bytes(v.iv) };
    if (v.aad !== '') params.additionalData = bytes(v.aad);
    if (v.iv.length / 2 < 12) {
      await rejects(assert, 'GCM 第 ' + v.n + ' 组（iv ' + v.iv.length / 2 + ' 字节）：NotSupportedError',
                    () => s.encrypt(params, key, bytes(v.plaintext)), 'NotSupportedError');
      continue;
    }
    const sealed = await s.encrypt(params, key, bytes(v.plaintext));
    assert('GCM 第 ' + v.n + ' 组：密文和 16 字节的认证码', hex(sealed), v.ciphertext + v.tag);
    assert('GCM 第 ' + v.n + ' 组：解密回原文', hex(await s.decrypt(params, key, sealed)), v.plaintext);
  }

  const v = GCM_VECTORS.find((x) => x.n === 4);
  if (!v) throw new Error('GCM 第 4 组不在表里');
  const key = await rawKey(v.key, 'AES-GCM', ['encrypt', 'decrypt']);
  const iv = bytes(v.iv);
  const aad = bytes(v.aad);
  const sealed = new Uint8Array(await s.encrypt({ name: 'AES-GCM', iv, additionalData: aad, tagLength: 128 }, key, bytes(v.plaintext)));
  assert('tagLength 写明 128', hex(sealed), v.ciphertext + v.tag);
  const noAad = await s.encrypt({ name: 'AES-GCM', iv, additionalData: new Uint8Array(0) }, key, filled(16));
  const absent = await s.encrypt({ name: 'AES-GCM', iv }, key, filled(16));
  assert('additionalData 是空的和不给一样', hex(noAad), hex(absent));
  const tampered = sealed.slice();
  tampered[tampered.length - 1] ^= 1;
  await rejects(assert, '认证码改了一位：OperationError', () => s.decrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, tampered), 'OperationError');
  const flipped = sealed.slice();
  flipped[0] ^= 1;
  await rejects(assert, '密文改了一位：OperationError', () => s.decrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, flipped), 'OperationError');
  await rejects(assert, 'additionalData 不对：OperationError', () => s.decrypt({ name: 'AES-GCM', iv }, key, sealed), 'OperationError');
  await rejects(assert, '比认证码还短：OperationError', () => s.decrypt({ name: 'AES-GCM', iv }, key, filled(15)), 'OperationError');
  for (const tagLength of [32, 64, 96, 104, 112, 120]) {
    await rejects(assert, 'tagLength ' + tagLength + '：NotSupportedError',
                  () => s.encrypt({ name: 'AES-GCM', iv, tagLength }, key, filled(16)), 'NotSupportedError');
  }
  await rejects(assert, 'tagLength 100：OperationError', () => s.encrypt({ name: 'AES-GCM', iv, tagLength: 100 }, key, filled(16)), 'OperationError');
  await rejects(assert, 'tagLength 256（不是一个字节）：TypeError', () => s.encrypt({ name: 'AES-GCM', iv, tagLength: 256 }, key, filled(16)), 'TypeError');
  for (const size of [0, 8, 11]) {
    await rejects(assert, 'iv ' + size + ' 字节：NotSupportedError',
                  () => s.encrypt({ name: 'AES-GCM', iv: filled(size) }, key, filled(16)), 'NotSupportedError');
  }
  assert('iv 16 字节可以', (await s.encrypt({ name: 'AES-GCM', iv: filled(16) }, key, filled(16))).byteLength, 32);
  // @ts-expect-error additionalData must be a BufferSource
  await rejects(assert, 'additionalData 是字符串：TypeError', () => s.encrypt({ name: 'AES-GCM', iv, additionalData: 'x' }, key, filled(16)), 'TypeError');
  const twice = await Promise.all([s.encrypt({ name: 'AES-GCM', iv }, key, filled(16)), s.encrypt({ name: 'AES-GCM', iv }, key, filled(16))]);
  assert('同一个 iv 用两次不拦（是调用方的事）', hex(twice[0]), hex(twice[1]));
}

// ---------------------------------------------------------------------------
// HMAC
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partHmac(assert) {
  const s = subtle();
  /** @type {['sha256' | 'sha384' | 'sha512', string][]} */
  const hashes = [['sha256', 'SHA-256'], ['sha384', 'SHA-384'], ['sha512', 'SHA-512']];
  for (const v of HMAC_RFC4231) {
    for (const [field, hash] of hashes) {
      const key = await rawKey(v.key, { name: 'HMAC', hash }, ['sign', 'verify']);
      const mac = hex(await s.sign('HMAC', key, bytes(v.data)));
      const label = 'RFC 4231 第 ' + v.n + ' 组 ' + hash;
      if (v.truncate) {
        assert(label + '：前 ' + v.truncate + ' 字节', mac.slice(0, v.truncate * 2), v[field]);
        assert(label + '：截短的验不过', await s.verify('HMAC', key, bytes(v[field]), bytes(v.data)), false);
      } else {
        assert(label, mac, v[field]);
      }
      assert(label + '：verify', await s.verify('HMAC', key, bytes(mac), bytes(v.data)), true);
    }
  }
  for (const v of HMAC_RFC2202) {
    const key = await rawKey(v.key, { name: 'HMAC', hash: 'SHA-1' }, ['sign', 'verify']);
    assert('RFC 2202 第 ' + v.n + ' 组 SHA-1', hex(await s.sign({ name: 'HMAC' }, key, bytes(v.data))), v.mac);
  }

  const v = HMAC_RFC4231[1];
  const key = await rawKey(v.key, { name: 'HMAC', hash: 'SHA-256' }, ['sign', 'verify']);
  const mac = bytes(v.sha256);
  const changed = mac.slice();
  changed[31] ^= 1;
  assert('改了一位验不过', await s.verify('HMAC', key, changed, bytes(v.data)), false);
  assert('空的签名验不过', await s.verify('HMAC', key, new Uint8Array(0), bytes(v.data)), false);
  assert('数据不对验不过', await s.verify('HMAC', key, mac, utf8('x')), false);
  const signature = mac.slice();
  const pending = s.verify('HMAC', key, signature, bytes(v.data));
  signature.fill(0);
  assert('调用之后改签名不影响结果', await pending, true);
  const short = await s.generateKey({ name: 'HMAC', hash: 'SHA-512', length: 128 }, false, ['sign']);
  assert('128 位的键签出来照样是 64 字节', (await s.sign('HMAC', short, utf8('x'))).byteLength, 64);
  const verifyOnly = await rawKey(v.key, { name: 'HMAC', hash: 'SHA-256' }, ['verify']);
  const signOnly = await rawKey(v.key, { name: 'HMAC', hash: 'SHA-256' }, ['sign']);
  await rejects(assert, '键没有 sign 用途：InvalidAccessError', () => s.sign('HMAC', verifyOnly, utf8('x')), 'InvalidAccessError');
  await rejects(assert, '键没有 verify 用途：InvalidAccessError', () => s.verify('HMAC', signOnly, mac, utf8('x')), 'InvalidAccessError');
  const aes = await rawKey('00'.repeat(16), 'AES-GCM', ['encrypt']);
  await rejects(assert, '拿 AES 的键做 HMAC：InvalidAccessError', () => s.sign('HMAC', aes, utf8('x')), 'InvalidAccessError');
  for (const name of ['AES-GCM', 'ECDSA', 'Ed25519', 'RSASSA-PKCS1-v1_5', 'RSA-PSS']) {
    await rejects(assert, name + ' 签名：NotSupportedError', () => s.sign(name, key, utf8('x')), 'NotSupportedError');
  }
  // @ts-expect-error the signature is required
  await rejects(assert, 'verify 少了数据：TypeError', () => s.verify('HMAC', key, mac), 'TypeError');
}

// ---------------------------------------------------------------------------
// PBKDF2
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partPbkdf2(assert) {
  const s = subtle();
  for (const v of PBKDF2_VECTORS) {
    const key = await rawKey(v.password, 'PBKDF2', ['deriveBits'], false);
    const bits = await s.deriveBits({ name: 'PBKDF2', hash: v.hash, salt: bytes(v.salt), iterations: v.iterations }, key, v.dk.length * 4);
    assert((v.hash === 'SHA-1' ? 'RFC 6070 ' : 'RFC 7914 ') + v.hash + ' ' + v.iterations + ' 次、' + v.dk.length / 2 + ' 字节', hex(bits), v.dk);
  }
  const empty = await rawKey('', 'PBKDF2', ['deriveBits'], false);
  assert('空的密码', hex(await s.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: utf8('salt'), iterations: 2 }, empty, 256)),
         '62384466264daadc4144018c6bd864648272b34da8980d31521ffcce92ae003b');
  const key = await rawKey('70617373776f7264', 'PBKDF2', ['deriveBits'], false);
  assert('空的盐', hex(await s.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(0), iterations: 2 }, key, 256)),
         '8bc2f9167a81cdcfad1235cd9047f1136271c1f978fcfcb35e22dbeafa4634f6');
  const params = { name: 'PBKDF2', hash: 'SHA-256', salt: utf8('salt'), iterations: 1 };
  assert('长度 0 得到空的', (await s.deriveBits(params, key, 0)).byteLength, 0);
  await rejects(assert, '长度 null：OperationError', () => s.deriveBits(params, key, null), 'OperationError');
  await rejects(assert, '不给长度：OperationError', () => s.deriveBits(params, key), 'OperationError');
  await rejects(assert, '长度不是 8 的倍数：OperationError', () => s.deriveBits(params, key, 12), 'OperationError');
  await rejects(assert, '长度 -8：TypeError', () => s.deriveBits(params, key, -8), 'TypeError');
  await rejects(assert, '次数 0：OperationError', () => s.deriveBits({ ...params, iterations: 0 }, key, 256), 'OperationError');
  await rejects(assert, '次数 -1：TypeError', () => s.deriveBits({ ...params, iterations: -1 }, key, 256), 'TypeError');
  await rejects(assert, 'hash 是 SHA-224：NotSupportedError', () => s.deriveBits({ ...params, hash: 'SHA-224' }, key, 256), 'NotSupportedError');
  await rejects(assert, '没给盐：TypeError', () => s.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 1 }, key, 256), 'TypeError');
  const deriveKeyOnly = await rawKey('70617373776f7264', 'PBKDF2', ['deriveKey'], false);
  await rejects(assert, '键没有 deriveBits 用途：InvalidAccessError', () => s.deriveBits(params, deriveKeyOnly, 256), 'InvalidAccessError');
  for (const name of ['ECDH', 'X25519']) {
    await rejects(assert, name + '：NotSupportedError', () => s.deriveBits(/** @type {any} */ ({ name, public: key }), key, 256), 'NotSupportedError');
  }
}

// ---------------------------------------------------------------------------
// HKDF
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partHkdf(assert) {
  const s = subtle();
  for (const v of HKDF_RFC5869) {
    const key = await rawKey(v.ikm, 'HKDF', ['deriveBits'], false);
    const bits = await s.deriveBits({ name: 'HKDF', hash: v.hash, salt: bytes(v.salt), info: bytes(v.info) }, key, v.length * 8);
    assert('RFC 5869 第 ' + v.n + ' 组 ' + v.hash, hex(bits), v.okm);
  }
  const empty = await rawKey('', 'HKDF', ['deriveBits'], false);
  assert('空的输入和盐', hex(await s.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new Uint8Array(0) }, empty, 256)),
         'eb70f01dede9afafa449eee1b1286504e1f62388b3f7dd4f956697b0e828fe18');
  const key = await rawKey('0b'.repeat(22), 'HKDF', ['deriveBits'], false);
  const params = { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new Uint8Array(0) };
  assert('最长 255 × 32 字节', (await s.deriveBits(params, key, 255 * 32 * 8)).byteLength, 8160);
  await rejects(assert, '再长一个字节：OperationError', () => s.deriveBits(params, key, 255 * 32 * 8 + 8), 'OperationError');
  assert('长度 0 得到空的', (await s.deriveBits(params, key, 0)).byteLength, 0);
  await rejects(assert, '长度 null：OperationError', () => s.deriveBits(params, key, null), 'OperationError');
  await rejects(assert, '长度不是 8 的倍数：OperationError', () => s.deriveBits(params, key, 4), 'OperationError');
  await rejects(assert, '没给 info：TypeError', () => s.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0) }, key, 256), 'TypeError');
  await rejects(assert, '没给盐：TypeError', () => s.deriveBits({ name: 'HKDF', hash: 'SHA-256', info: new Uint8Array(0) }, key, 256), 'TypeError');
  const pbkdf2 = await rawKey('00', 'PBKDF2', ['deriveBits'], false);
  await rejects(assert, '拿 PBKDF2 的键做 HKDF：InvalidAccessError', () => s.deriveBits(params, pbkdf2, 256), 'InvalidAccessError');
}

// ---------------------------------------------------------------------------
// deriveKey
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partDeriveKey(assert) {
  const s = subtle();
  const password = await rawKey('70617373776f7264', 'PBKDF2', ['deriveKey', 'deriveBits'], false);
  const pbkdf2 = { name: 'PBKDF2', hash: 'SHA-256', salt: utf8('salt'), iterations: 1000 };
  const aes = await s.deriveKey(pbkdf2, password, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  assert('PBKDF2 推出 AES-GCM 256 位', JSON.stringify(aes.algorithm), '{"name":"AES-GCM","length":256}');
  assert('和 deriveBits 的前 256 位一样', await exportRaw(aes), hex(await s.deriveBits(pbkdf2, password, 256)));

  const ikm = await rawKey('0b'.repeat(22), 'HKDF', ['deriveKey', 'deriveBits'], false);
  const hkdf = { name: 'HKDF', hash: 'SHA-256', salt: utf8('salt'), info: utf8('info') };
  const hmac = await s.deriveKey(hkdf, ikm, { name: 'HMAC', hash: 'SHA-256' }, true, ['sign']);
  assert('HKDF 推出 HMAC，长度是一个块', /** @type {HmacKeyAlgorithm} */ (hmac.algorithm).length, 512);
  assert('和 deriveBits 512 位一样', await exportRaw(hmac), hex(await s.deriveBits(hkdf, ikm, 512)));
  const hmac256 = await s.deriveKey(hkdf, ikm, { name: 'HMAC', hash: 'SHA-256', length: 256 }, true, ['sign']);
  assert('HMAC 写明 256 位', await exportRaw(hmac256), hex(await s.deriveBits(hkdf, ikm, 256)));
  const kw = await s.deriveKey(hkdf, ikm, { name: 'AES-KW', length: 128 }, false, ['wrapKey']);
  assert('推出 AES-KW', kw.usages.join(','), 'wrapKey');

  await rejects(assert, '推出 HKDF 的键（长度没有定）：OperationError', () => s.deriveKey(hkdf, ikm, 'HKDF', false, ['deriveBits']), 'OperationError');
  await rejects(assert, '推出 PBKDF2 的键：OperationError', () => s.deriveKey(pbkdf2, password, 'PBKDF2', false, ['deriveBits']), 'OperationError');
  await rejects(assert, 'AES 长度 100：OperationError', () => s.deriveKey(hkdf, ikm, { name: 'AES-GCM', length: 100 }, true, ['encrypt']), 'OperationError');
  await rejects(assert, 'HMAC 长度 0：TypeError', () => s.deriveKey(hkdf, ikm, { name: 'HMAC', hash: 'SHA-256', length: 0 }, true, ['sign']), 'TypeError');
  await rejects(assert, '用途是空的：SyntaxError', () => s.deriveKey(hkdf, ikm, { name: 'AES-GCM', length: 128 }, true, []), 'SyntaxError');
  await rejects(assert, 'AES 用途 sign：SyntaxError', () => s.deriveKey(hkdf, ikm, { name: 'AES-GCM', length: 128 }, true, ['sign']), 'SyntaxError');
  const bitsOnly = await rawKey('0b'.repeat(22), 'HKDF', ['deriveBits'], false);
  await rejects(assert, '键没有 deriveKey 用途：InvalidAccessError', () => s.deriveKey(hkdf, bitsOnly, { name: 'AES-GCM', length: 128 }, true, ['encrypt']), 'InvalidAccessError');
  await rejects(assert, '推出 RSA-OAEP：NotSupportedError', () => s.deriveKey(hkdf, ikm, 'RSA-OAEP', true, ['encrypt']), 'NotSupportedError');
  await rejects(assert, '用 ECDH 推：NotSupportedError', () => s.deriveKey(/** @type {any} */ ({ name: 'ECDH', public: ikm }), ikm, { name: 'AES-GCM', length: 128 }, true, ['encrypt']), 'NotSupportedError');
}

// ---------------------------------------------------------------------------
// wrapKey and unwrapKey
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partWrap(assert) {
  const s = subtle();
  for (const v of AES_KW_RFC3394) {
    const kek = await rawKey(v.kek, 'AES-KW', ['wrapKey', 'unwrapKey']);
    const key = await rawKey(v.keyData, 'AES-GCM', ['encrypt']);
    const label = 'RFC 3394 ' + v.n;
    assert(label + '：包起来', hex(await s.wrapKey('raw', key, kek, 'AES-KW')), v.wrapped);
    const back = await s.unwrapKey('raw', bytes(v.wrapped), kek, 'AES-KW', 'AES-GCM', true, ['encrypt']);
    assert(label + '：拆开', await exportRaw(back), v.keyData);
  }
  const v = AES_KW_RFC3394[0];
  const kek = await rawKey(v.kek, 'AES-KW', ['wrapKey', 'unwrapKey']);
  const tampered = bytes(v.wrapped);
  tampered[0] ^= 1;
  await rejects(assert, '包好的改了一位：OperationError', () => s.unwrapKey('raw', tampered, kek, 'AES-KW', 'AES-GCM', true, ['encrypt']), 'OperationError');
  const otherKek = await rawKey('00'.repeat(16), 'AES-KW', ['unwrapKey']);
  await rejects(assert, 'KEK 不对：OperationError', () => s.unwrapKey('raw', bytes(v.wrapped), otherKek, 'AES-KW', 'AES-GCM', true, ['encrypt']), 'OperationError');
  await rejects(assert, '拆 16 字节：OperationError', () => s.unwrapKey('raw', filled(16), kek, 'AES-KW', 'AES-GCM', true, ['encrypt']), 'OperationError');
  await rejects(assert, '拆 28 字节（不是 8 的倍数）：OperationError', () => s.unwrapKey('raw', filled(28), kek, 'AES-KW', 'AES-GCM', true, ['encrypt']), 'OperationError');
  const hmac20 = await rawKey('0b'.repeat(20), { name: 'HMAC', hash: 'SHA-256' }, ['sign']);
  await rejects(assert, '包 20 字节的键（不是 8 的倍数）：OperationError', () => s.wrapKey('raw', hmac20, kek, 'AES-KW'), 'OperationError');
  const hmac8 = await rawKey('0b'.repeat(8), { name: 'HMAC', hash: 'SHA-256' }, ['sign']);
  await rejects(assert, '包 8 字节的键：OperationError', () => s.wrapKey('raw', hmac8, kek, 'AES-KW'), 'OperationError');
  const unwrapOnly = await rawKey(v.kek, 'AES-KW', ['unwrapKey']);
  const wrapOnly = await rawKey(v.kek, 'AES-KW', ['wrapKey']);
  const key = await rawKey(v.keyData, 'AES-GCM', ['encrypt']);
  await rejects(assert, 'KEK 没有 wrapKey 用途：InvalidAccessError', () => s.wrapKey('raw', key, unwrapOnly, 'AES-KW'), 'InvalidAccessError');
  await rejects(assert, 'KEK 没有 unwrapKey 用途：InvalidAccessError', () => s.unwrapKey('raw', bytes(v.wrapped), wrapOnly, 'AES-KW', 'AES-GCM', true, ['encrypt']), 'InvalidAccessError');
  const locked = await rawKey(v.keyData, 'AES-GCM', ['encrypt'], false);
  await rejects(assert, '包不可导出的键：InvalidAccessError', () => s.wrapKey('raw', locked, kek, 'AES-KW'), 'InvalidAccessError');
  const pbkdf2 = await rawKey('00', 'PBKDF2', ['deriveBits'], false);
  await rejects(assert, '包 PBKDF2 的键：NotSupportedError', () => s.wrapKey('raw', pbkdf2, kek, 'AES-KW'), 'NotSupportedError');
  await rejects(assert, '用 HMAC 包：NotSupportedError', () => s.wrapKey('raw', key, kek, { name: 'HMAC' }), 'NotSupportedError');
  await rejects(assert, '包成 spki：NotSupportedError', () => s.wrapKey('spki', key, kek, 'AES-KW'), 'NotSupportedError');
  const derived = await s.unwrapKey('raw', bytes(v.wrapped), kek, 'AES-KW', 'HKDF', false, ['deriveBits']);
  assert('拆成 HKDF 的键', JSON.stringify(derived.algorithm), '{"name":"HKDF"}');

  // JWK, wrapped with AES-GCM (AES-KW needs a multiple of 8 bytes, which JSON text usually is not)
  const gcmHex = '00'.repeat(32);
  const gcm = await rawKey(gcmHex, 'AES-GCM', ['wrapKey', 'unwrapKey']);
  const gcmDecrypt = await rawKey(gcmHex, 'AES-GCM', ['decrypt', 'encrypt']);
  const iv = filled(12, 1);
  const hmac = await rawKey(HMAC_RFC4231[1].key, { name: 'HMAC', hash: 'SHA-256' }, ['sign', 'verify']);
  const wrapped = await s.wrapKey('jwk', hmac, gcm, { name: 'AES-GCM', iv });
  const text = new TextDecoder().decode(await s.decrypt({ name: 'AES-GCM', iv }, gcmDecrypt, wrapped));
  assert('包起来的是 JWK 的 JSON 文本', text, JSON.stringify(await s.exportKey('jwk', hmac)));
  const unwrapped = await s.unwrapKey('jwk', wrapped, gcm, { name: 'AES-GCM', iv }, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  assert('拆开的 JWK 签出一样的结果', hex(await s.sign('HMAC', unwrapped, bytes(HMAC_RFC4231[1].data))), HMAC_RFC4231[1].sha256);
  assert('拆开的不可导出', unwrapped.extractable, false);
  /** @param {string} json */
  const sealedText = async (json) => s.encrypt({ name: 'AES-GCM', iv }, gcmDecrypt, utf8(json));
  await rejects(assert, '拆出来不是 JSON：DataError', async () => s.unwrapKey('jwk', await sealedText('not json'), gcm, { name: 'AES-GCM', iv }, 'AES-GCM', true, ['encrypt']), 'DataError');
  await rejects(assert, '拆出来是数 1：DataError', async () => s.unwrapKey('jwk', await sealedText('1'), gcm, { name: 'AES-GCM', iv }, 'AES-GCM', true, ['encrypt']), 'DataError');
  await rejects(assert, '拆出来没有 kty：DataError', async () => s.unwrapKey('jwk', await sealedText('{"k":"K34VFiiu0qar9xWICc9PPA"}'), gcm, { name: 'AES-GCM', iv }, 'AES-GCM', true, ['encrypt']), 'DataError');
  await rejects(assert, '拆开时用途是空的：SyntaxError', () => s.unwrapKey('jwk', wrapped, gcm, { name: 'AES-GCM', iv }, { name: 'HMAC', hash: 'SHA-256' }, false, []), 'SyntaxError');
}

// ---------------------------------------------------------------------------
// structuredClone
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partClone(assert) {
  const s = subtle();
  const key = await rawKey('2b7e151628aed2a6abf7158809cf4f3c', 'AES-GCM', ['encrypt', 'decrypt'], false);
  const copy = structuredClone(key);
  assert('拷出来的是另一个 CryptoKey', copy !== key && copy instanceof CryptoKey, true);
  assert('属性一样', [copy.type, copy.extractable, JSON.stringify(copy.algorithm), copy.usages.join(',')].join(' '),
         'secret false {"name":"AES-GCM","length":128} encrypt,decrypt');
  assert('algorithm 是另一个对象', copy.algorithm !== key.algorithm, true);
  const iv = filled(12);
  const sealed = await s.encrypt({ name: 'AES-GCM', iv }, key, utf8('hello'));
  assert('拷出来的键能解原来的键加密的', new TextDecoder().decode(await s.decrypt({ name: 'AES-GCM', iv }, copy, sealed)), 'hello');
  await rejects(assert, '拷出来的照样不可导出：InvalidAccessError', () => s.exportKey('raw', copy), 'InvalidAccessError');
  const pair = structuredClone({ a: key, b: key });
  assert('同一个键在一次拷贝里还是同一个', pair.a === pair.b, true);
  const hmac = await rawKey('0b'.repeat(20), { name: 'HMAC', hash: 'SHA-384' }, ['sign']);
  const hmacCopy = structuredClone([hmac])[0];
  assert('HMAC 的键拷过去 hash 还在', JSON.stringify(hmacCopy.algorithm), '{"name":"HMAC","hash":{"name":"SHA-384"},"length":160}');
  assert('HMAC 的键拷过去签出一样的', hex(await s.sign('HMAC', hmacCopy, utf8('x'))), hex(await s.sign('HMAC', hmac, utf8('x'))));
  assert('SubtleCrypto 拷不了', syncError(() => structuredClone(s)), 'DataCloneError');
  assert('Crypto 拷不了', syncError(() => structuredClone(crypto)), 'DataCloneError');
}

// ---------------------------------------------------------------------------
// The work is done in the background
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partBackground(assert) {
  const s = subtle();
  // Several at once all come back right
  const all = await Promise.all(Object.keys(DIGESTS).map((name) => s.digest(name, utf8('abc'))));
  assert('四个摘要一起做', all.map(hex).join(','), Object.values(DIGESTS).map((d) => d.abc).join(','));

  // A long PBKDF2 (600 000 iterations, what OWASP recommends for HMAC-SHA-256) runs off the main
  // thread: a 10 ms timer keeps ticking meanwhile. On the main thread the longest gap would be about
  // as long as the whole derivation
  const key = await rawKey('70617373776f7264', 'PBKDF2', ['deriveBits'], false);
  let last = performance.now();
  let longest = 0;
  let ticks = 0;
  const timer = setInterval(() => {
    const now = performance.now();
    longest = Math.max(longest, now - last);
    last = now;
    ticks++;
  }, 10);
  const start = performance.now();
  const bits = await s.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: utf8('salt'), iterations: 600000 }, key, 256);
  const took = performance.now() - start;
  clearInterval(timer);
  longest = Math.max(longest, performance.now() - last);
  assert('60 万次的结果', hex(bits), '669cfe52482116fda1aa2cbe409b2f56c8e4563752b7a28f6eaab614ee005178');
  assert('推导期间定时器照常走（最长的间隔不到总时长的一半）', longest < took / 2, true);
  console.log('  实测：PBKDF2 60 万次用了 ' + took.toFixed(0) + ' ms，其间定时器走了 ' + ticks +
              ' 次，最长间隔 ' + longest.toFixed(0) + ' ms');
}
