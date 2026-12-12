// Copied from acceptance/src/steps/crypto-subtle-okp.js, unchanged.
//
// crypto.subtle Secure Curves: Ed25519 and X25519, with raw, spki, pkcs8 and jwk key formats.
// The same file is copied to acceptance-android, and both platforms must produce identical results.

/** @param {import("../main.js").StepContext} ctx */
export async function stepCryptoSubtleOkp(ctx) {
  const { assert } = ctx;
  console.log('--- crypto.subtle (OKP: Ed25519 / X25519) ---');

  /** @param {string} name @param {() => Promise<void>} body */
  const part = async (name, body) => {
    console.log('  -- ' + name + ' --');
    try {
      await body();
    } catch (err) {
      assert('part "' + name + '" completed',
             err instanceof Error ? err.name + ': ' + err.message : String(err), 'completed');
    }
  };

  await part('Ed25519', () => partEd25519(assert));
  await part('X25519', () => partX25519(assert));
  await part('OKP formats and errors', () => partOkpErrors(assert));
  await part('OKP structuredClone and background concurrency', () => partOkpCloneAndBackground(assert));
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

/** @param {Assert} assert @param {string} name @param {() => Promise<unknown>} run @param {string} expectedName */
async function rejects(assert, name, run, expectedName) {
  let caught = null;
  try {
    await run();
  } catch (err) {
    caught = err;
  }
  assert(name, caught instanceof Error ? caught.name : 'did not reject', expectedName);
}

// ---------------------------------------------------------------------------
// Known-answer vectors (RFC 8032 Section 7.1 & RFC 7748 Section 6.1)
// ---------------------------------------------------------------------------

const ED_SPKI_PREFIX = '302a300506032b6570032100';
const ED_PKCS8_PREFIX = '302e020100300506032b657004220420';
const X_SPKI_PREFIX = '302a300506032b656e032100';
const X_PKCS8_PREFIX = '302e020100300506032b656e04220420';

const ED25519_VECTORS = [
  {
    name: 'RFC 8032 TV1 (empty)',
    seed: '9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60',
    pub: 'd75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a',
    msg: '',
    sig: 'e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b',
    x: '11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo',
    d: 'nWGxne_9WmC6hEr0kuwsxERJxWl7MmkZcDusAxyuf2A',
  },
  {
    name: 'RFC 8032 TV2 (0x72)',
    seed: '4ccd089b28ff96da9db6c346ec114e0f5b8a319f35aba624da8cf6ed4fb8a6fb',
    pub: '3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c',
    msg: '72',
    sig: '92a009a9f0d4cab8720e820b5f642540a2b27b5416503f8fb3762223ebdb69da085ac1e43e15996e458f3613d0f11d8c387b2eaeb4302aeeb00d291612bb0c00',
    x: 'PUAXw-hDiVqStwqnTRt-vJyYLM8uxJaMwM1V8Sr0Zgw',
    d: 'TM0Imyj_ltqdtsNG7BFOD1uKMZ81q6Yk2oz27U-4pvs',
  },
  {
    name: 'RFC 8032 TV3 (0xaf82)',
    seed: 'c5aa8df43f9f837bedb7442f31dcb7b166d38535076f094b85ce3a2e0b4458f7',
    pub: 'fc51cd8e6218a1a38da47ed00230f0580816ed13ba3303ac5deb911548908025',
    msg: 'af82',
    sig: '6291d657deec24024827e69c3abe01a30ce548a284743a445e3680d7db5ac3ac18ff9b538d16f290ae67f760984dc6594a7c15e9716ed28dc027beceea1ec40a',
    x: '_FHNjmIYoaONpH7QAjDwWAgW7RO6MwOsXeuRFUiQgCU',
    d: 'xaqN9D-fg3vtt0QvMdy3sWbThTUHbwlLhc46LgtEWPc',
  },
];

const X25519_A_PRIV = '77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a';
const X25519_A_PUB = '8520f0098930a754748b7ddcb43ef75a0dbf3a0d26381af4eba4a98eaa9b4e6a';
const X25519_A_D = 'dwdtCnMYpX08FsFyUbJmRd9ML4frwJkqsXf7pR25LCo';
const X25519_A_X = 'hSDwCYkwp1R0i33ctD73Wg2_Og0mOBr066SpjqqbTmo';
const X25519_B_PRIV = '5dab087e624a8a4b79e17f8b83800ee66f3bb1292618b6fd1c2f8b27ff88e0eb';
const X25519_B_PUB = 'de9edb7d7b7dc1b4d35b61c2ece435373f8343c85b78674dadfc7e146f882b4f';
const X25519_B_X = '3p7bfXt9wbTTW2HC7OQ1Nz-DQ8hbeGdNrfx-FG-IK08';
const X25519_SHARED = '4a5d9d5ba4ce2de1728e3bf480350f25e07e21c947d19e3376f09b3c1e161742';

// ---------------------------------------------------------------------------
// Ed25519
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partEd25519(assert) {
  const s = crypto.subtle;
  const kp = /** @type {CryptoKeyPair} */ (await s.generateKey('Ed25519', true, ['verify', 'sign']));
  assert('Ed25519 generateKey returns CryptoKeyPair',
         kp.publicKey instanceof CryptoKey && kp.privateKey instanceof CryptoKey &&
         kp.publicKey.type === 'public' && kp.privateKey.type === 'private', true);
  assert('Ed25519 extractable and usages',
         kp.publicKey.extractable + ':' + kp.privateKey.extractable + ':' +
         kp.publicKey.usages.join(',') + '|' + kp.privateKey.usages.join(','),
         'true:true:verify|sign');
  assert('Ed25519 algorithm object',
         JSON.stringify(kp.publicKey.algorithm) + '|' + JSON.stringify(kp.privateKey.algorithm),
         '{"name":"Ed25519"}|{"name":"Ed25519"}');

  // Case-insensitive algorithm name and object form
  const kpLower = /** @type {CryptoKeyPair} */ (await s.generateKey({ name: 'ed25519' }, false, ['sign']));
  assert('Ed25519 case-insensitive + sign-only public usages empty',
         kpLower.publicKey.algorithm.name + ':' + kpLower.publicKey.extractable + ':' +
         kpLower.privateKey.extractable + ':' + kpLower.publicKey.usages.length + ':' +
         kpLower.privateKey.usages.join(','),
         'Ed25519:true:false:0:sign');

  // Sign & verify roundtrip (empty and non-empty, views, mutation safety)
  const msg = utf8('hello Ed25519');
  const sig = await s.sign({ name: 'ed25519' }, kp.privateKey, msg);
  assert('Ed25519 signature is 64-byte ArrayBuffer',
         sig instanceof ArrayBuffer && sig.byteLength === 64, true);
  assert('Ed25519 verify valid signature', await s.verify('Ed25519', kp.publicKey, sig, msg), true);

  const emptySig = await s.sign('Ed25519', kp.privateKey, new Uint8Array(0));
  assert('Ed25519 empty message sign/verify',
         emptySig.byteLength === 64 &&
         await s.verify('Ed25519', kp.publicKey, emptySig, new Uint8Array(0)), true);

  const badSig = new Uint8Array(sig);
  badSig[0] ^= 1;
  assert('Ed25519 tampered signature returns false',
         await s.verify('Ed25519', kp.publicKey, badSig, msg), false);
  assert('Ed25519 short signature (63B) returns false',
         await s.verify('Ed25519', kp.publicKey, badSig.subarray(1), msg), false);
  assert('Ed25519 empty signature returns false',
         await s.verify('Ed25519', kp.publicKey, new Uint8Array(0), msg), false);
  assert('Ed25519 tampered message returns false',
         await s.verify('Ed25519', kp.publicKey, sig, utf8('hello Ed25518')), false);
  const kpOther = /** @type {CryptoKeyPair} */ (await s.generateKey('Ed25519', true, ['sign', 'verify']));
  assert('Ed25519 wrong public key returns false',
         await s.verify('Ed25519', kpOther.publicKey, sig, msg), false);

  // Buffer copy at call time
  const mutMsg = utf8('copy-ed25519');
  const signPending = s.sign('Ed25519', kp.privateKey, mutMsg);
  mutMsg.fill(0);
  const mutSig = new Uint8Array(await signPending);
  const verifyPending = s.verify('Ed25519', kp.publicKey, mutSig, utf8('copy-ed25519'));
  mutSig.fill(0);
  assert('Ed25519 sign/verify copies input buffers at call time', await verifyPending, true);

  // Known-answer vectors (RFC 8032) & all key formats
  for (const v of ED25519_VECTORS) {
    const spkiHex = ED_SPKI_PREFIX + v.pub;
    const pkcs8Hex = ED_PKCS8_PREFIX + v.seed;
    const pubRaw = await s.importKey('raw', bytes(v.pub), 'Ed25519', true, ['verify']);
    const pubSpki = await s.importKey('spki', bytes(spkiHex), 'Ed25519', true, ['verify']);
    const pubEmptyUsages = await s.importKey('spki', bytes(spkiHex), 'Ed25519', true, []);
    const priv = await s.importKey('pkcs8', bytes(pkcs8Hex), 'Ed25519', true, ['sign']);

    assert(v.name + ' empty usages allowed on public key', pubEmptyUsages.usages.length, 0);

    const signed = await s.sign('Ed25519', priv, bytes(v.msg));
    assert(v.name + ' sign verifies against RFC 8032 public key',
           signed.byteLength === 64 && await s.verify('Ed25519', pubRaw, signed, bytes(v.msg)), true);
    assert(v.name + ' verify raw', await s.verify('Ed25519', pubRaw, bytes(v.sig), bytes(v.msg)), true);
    assert(v.name + ' verify spki', await s.verify('Ed25519', pubSpki, bytes(v.sig), bytes(v.msg)), true);
    assert(v.name + ' export raw/spki/pkcs8',
           hex(await s.exportKey('raw', pubSpki)) === v.pub &&
           hex(await s.exportKey('spki', pubRaw)) === spkiHex &&
           hex(await s.exportKey('pkcs8', priv)) === pkcs8Hex, true);

    const pubJwk = await s.exportKey('jwk', pubRaw);
    const privJwk = await s.exportKey('jwk', priv);
    assert(v.name + ' JWK export fields',
           pubJwk.kty + ':' + pubJwk.crv + ':' + pubJwk.x + ':' + String(pubJwk.d) + ':' +
           String(pubJwk.alg) + '|' + privJwk.d + ':' + privJwk.x,
           'OKP:Ed25519:' + v.x + ':undefined:undefined|' + v.d + ':' + v.x);

    const pubFromJwk = await s.importKey('jwk', pubJwk, 'Ed25519', true, ['verify']);
    const privFromJwk = await s.importKey('jwk', privJwk, 'Ed25519', true, ['sign']);
    const jwkSig = await s.sign('Ed25519', privFromJwk, bytes(v.msg));
    assert(v.name + ' JWK roundtrip sign/verify',
           jwkSig.byteLength === 64 &&
           await s.verify('Ed25519', pubFromJwk, jwkSig, bytes(v.msg)) &&
           await s.verify('Ed25519', pubFromJwk, bytes(v.sig), bytes(v.msg)), true);
  }

  // PKCS#8 v2 with [1] implicit BIT STRING publicKey (RFC 8410 Section 10.3 style) & v1 with [0] attrs
  const v1 = ED25519_VECTORS[0];
  const v1Pub = await s.importKey('raw', bytes(v1.pub), 'Ed25519', true, ['verify']);
  const pkcs8V2 = bytes('3051020101300506032b657004220420' + v1.seed + '812100' + v1.pub);
  const privV2 = await s.importKey('pkcs8', pkcs8V2, 'Ed25519', true, ['sign']);
  const sigV2 = await s.sign('Ed25519', privV2, bytes(v1.msg));
  assert('Ed25519 PKCS#8 v2 with [1] publicKey signs and exports standard PKCS#8',
         sigV2.byteLength === 64 &&
         await s.verify('Ed25519', v1Pub, sigV2, bytes(v1.msg)) &&
         hex(await s.exportKey('pkcs8', privV2)) === ED_PKCS8_PREFIX + v1.seed, true);
  const pkcs8Attrs = bytes('3030020100300506032b657004220420' + v1.seed + 'a000');
  const privAttrs = await s.importKey('pkcs8', pkcs8Attrs, 'Ed25519', true, ['sign']);
  const sigAttrs = await s.sign('Ed25519', privAttrs, bytes(v1.msg));
  assert('Ed25519 PKCS#8 with [0] attributes imports cleanly',
         sigAttrs.byteLength === 64 && await s.verify('Ed25519', v1Pub, sigAttrs, bytes(v1.msg)), true);

  // JWK with use:'sig' and alg:'EdDSA'
  const jwkWithMeta = await s.importKey(
    'jwk', { kty: 'OKP', crv: 'Ed25519', x: v1.x, use: 'sig', alg: 'EdDSA' },
    'Ed25519', true, ['verify'],
  );
  assert('Ed25519 JWK with use=sig alg=EdDSA verifies',
         await s.verify('Ed25519', jwkWithMeta, bytes(v1.sig), bytes(v1.msg)), true);

  // wrapKey / unwrapKey with AES-KW (48B pkcs8, 32B raw) and AES-GCM (44B spki, jwk)
  const kek = await s.generateKey({ name: 'AES-KW', length: 256 }, false, ['wrapKey', 'unwrapKey']);
  const wrappedPkcs8 = await s.wrapKey('pkcs8', kp.privateKey, kek, 'AES-KW');
  const unwrappedPriv = await s.unwrapKey('pkcs8', wrappedPkcs8, kek, 'AES-KW', 'Ed25519', true, ['sign']);
  const wrapGcm = await s.generateKey({ name: 'AES-GCM', length: 256 }, false, ['wrapKey', 'unwrapKey']);
  const wrapIv = crypto.getRandomValues(new Uint8Array(12));
  const wrappedSpki = await s.wrapKey('spki', kp.publicKey, wrapGcm, { name: 'AES-GCM', iv: wrapIv });
  const unwrappedPub = await s.unwrapKey('spki', wrappedSpki, wrapGcm, { name: 'AES-GCM', iv: wrapIv }, 'Ed25519', true, ['verify']);
  const wrappedJwk = await s.wrapKey('jwk', kp.privateKey, wrapGcm, { name: 'AES-GCM', iv: wrapIv });
  const unwrappedJwk = await s.unwrapKey('jwk', wrappedJwk, wrapGcm, { name: 'AES-GCM', iv: wrapIv }, 'Ed25519', false, ['sign']);
  const sigWrap = await s.sign('Ed25519', unwrappedPriv, utf8('wrapped-ed'));
  const sigWrapJwk = await s.sign('Ed25519', unwrappedJwk, utf8('wrapped-ed'));
  assert('Ed25519 wrapKey/unwrapKey pkcs8/spki/jwk roundtrip',
         await s.verify('Ed25519', unwrappedPub, sigWrap, utf8('wrapped-ed')) &&
         await s.verify('Ed25519', unwrappedPub, sigWrapJwk, utf8('wrapped-ed')) &&
         unwrappedJwk.extractable === false, true);
}

// ---------------------------------------------------------------------------
// X25519
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partX25519(assert) {
  const s = crypto.subtle;
  const kpA = /** @type {CryptoKeyPair} */ (await s.generateKey('X25519', true, ['deriveBits', 'deriveKey']));
  const kpB = /** @type {CryptoKeyPair} */ (await s.generateKey({ name: 'x25519' }, false, ['deriveKey']));
  assert('X25519 generateKey returns CryptoKeyPair',
         kpA.publicKey instanceof CryptoKey && kpA.privateKey instanceof CryptoKey &&
         kpA.publicKey.type === 'public' && kpA.privateKey.type === 'private', true);
  assert('X25519 publicKey usages is empty and extractable is true',
         kpA.publicKey.extractable + ':' + kpA.publicKey.usages.length + ':' +
         kpB.publicKey.extractable + ':' + kpB.publicKey.usages.length + ':' +
         kpB.privateKey.extractable + ':' + kpB.privateKey.usages.join(','),
         'true:0:true:0:false:deriveKey');
  assert('X25519 algorithm object',
         JSON.stringify(kpA.publicKey.algorithm) + '|' + JSON.stringify(kpB.privateKey.algorithm),
         '{"name":"X25519"}|{"name":"X25519"}');

  // Mutual agreement between generated key pairs
  const kpB2 = /** @type {CryptoKeyPair} */ (await s.generateKey('X25519', true, ['deriveBits']));
  const ss1 = hex(await s.deriveBits({ name: 'X25519', public: kpB2.publicKey }, kpA.privateKey, 256));
  const ss2 = hex(await s.deriveBits({ name: 'X25519', public: kpA.publicKey }, kpB2.privateKey, null));
  assert('X25519 generated pairs derive identical 32-byte secret',
         ss1.length === 64 && ss1 === ss2, true);

  // Known-answer test vector (RFC 7748 Section 6.1)
  const aPriv = await s.importKey('pkcs8', bytes(X_PKCS8_PREFIX + X25519_A_PRIV), 'X25519', true, ['deriveBits', 'deriveKey']);
  const aPub = await s.importKey('spki', bytes(X_SPKI_PREFIX + X25519_A_PUB), 'X25519', true, []);
  const bPriv = await s.importKey('pkcs8', bytes(X_PKCS8_PREFIX + X25519_B_PRIV), 'X25519', true, ['deriveBits']);
  const bPub = await s.importKey('raw', bytes(X25519_B_PUB), 'X25519', true, []);

  assert('X25519 RFC 7748 Alice->Bob deriveBits(256)',
         hex(await s.deriveBits({ name: 'X25519', public: bPub }, aPriv, 256)), X25519_SHARED);
  assert('X25519 RFC 7748 Bob->Alice deriveBits(null)',
         hex(await s.deriveBits({ name: 'x25519', public: aPub }, bPriv, null)), X25519_SHARED);
  assert('X25519 deriveBits(undefined) gives 32 bytes',
         hex(await s.deriveBits({ name: 'X25519', public: bPub }, aPriv)), X25519_SHARED);
  assert('X25519 deriveBits(0) gives empty ArrayBuffer',
         (await s.deriveBits({ name: 'X25519', public: bPub }, aPriv, 0)).byteLength, 0);
  assert('X25519 deriveBits(128) gives first 16 bytes',
         hex(await s.deriveBits({ name: 'X25519', public: bPub }, aPriv, 128)), X25519_SHARED.slice(0, 32));
  assert('X25519 deriveBits(12) gives first 2 bytes',
         hex(await s.deriveBits({ name: 'X25519', public: bPub }, aPriv, 12)), X25519_SHARED.slice(0, 4));
  await rejects(assert, 'X25519 deriveBits(264) > 256: OperationError',
                () => s.deriveBits({ name: 'X25519', public: bPub }, aPriv, 264), 'OperationError');

  // deriveKey
  const derivedAes = await s.deriveKey(
    { name: 'X25519', public: bPub }, aPriv, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'],
  );
  assert('X25519 deriveKey AES-GCM-256', hex(await s.exportKey('raw', derivedAes)), X25519_SHARED);
  const derivedHmac = await s.deriveKey(
    { name: 'X25519', public: bPub }, aPriv, { name: 'HMAC', hash: 'SHA-256', length: 128 }, true, ['sign'],
  );
  assert('X25519 deriveKey HMAC-128', hex(await s.exportKey('raw', derivedHmac)), X25519_SHARED.slice(0, 32));

  // Key format exports and JWK roundtrip
  assert('X25519 export raw/spki/pkcs8',
         hex(await s.exportKey('raw', aPub)) === X25519_A_PUB &&
         hex(await s.exportKey('spki', aPub)) === X_SPKI_PREFIX + X25519_A_PUB &&
         hex(await s.exportKey('pkcs8', aPriv)) === X_PKCS8_PREFIX + X25519_A_PRIV, true);

  const aPrivJwk = await s.exportKey('jwk', aPriv);
  const bPubJwk = await s.exportKey('jwk', bPub);
  assert('X25519 JWK export matches RFC 7748',
         aPrivJwk.kty + ':' + aPrivJwk.crv + ':' + aPrivJwk.d + ':' + aPrivJwk.x + ':' + String(aPrivJwk.alg) + '|' +
         bPubJwk.x + ':' + String(bPubJwk.d) + ':' + bPubJwk.key_ops?.length,
         'OKP:X25519:' + X25519_A_D + ':' + X25519_A_X + ':undefined|' + X25519_B_X + ':undefined:0');

  const aPrivBack = await s.importKey('jwk', { ...aPrivJwk, use: 'enc' }, 'X25519', true, ['deriveBits']);
  const bPubBack = await s.importKey('jwk', bPubJwk, 'X25519', true, []);
  assert('X25519 JWK roundtrip deriveBits',
         hex(await s.deriveBits({ name: 'X25519', public: bPubBack }, aPrivBack, 256)), X25519_SHARED);

  // wrapKey / unwrapKey with AES-GCM
  const wrapKey = await s.generateKey({ name: 'AES-GCM', length: 256 }, false, ['wrapKey', 'unwrapKey']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const wrappedPriv = await s.wrapKey('jwk', aPriv, wrapKey, { name: 'AES-GCM', iv });
  const unwrappedPriv = await s.unwrapKey(
    'jwk', wrappedPriv, wrapKey, { name: 'AES-GCM', iv }, 'X25519', true, ['deriveBits'],
  );
  assert('X25519 wrapKey/unwrapKey jwk roundtrip',
         hex(await s.deriveBits({ name: 'X25519', public: bPub }, unwrappedPriv, 256)), X25519_SHARED);

  // All-zero shared secret rejection (RFC 7748 Section 6.1 / Web Crypto Secure Curves)
  const zeroPub = await s.importKey('raw', new Uint8Array(32), 'X25519', true, []);
  await rejects(assert, 'X25519 all-zero public key deriveBits: OperationError',
                () => s.deriveBits({ name: 'X25519', public: zeroPub }, aPriv, 256), 'OperationError');
  await rejects(assert, 'X25519 all-zero public key deriveKey: OperationError',
                () => s.deriveKey({ name: 'X25519', public: zeroPub }, aPriv, { name: 'AES-GCM', length: 128 }, true, ['encrypt']),
                'OperationError');
  const onePubBytes = new Uint8Array(32);
  onePubBytes[0] = 1;
  const onePub = await s.importKey('raw', onePubBytes, 'X25519', true, []);
  await rejects(assert, 'X25519 low-order point (u=1) deriveBits: OperationError',
                () => s.deriveBits({ name: 'X25519', public: onePub }, aPriv, 256), 'OperationError');
  const order8Pub = await s.importKey(
    'raw', bytes('e0eb7a7c3b41b8ae1656e3faf19fc46ada098deb9c32b1fd866205165f49b800'),
    'X25519', true, [],
  );
  await rejects(assert, 'X25519 low-order point (order 8) deriveBits: OperationError',
                () => s.deriveBits({ name: 'X25519', public: order8Pub }, aPriv, 256), 'OperationError');
}

// ---------------------------------------------------------------------------
// Error cases: usages, formats, DER, JWK, cross-algorithm
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partOkpErrors(assert) {
  const s = crypto.subtle;
  const v1 = ED25519_VECTORS[0];
  const edKp = /** @type {CryptoKeyPair} */ (await s.generateKey('Ed25519', false, ['sign', 'verify']));
  const xKp = /** @type {CryptoKeyPair} */ (await s.generateKey('X25519', false, ['deriveKey', 'deriveBits']));

  // Usage checks
  await rejects(assert, 'Ed25519 generateKey empty usages: SyntaxError',
                () => s.generateKey('Ed25519', true, []), 'SyntaxError');
  await rejects(assert, 'Ed25519 generateKey verify-only (empty private usages): SyntaxError',
                () => s.generateKey('Ed25519', true, ['verify']), 'SyntaxError');
  await rejects(assert, 'Ed25519 generateKey encrypt: SyntaxError',
                () => s.generateKey('Ed25519', true, ['encrypt']), 'SyntaxError');
  await rejects(assert, 'Ed25519 importKey raw sign: SyntaxError',
                () => s.importKey('raw', bytes(v1.pub), 'Ed25519', true, ['sign']), 'SyntaxError');
  await rejects(assert, 'Ed25519 importKey pkcs8 verify: SyntaxError',
                () => s.importKey('pkcs8', bytes(ED_PKCS8_PREFIX + v1.seed), 'Ed25519', true, ['verify']), 'SyntaxError');
  await rejects(assert, 'Ed25519 importKey pkcs8 empty usages: SyntaxError',
                () => s.importKey('pkcs8', bytes(ED_PKCS8_PREFIX + v1.seed), 'Ed25519', true, []), 'SyntaxError');

  await rejects(assert, 'X25519 generateKey empty usages: SyntaxError',
                () => s.generateKey('X25519', true, []), 'SyntaxError');
  await rejects(assert, 'X25519 generateKey sign: SyntaxError',
                () => s.generateKey('X25519', true, ['sign']), 'SyntaxError');
  await rejects(assert, 'X25519 importKey raw non-empty usages: SyntaxError',
                () => s.importKey('raw', bytes(X25519_B_PUB), 'X25519', true, ['deriveBits']), 'SyntaxError');
  await rejects(assert, 'X25519 importKey spki non-empty usages: SyntaxError',
                () => s.importKey('spki', bytes(X_SPKI_PREFIX + X25519_A_PUB), 'X25519', true, ['deriveKey']), 'SyntaxError');
  await rejects(assert, 'X25519 importKey jwk pub non-empty usages: SyntaxError',
                () => s.importKey('jwk', { kty: 'OKP', crv: 'X25519', x: X25519_B_X }, 'X25519', true, ['deriveBits']), 'SyntaxError');
  await rejects(assert, 'X25519 importKey pkcs8 sign: SyntaxError',
                () => s.importKey('pkcs8', bytes(X_PKCS8_PREFIX + X25519_A_PRIV), 'X25519', true, ['sign']), 'SyntaxError');
  await rejects(assert, 'X25519 importKey pkcs8 empty usages: SyntaxError',
                () => s.importKey('pkcs8', bytes(X_PKCS8_PREFIX + X25519_A_PRIV), 'X25519', true, []), 'SyntaxError');

  // Export format & extractability errors
  await rejects(assert, 'Ed25519 non-extractable exportKey pkcs8: InvalidAccessError',
                () => s.exportKey('pkcs8', edKp.privateKey), 'InvalidAccessError');
  await rejects(assert, 'Ed25519 exportKey raw private: InvalidAccessError',
                () => s.exportKey('raw', edKp.privateKey), 'InvalidAccessError');
  await rejects(assert, 'Ed25519 exportKey pkcs8 public: InvalidAccessError',
                () => s.exportKey('pkcs8', edKp.publicKey), 'InvalidAccessError');
  await rejects(assert, 'Ed25519 exportKey spki private: InvalidAccessError',
                () => s.exportKey('spki', edKp.privateKey), 'InvalidAccessError');
  await rejects(assert, 'X25519 exportKey raw private: InvalidAccessError',
                () => s.exportKey('raw', xKp.privateKey), 'InvalidAccessError');

  // Invalid raw / SPKI / PKCS#8 bytes -> DataError
  await rejects(assert, 'Ed25519 importKey raw 31B: DataError',
                () => s.importKey('raw', new Uint8Array(31), 'Ed25519', true, ['verify']), 'DataError');
  await rejects(assert, 'X25519 importKey raw 33B: DataError',
                () => s.importKey('raw', new Uint8Array(33), 'X25519', true, []), 'DataError');
  await rejects(assert, 'Ed25519 importKey X25519 SPKI (OID mismatch): DataError',
                () => s.importKey('spki', bytes(X_SPKI_PREFIX + X25519_A_PUB), 'Ed25519', true, ['verify']), 'DataError');
  await rejects(assert, 'X25519 importKey Ed25519 SPKI (OID mismatch): DataError',
                () => s.importKey('spki', bytes(ED_SPKI_PREFIX + v1.pub), 'X25519', true, []), 'DataError');
  await rejects(assert, 'Ed25519 SPKI with NULL parameter: DataError',
                () => s.importKey('spki', bytes('302c300706032b65700500032100' + v1.pub), 'Ed25519', true, ['verify']), 'DataError');
  await rejects(assert, 'Ed25519 SPKI trailing byte: DataError',
                () => s.importKey('spki', bytes(ED_SPKI_PREFIX + v1.pub + '00'), 'Ed25519', true, ['verify']), 'DataError');
  await rejects(assert, 'Ed25519 SPKI non-zero unused bits: DataError',
                () => s.importKey('spki', bytes('302a300506032b6570032101' + v1.pub), 'Ed25519', true, ['verify']), 'DataError');
  await rejects(assert, 'Ed25519 PKCS#8 with X25519 OID: DataError',
                () => s.importKey('pkcs8', bytes(X_PKCS8_PREFIX + X25519_A_PRIV), 'Ed25519', true, ['sign']), 'DataError');
  await rejects(assert, 'Ed25519 PKCS#8 missing inner OCTET STRING: DataError',
                () => s.importKey('pkcs8', bytes('302c020100300506032b65700420' + v1.seed), 'Ed25519', true, ['sign']), 'DataError');
  await rejects(assert, 'Ed25519 PKCS#8 bad version 2: DataError',
                () => s.importKey('pkcs8', bytes('302e020102300506032b657004220420' + v1.seed), 'Ed25519', true, ['sign']), 'DataError');
  await rejects(assert, 'Ed25519 PKCS#8 mismatched [1] publicKey: DataError',
                () => s.importKey('pkcs8', bytes('3051020101300506032b657004220420' + v1.seed + '812100' + '00'.repeat(32)),
                                  'Ed25519', true, ['sign']), 'DataError');

  // JWK errors -> DataError
  await rejects(assert, 'Ed25519 JWK wrong kty: DataError',
                () => s.importKey('jwk', { kty: 'EC', crv: 'Ed25519', x: v1.x }, 'Ed25519', true, ['verify']), 'DataError');
  await rejects(assert, 'Ed25519 JWK wrong crv: DataError',
                () => s.importKey('jwk', { kty: 'OKP', crv: 'X25519', x: v1.x }, 'Ed25519', true, ['verify']), 'DataError');
  await rejects(assert, 'Ed25519 JWK missing x on public key: DataError',
                () => s.importKey('jwk', { kty: 'OKP', crv: 'Ed25519' }, 'Ed25519', true, ['verify']), 'DataError');
  await rejects(assert, 'Ed25519 JWK missing x on private key: DataError',
                () => s.importKey('jwk', { kty: 'OKP', crv: 'Ed25519', d: v1.d }, 'Ed25519', true, ['sign']), 'DataError');
  await rejects(assert, 'Ed25519 JWK mismatched x and d: DataError',
                () => s.importKey('jwk', { kty: 'OKP', crv: 'Ed25519', d: v1.d, x: X25519_A_X }, 'Ed25519', true, ['sign']), 'DataError');
  await rejects(assert, 'X25519 JWK mismatched x and d: DataError',
                () => s.importKey('jwk', { kty: 'OKP', crv: 'X25519', d: X25519_A_D, x: X25519_B_X }, 'X25519', true, ['deriveBits']), 'DataError');
  await rejects(assert, 'Ed25519 JWK wrong x length: DataError',
                () => s.importKey('jwk', { kty: 'OKP', crv: 'Ed25519', x: 'AAAA' }, 'Ed25519', true, ['verify']), 'DataError');
  await rejects(assert, 'Ed25519 JWK wrong use=enc: DataError',
                () => s.importKey('jwk', { kty: 'OKP', crv: 'Ed25519', x: v1.x, use: 'enc' }, 'Ed25519', true, ['verify']), 'DataError');
  await rejects(assert, 'X25519 JWK wrong use=sig: DataError',
                () => s.importKey('jwk', { kty: 'OKP', crv: 'X25519', d: X25519_A_D, x: X25519_A_X, use: 'sig' }, 'X25519', true, ['deriveBits']), 'DataError');
  await rejects(assert, 'Ed25519 JWK ext=false when extractable=true: DataError',
                () => s.importKey('jwk', { kty: 'OKP', crv: 'Ed25519', x: v1.x, ext: false }, 'Ed25519', true, ['verify']), 'DataError');
  await rejects(assert, 'Ed25519 JWK duplicate key_ops: DataError',
                () => s.importKey('jwk', { kty: 'OKP', crv: 'Ed25519', x: v1.x, key_ops: ['verify', 'verify'] }, 'Ed25519', true, ['verify']), 'DataError');

  // Cross-key and operation errors
  await rejects(assert, 'Ed25519 sign with publicKey: InvalidAccessError',
                () => s.sign('Ed25519', edKp.publicKey, utf8('x')), 'InvalidAccessError');
  await rejects(assert, 'Ed25519 verify with privateKey: InvalidAccessError',
                () => s.verify('Ed25519', edKp.privateKey, new Uint8Array(64), utf8('x')), 'InvalidAccessError');
  await rejects(assert, 'Ed25519 sign with X25519 privateKey: InvalidAccessError',
                () => s.sign('Ed25519', xKp.privateKey, utf8('x')), 'InvalidAccessError');
  await rejects(assert, 'X25519 deriveBits with Ed25519 publicKey: InvalidAccessError',
                () => s.deriveBits({ name: 'X25519', public: edKp.publicKey }, xKp.privateKey, 256), 'InvalidAccessError');
  await rejects(assert, 'X25519 deriveBits with X25519 privateKey as peer: InvalidAccessError',
                () => s.deriveBits({ name: 'X25519', public: xKp.privateKey }, xKp.privateKey, 256), 'InvalidAccessError');
  await rejects(assert, 'X25519 deriveBits with X25519 publicKey as baseKey: InvalidAccessError',
                () => s.deriveBits({ name: 'X25519', public: xKp.publicKey }, xKp.publicKey, 256), 'InvalidAccessError');
  await rejects(assert, 'deriveKey targeting X25519: NotSupportedError',
                () => s.deriveKey({ name: 'X25519', public: xKp.publicKey }, xKp.privateKey, 'X25519', true, ['deriveBits']), 'NotSupportedError');
  await rejects(assert, 'encrypt with Ed25519: NotSupportedError',
                () => s.encrypt('Ed25519', edKp.publicKey, utf8('x')), 'NotSupportedError');
}

// ---------------------------------------------------------------------------
// structuredClone & background concurrency
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partOkpCloneAndBackground(assert) {
  const s = crypto.subtle;
  const edKp = /** @type {CryptoKeyPair} */ (await s.generateKey('Ed25519', false, ['sign', 'verify']));
  const xKp = /** @type {CryptoKeyPair} */ (await s.generateKey('X25519', true, ['deriveBits']));

  const edCloned = structuredClone(edKp);
  assert('structuredClone Ed25519 CryptoKeyPair creates distinct CryptoKeys',
         edCloned !== edKp && edCloned.publicKey !== edKp.publicKey && edCloned.privateKey !== edKp.privateKey &&
         edCloned.publicKey instanceof CryptoKey && edCloned.privateKey instanceof CryptoKey &&
         edCloned.privateKey.extractable === false && edCloned.privateKey.algorithm.name === 'Ed25519', true);
  const sig = await s.sign('Ed25519', edCloned.privateKey, utf8('okp-clone'));
  assert('structuredClone Ed25519 cloned private signs for original public',
         await s.verify('Ed25519', edKp.publicKey, sig, utf8('okp-clone')), true);

  const pairSame = structuredClone({ a: xKp.privateKey, b: xKp.privateKey });
  assert('structuredClone preserves duplicate X25519 key reference identity',
         pairSame.a === pairSame.b && pairSame.a.algorithm.name === 'X25519', true);
  const xPeer = /** @type {CryptoKeyPair} */ (await s.generateKey('X25519', true, ['deriveBits']));
  assert('structuredClone X25519 cloned private derives same bits',
         hex(await s.deriveBits({ name: 'X25519', public: xPeer.publicKey }, pairSame.a, 256)),
         hex(await s.deriveBits({ name: 'X25519', public: xPeer.publicKey }, xKp.privateKey, 256)));

  // Concurrent OKP batch runs without stalling a 10ms timer
  let last = performance.now();
  let longest = 0;
  const timer = setInterval(() => {
    const now = performance.now();
    longest = Math.max(longest, now - last);
    last = now;
  }, 10);
  const start = performance.now();
  const batch = [];
  for (let i = 0; i < 8; i++) {
    const m = utf8('batch-' + i);
    batch.push(
      s.sign('Ed25519', edKp.privateKey, m)
        .then((sg) => s.verify('Ed25519', edKp.publicKey, sg, m)),
      s.deriveBits({ name: 'X25519', public: xPeer.publicKey }, xKp.privateKey, 256)
        .then((buf) => buf.byteLength === 32),
    );
  }
  const results = await Promise.all(batch);
  const took = performance.now() - start;
  clearInterval(timer);
  longest = Math.max(longest, performance.now() - last);
  assert('concurrent Ed25519 + X25519 batch all pass', results.every(Boolean), true);
  assert('timer not blocked during concurrent OKP batch', longest < Math.max(took * 0.8, 50), true);
}
