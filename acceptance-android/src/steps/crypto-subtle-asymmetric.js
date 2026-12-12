// Copied from acceptance/src/steps/crypto-subtle-asymmetric.js, unchanged.
//
// crypto.subtle asymmetric algorithms: RSASSA-PKCS1-v1_5, RSA-PSS, RSA-OAEP, ECDSA and ECDH,
// with spki, pkcs8, jwk and raw (EC public) key formats. The same file is copied to
// acceptance-android, and both platforms must produce identical results.

/** @param {import("../main.js").StepContext} ctx */
export async function stepCryptoSubtleAsymmetric(ctx) {
  const { assert } = ctx;
  console.log('--- crypto.subtle (asymmetric) ---');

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

  await part('RSASSA-PKCS1-v1_5', () => partRsaPkcs1(assert));
  await part('RSA-PSS', () => partRsaPss(assert));
  await part('RSA-OAEP 和 wrap/unwrap', () => partRsaOaep(assert));
  await part('ECDSA', () => partEcdsa(assert));
  await part('ECDH', () => partEcdh(assert));
  await part('密钥格式和报错', () => partKeyFormatsAndErrors(assert));
  await part('非对称 structuredClone 和后台并发', () => partCloneAndBackground(assert));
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
  assert(name, caught instanceof Error ? caught.name : '没有拒绝', expectedName);
}

// ---------------------------------------------------------------------------
// Known-answer vectors (generated with Web Crypto / OpenSSL)
// ---------------------------------------------------------------------------

const MSG = 'hello asymmetric subtle';

const RSA_SPKI =
  '30819f300d06092a864886f70d010101050003818d0030818902818100de2220956a3121406aa8055b5e8d2d898d' +
  '1718ae7b54921f70de41cca95120982ae732fd29d4d6712bc13f5c9d13d1aac54f526407045c97e1dc623308e30b' +
  '8876c707dd5cd82993aa73861988634f2588e0b1b216fd2c748d18cec31bc1ac120c9d24c6c77418883c3f8cc253' +
  '683ca7ec9f1b8905ed3137f573b42d3224b4690203010001';
const RSA_PKCS8 =
  '30820277020100300d06092a864886f70d0101010500048202613082025d02010002818100de2220956a3121406a' +
  'a8055b5e8d2d898d1718ae7b54921f70de41cca95120982ae732fd29d4d6712bc13f5c9d13d1aac54f526407045c' +
  '97e1dc623308e30b8876c707dd5cd82993aa73861988634f2588e0b1b216fd2c748d18cec31bc1ac120c9d24c6c7' +
  '7418883c3f8cc253683ca7ec9f1b8905ed3137f573b42d3224b46902030100010281802bfdd03c26fab1de230141' +
  '8655d459c75af4cf0387133999166e3dd3bd587ebf04082395f599dc1a2f9326ec3d83764b7ea5f5e82f6792bad5' +
  '9522b17eba104748d5630189d8d6fc8d43ac8efc6829c385c2874473ff0c459e92f66e94ec0456cd5c8a08d11259' +
  'cbd300c9406812759dc6933ad599e8bfb5ac68b323dadabc8d024100f6766f48605a1ef115993ada85f57e7eef42' +
  '2317bdc66376312d4c71a2d90ab4a9c7a8e7b5318fc30721f5e840ecb63f6feed92884b7d1cb9e41c69368241a73' +
  '024100e6baacff7ae09b43c32e2a22cdfabda9a094bbdec941d34bd1a45d25ad7b463e21111a2ba87edf8387ab3e' +
  '444cd956de46a9f58dfe64113f7c49f0fb7ba572b30241008f22773c9460a269a6fe87949389e07dfd9bee5f8262' +
  '6e2f1d1e4eb00c407a9c33a1f5f12364f635f0b58367f014c93f0c55ad9e7f7d76050812f12d78a4c70b024048aa' +
  '4211b40148e4ee737b91ba8d5d6e2ec4a8e6613bf9efc6f69cdf60e3921bbf0e43cfbc2139039396bae587ce6b2d' +
  '55d3f121e71c5cd241b287d2abfe4f41024100a5b98f18b378b8b18ba8e42a864dacc2ce9edf2c909e99eed5d34a' +
  'ca2d67505d5e2fd2a22718dc97474ef640f57c9773db37d4aced6c2ad7b3b20e323bc43285';
const RSA_PKCS1_SHA256_SIG =
  '145c69eeab781c18dcb1b5213129371649c3ff4aa4bdfe3f7c1e728c30c85af147b60d02b4fd7b212d58659c60c7' +
  '278acbd8f1ccfbada57efbdffed91cbb95bb6f9afbc481aad00d3b096a2aaaaa2e9b4d4dce4dc60b50fe212237a' +
  'b3b80353cb8d06b623b5522383f05bb4096feeb264233adff0978a993d9b9802addd64168';

const E3_SPKI =
  '305a300d06092a864886f70d01010105000349003046024100a281c780f173b5abba4308a07a22f7df964eda6e65' +
  'ab31936f0866b5da4c6da37f67ef6bd0edbac61b363a1e85f4fe6d318f9120b6f336f74e0918fea70fd4e1020103';
const E3_PKCS8 =
  '30820153020100300d06092a864886f70d01010105000482013d30820139020100024100a281c780f173b5abba43' +
  '08a07a22f7df964eda6e65ab31936f0866b5da4c6da37f67ef6bd0edbac61b363a1e85f4fe6d318f9120b6f336f7' +
  '4e0918fea70fd4e102010302406c568500a0f7ce727c2cb06afc174fea6434919eee72210cf4b044793c32f3c144' +
  'ef783c9d41421c740ff6977ac8515b1818cdcc53614fa7fd17ea2bf4444dcb022100cfd95103338c43d51b42cbf8' +
  'a03ccebada4bdde8823cc30c64575f1454695485022100c8276a0db17f93c651db7c42ad8bb5a9b31e7e85b7a47c' +
  '6eee0ddaa864400bad0221008a90e0accd082d38bcd732a5c02889d1e6dd3e9b017dd75d983a3f62e2f0e3030221' +
  '00856f9c0920ffb7d98be7a82c73b2791bccbeff03cfc2fd9f495e91c5982ab273022035a03765b9597b7705e112' +
  'dde2c6ce1d700a54f54ea5e02cbfaf5fa235e84366';
const E3_SIG =
  '75815cee9983b22a181463d14e1cc3033f0b8ecd60a42985f5a0cc89c1027d6c0da82f0c4c604a84e097417df789' +
  'b144bb791fbee782a8657fa2851a94fc0283';

const OAEP_SPKI =
  '30819f300d06092a864886f70d010101050003818d0030818902818100b5957a86c4e6b5fcba9e66df49fdac8741' +
  'ef6dc9c82dddcbf2bdf0a5b380e70da339c94469f10527313c5cade512ff66b325e29937b82dc56bd09549662ce2' +
  '1f0005ddf01217c8a9341698a6a7f6a09d2837ee9b6dc0c1aae59c8dc88e292fc85035284ae0ea53c403a60f2540' +
  '79c3c4572bc21068f401042be3dbd54dc8c9a90203010001';
const OAEP_PKCS8 =
  '30820276020100300d06092a864886f70d0101010500048202603082025c02010002818100b5957a86c4e6b5fcba' +
  '9e66df49fdac8741ef6dc9c82dddcbf2bdf0a5b380e70da339c94469f10527313c5cade512ff66b325e29937b82d' +
  'c56bd09549662ce21f0005ddf01217c8a9341698a6a7f6a09d2837ee9b6dc0c1aae59c8dc88e292fc85035284ae0' +
  'ea53c403a60f254079c3c4572bc21068f401042be3dbd54dc8c9a902030100010281805cba2faec0c03c310a2fb7' +
  'c2d0eb0cfea94a165b93b0f071a4cd2025ce0bc671ed67a6031cc2aae9ffb79e7062e997a91f54fa6959cde0f9ce' +
  'fbde30744ff94c145f0eed7544187ca7ef49ffcc7f963a85675d6a77829da83e1df9959a664fec7fdb06b149f040' +
  'ee73d1edf6c9ce581e262d06ed5149227cfd4ba6a9347641dd024100ea93b56237466c3e8a998b22f5e5f06df2db' +
  '94f44cd1a290b6a1a12095871892bda249b45aa74355fcfba7843c977f1f4995c1b6abb13b44cd4188cca4e25c67' +
  '024100c62ad18a017348a90bf7619e3c23e5d40becdae1c0ef3450a0209982dd4d82744a83565015aad9ea506ec' +
  'd8b086367973a7e68f9b34c464f0e672e1a9e93df6f024042505583997ab8190a179404e31d08d61c44c51c372740' +
  '5cc6b47497808dfb7d684c9ba777c5373cf4d2b3ada76f708988c4e4495eca30a6279c722ee021f9db024100b75e' +
  '79c48cf1034441a968b0061065a3e0610c6d279d70b84663c408ff04b0f930d5f53167cb4f97ed538a68e39b3009' +
  '14fc51e0f4d3589fe0c1033d688d868b02406ac6b438bf7f5fbcffc34ff2474f497e943976649985c2b05a0b1d29' +
  'ff0d435f3d5cb0f182293cec75e42998b3d7f90a2b2bc92eec23eac83705853d8d4153f7';
const OAEP_CT_LBL =
  '8b410fa7930d5e0e03aff8c6178677813b8df12fa1f97914a430d586d768b9e219662abf10869bcb64cac294b020' +
  '52595b61fed61fc1623e44ce209a0ca6561ad83f6a1ead2befdd5dc5c6663beddd56917debd085605efc1845d3b5' +
  'c9467a7ad9e1d80bce34420a58f61a001ef62559fcad754efcdb07e483f6a54a4749eb03';

const PSS_SPKI =
  '30819f300d06092a864886f70d010101050003818d0030818902818100e8690676b8bbd7de5727a9f194bd432154' +
  '35970cac1252f4969bc45c78779ff126b58d7b10232910e2e2b0fb6816bab9a884623ad5ba1f8a6a3faf20031815' +
  '0b1eb35b5623eec371be5a0c1d9d3fcd3e3f7c5522efbfc3f81c9b33b6d421b3b65948a1575885aed23d2ec318f4' +
  'be989afaa45c6dee9c5b8f8e36d66b686ef1eb0203010001';
const PSS_SIG_0 =
  'e1b960790891897551b186bd456e205b0a9035605afe0878c98a4c6c9744b3d7ec00451c47d765eb1d78f353ef5c' +
  'd2874536c505fd5efb8d79294585d9731cc05215dcbd99a8f794cd55f6e354c603391eaa92bd5d382660261d7b79' +
  '773e0802aed2bb33b0293e0145eba08a379d4b80a567df0b50e9f1225bd9db27c829e5e6';
const PSS_SIG_32 =
  '1b58a3a0348e015085390063030b269f3c9b6b2ed5ec9518739173bbbd3119b7788f5250061491a9852a7a489e24' +
  '6bb18a6ccd9a80b6a3ef0f5ef4e1945a2ed1059b46e04fc20f953276408c66a67e6df81b0d335e5c29daf5223ea3' +
  '3b29c522d42f6ab2092bdba54f10f22bbbe746636511f5ba6b61d257777ba51c5ff5998a';

const EC_VECTORS = {
  'P-256': {
    spki: '3059301306072a8648ce3d020106082a8648ce3d03010703420004e058f23e3190aca22cd9bed0f4e2a724ce7489558a497012cfc0e887cc8a051e2e2e551dcc2e3bdb778801a0274c49e95fd5bae186c414e1f0dd4d3ce979f0ad',
    pkcs8: '308187020100301306072a8648ce3d020106082a8648ce3d030107046d306b02010104204d3331b75cdaebd487481de93b0c134dfde3266f966c2591799c50aaccb6efb1a14403420004e058f23e3190aca22cd9bed0f4e2a724ce7489558a497012cfc0e887cc8a051e2e2e551dcc2e3bdb778801a0274c49e95fd5bae186c414e1f0dd4d3ce979f0ad',
    pkcs8NoPub: '3041020100301306072a8648ce3d020106082a8648ce3d0301070427302502010104204d3331b75cdaebd487481de93b0c134dfde3266f966c2591799c50aaccb6efb1',
    raw: '04e058f23e3190aca22cd9bed0f4e2a724ce7489558a497012cfc0e887cc8a051e2e2e551dcc2e3bdb778801a0274c49e95fd5bae186c414e1f0dd4d3ce979f0ad',
    sig256: '73e1d222c37c921fd27964e83cea0d17f157c992bc2bc41a296c1832dcac08f2e348c1b86dd677e12526dd2be1a00d4652998d9ef9914f1095c9935c560593e6',
    sigLen: 64,
  },
  'P-384': {
    spki: '3076301006072a8648ce3d020106052b8104002203620004723fa54fddc683592e70d1320beb01cda55439022e0e5c2c67abf1ce387d10c3f199a4012a5c8ca454036df092d01bcacd4524a54ead10ecb629f449c86925390cca1fdb1612318b36a14277cc1b193dfb3d82f189c6d23cf4b2be1d9a35c791',
    pkcs8: '3081b6020100301006072a8648ce3d020106052b8104002204819e30819b02010104306d8ab422d3325db70d7339c92cfd59543e4c29e6d56b8c7c618aa02bb5bd37723004780f940b0db913aa0036659809dfa16403620004723fa54fddc683592e70d1320beb01cda55439022e0e5c2c67abf1ce387d10c3f199a4012a5c8ca454036df092d01bcacd4524a54ead10ecb629f449c86925390cca1fdb1612318b36a14277cc1b193dfb3d82f189c6d23cf4b2be1d9a35c791',
    raw: '04723fa54fddc683592e70d1320beb01cda55439022e0e5c2c67abf1ce387d10c3f199a4012a5c8ca454036df092d01bcacd4524a54ead10ecb629f449c86925390cca1fdb1612318b36a14277cc1b193dfb3d82f189c6d23cf4b2be1d9a35c791',
    sig256: '59444f166d4ba3e9cbccdfd05832be45b9a911c7f1eabe11be5bf36c0589e5f83361785dbe2ed01025facfb096dbb1f1d5da05fb418e10df12c28fbe5b8de0edb3e05046a2ea5314194294c63a0c8e79f8b5db1a76b9129fe959805bc3dac354',
    sigLen: 96,
  },
  'P-521': {
    spki: '30819b301006072a8648ce3d020106052b81040023038186000401d52684d3e0406555c5f7a95604da51d6cdf1c7c2a57a300ff51efb1bb3c9c0d7ef6692415364badf22ce0fc0bf8537c8bc483fc65939706239406e5b1d4f9b63e1011740da851b161d66f549da5cd873c1c290eaab973d32412a9a1bf213425ee2ead460d9b27b3f1d284ee19a829aac9f923336ab37709401fef8a48fb276afbb0172',
    pkcs8: '3081ee020100301006072a8648ce3d020106052b810400230481d63081d3020101044201e3490d61f879cdf293e4799d835e0a1082a6f73e8d6bf49286416bc06e9c79a41da89b0225fddde49a2de92b9aa89e470b3cadd6393b1918d444a252de05b42a6ba18189038186000401d52684d3e0406555c5f7a95604da51d6cdf1c7c2a57a300ff51efb1bb3c9c0d7ef6692415364badf22ce0fc0bf8537c8bc483fc65939706239406e5b1d4f9b63e1011740da851b161d66f549da5cd873c1c290eaab973d32412a9a1bf213425ee2ead460d9b27b3f1d284ee19a829aac9f923336ab37709401fef8a48fb276afbb0172',
    raw: '0401d52684d3e0406555c5f7a95604da51d6cdf1c7c2a57a300ff51efb1bb3c9c0d7ef6692415364badf22ce0fc0bf8537c8bc483fc65939706239406e5b1d4f9b63e1011740da851b161d66f549da5cd873c1c290eaab973d32412a9a1bf213425ee2ead460d9b27b3f1d284ee19a829aac9f923336ab37709401fef8a48fb276afbb0172',
    sig256: '01f3f48b811634434cbd9dce823e1f674de03921031d63aef61ec7e5fe03070a32f015ef0287216e10fab5a9655746ac7cdd46d9298dced2d6b53b3494fbf65f96150150989a5aa0472d0a78cf6c870ce13bf12d2c94ec262001ac023109874ee34e7cb513b97bae77b050239e6b77a2405d1d1f9b26ae8a25189d83ea35f75620c32188',
    sigLen: 132,
  },
};

const ECDH_A_SPKI = '3059301306072a8648ce3d020106082a8648ce3d030107034200042b9565d871a593b26c2cceecf900f772258954c410721f625190b5b427538a7f0df09a7eecaec7f4a8dd8f159f677e4521cef9de1f1eea2c83a7dd275bc4f339';
const ECDH_A_PKCS8 = '308187020100301306072a8648ce3d020106082a8648ce3d030107046d306b0201010420e25c16d67aa6a188e09293c9d27baf6fbda9540a6e980cf84e8922d167302d8aa144034200042b9565d871a593b26c2cceecf900f772258954c410721f625190b5b427538a7f0df09a7eecaec7f4a8dd8f159f677e4521cef9de1f1eea2c83a7dd275bc4f339';
const ECDH_B_RAW = '046137c569fc5987f24df77785ab24a4f0d2b3bf9e66422d9c76facf9efe3812dd56301d033c947621248719c96d1fb8aaa84f8587b9668cb04dcd50331232c524';
const ECDH_SS = 'de8443a419ede76382fae21ad0e3c6f3f73c4978b93df81d54d23b77c8b246f4';

// ---------------------------------------------------------------------------
// RSASSA-PKCS1-v1_5
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partRsaPkcs1(assert) {
  const s = crypto.subtle;
  const kp = await s.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 1024, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true, ['sign', 'verify'],
  );
  assert('返回 publicKey 和 privateKey',
         kp.publicKey instanceof CryptoKey && kp.privateKey instanceof CryptoKey &&
         kp.publicKey.type === 'public' && kp.privateKey.type === 'private', true);
  assert('publicKey 只能 verify，privateKey 只能 sign',
         kp.publicKey.usages.join(',') + '|' + kp.privateKey.usages.join(','), 'verify|sign');
  const alg = /** @type {RsaHashedKeyAlgorithm} */ (kp.publicKey.algorithm);
  assert('algorithm 带有 modulusLength、publicExponent、hash',
         alg.name + ' ' + alg.modulusLength + ' ' + hex(alg.publicExponent) + ' ' + alg.hash.name,
         'RSASSA-PKCS1-v1_5 1024 010001 SHA-256');

  for (const hash of ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) {
    const k = await s.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', modulusLength: 1024, publicExponent: new Uint8Array([1, 0, 1]), hash },
      false, ['sign', 'verify'],
    );
    const sig = await s.sign('RSASSA-PKCS1-v1_5', k.privateKey, utf8(MSG));
    assert(hash + ' 签名长度 128 字节、能验过',
           sig.byteLength === 128 && await s.verify('RSASSA-PKCS1-v1_5', k.publicKey, sig, utf8(MSG)), true);
    const badSig = new Uint8Array(sig);
    badSig[0] ^= 1;
    assert(hash + ' 签名改一位：false', await s.verify('RSASSA-PKCS1-v1_5', k.publicKey, badSig, utf8(MSG)), false);
    assert(hash + ' 消息改了：false', await s.verify('RSASSA-PKCS1-v1_5', k.publicKey, sig, utf8(MSG + '!')), false);
  }

  // Known-answer vectors (SHA-256 + e=3 import)
  const pub = await s.importKey('spki', bytes(RSA_SPKI), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, true, ['verify']);
  const priv = await s.importKey('pkcs8', bytes(RSA_PKCS8), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, true, ['sign']);
  assert('已知向量验签通过', await s.verify('RSASSA-PKCS1-v1_5', pub, bytes(RSA_PKCS1_SHA256_SIG), utf8(MSG)), true);
  assert('确定性签名与 Web Crypto 一致', hex(await s.sign('RSASSA-PKCS1-v1_5', priv, utf8(MSG))), RSA_PKCS1_SHA256_SIG);
  assert('spki / pkcs8 导出原样',
         hex(await s.exportKey('spki', pub)) === RSA_SPKI && hex(await s.exportKey('pkcs8', priv)) === RSA_PKCS8, true);

  const pubJwk = await s.exportKey('jwk', pub);
  const privJwk = await s.exportKey('jwk', priv);
  assert('JWK 导出 alg=RS256、公钥无 d、私钥带 CRT',
         pubJwk.kty + ':' + pubJwk.alg + ':' + String(pubJwk.d) + ':' + Boolean(privJwk.p && privJwk.qi),
         'RSA:RS256:undefined:true');
  const pubFromJwk = await s.importKey('jwk', pubJwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, true, ['verify']);
  const privFromJwk = await s.importKey('jwk', privJwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, true, ['sign']);
  assert('JWK 往返签名一致', hex(await s.sign('RSASSA-PKCS1-v1_5', privFromJwk, utf8(MSG))), RSA_PKCS1_SHA256_SIG);
  assert('JWK 公钥验签通过', await s.verify('RSASSA-PKCS1-v1_5', pubFromJwk, bytes(RSA_PKCS1_SHA256_SIG), utf8(MSG)), true);

  // e = 3 external key import
  const e3Pub = await s.importKey('spki', bytes(E3_SPKI), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, true, ['verify']);
  const e3Priv = await s.importKey('pkcs8', bytes(E3_PKCS8), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, true, ['sign']);
  assert('e=3 外部密钥签名与 Web Crypto 一致', hex(await s.sign('RSASSA-PKCS1-v1_5', e3Priv, utf8(MSG))), E3_SIG);
  assert('e=3 外部密钥验签通过', await s.verify('RSASSA-PKCS1-v1_5', e3Pub, bytes(E3_SIG), utf8(MSG)), true);
}

// ---------------------------------------------------------------------------
// RSA-PSS
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partRsaPss(assert) {
  const s = crypto.subtle;
  const kp = await s.generateKey(
    { name: 'RSA-PSS', modulusLength: 1024, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true, ['sign', 'verify'],
  );
  for (const saltLength of [0, 20, 32, 94]) {
    const sig = await s.sign({ name: 'RSA-PSS', saltLength }, kp.privateKey, utf8(MSG));
    assert('saltLength=' + saltLength + ' 签名验签',
           sig.byteLength === 128 && await s.verify({ name: 'RSA-PSS', saltLength }, kp.publicKey, sig, utf8(MSG)), true);
    assert('saltLength=' + saltLength + ' 用错盐长验签 false',
           await s.verify({ name: 'RSA-PSS', saltLength: saltLength === 0 ? 32 : 0 }, kp.publicKey, sig, utf8(MSG)), false);
  }
  await rejects(assert, 'saltLength 超过上限（95 > 94）：OperationError',
                () => s.sign({ name: 'RSA-PSS', saltLength: 95 }, kp.privateKey, utf8(MSG)), 'OperationError');

  const pssPub = await s.importKey('spki', bytes(PSS_SPKI), { name: 'RSA-PSS', hash: 'SHA-256' }, true, ['verify']);
  assert('Known-answer saltLength=0 验签', await s.verify({ name: 'RSA-PSS', saltLength: 0 }, pssPub, bytes(PSS_SIG_0), utf8(MSG)), true);
  assert('Known-answer saltLength=32 验签', await s.verify({ name: 'RSA-PSS', saltLength: 32 }, pssPub, bytes(PSS_SIG_32), utf8(MSG)), true);
  const jwk = await s.exportKey('jwk', pssPub);
  assert('PSS SHA-256 JWK alg=PS256', jwk.alg, 'PS256');
}

// ---------------------------------------------------------------------------
// RSA-OAEP & wrapKey / unwrapKey
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partRsaOaep(assert) {
  const s = crypto.subtle;
  const priv = await s.importKey('pkcs8', bytes(OAEP_PKCS8), { name: 'RSA-OAEP', hash: 'SHA-256' }, true, ['decrypt']);
  const pub = await s.importKey('spki', bytes(OAEP_SPKI), { name: 'RSA-OAEP', hash: 'SHA-256' }, true, ['encrypt']);
  assert('Known-answer 带 label 解密一致',
         new TextDecoder().decode(await s.decrypt({ name: 'RSA-OAEP', label: utf8('lbl') }, priv, bytes(OAEP_CT_LBL))), MSG);
  await rejects(assert, 'label 对不上解密：OperationError',
                () => s.decrypt({ name: 'RSA-OAEP', label: utf8('other') }, priv, bytes(OAEP_CT_LBL)), 'OperationError');
  await rejects(assert, '不给 label 解带 label 的密文：OperationError',
                () => s.decrypt({ name: 'RSA-OAEP' }, priv, bytes(OAEP_CT_LBL)), 'OperationError');

  // Call-site label copy check
  const lbl = utf8('secret-lbl');
  const ctPending = s.encrypt({ name: 'RSA-OAEP', label: lbl }, pub, utf8('copy-check'));
  lbl.fill(0);
  const ct = await ctPending;
  assert('调用后改 label 不影响加密',
         new TextDecoder().decode(await s.decrypt({ name: 'RSA-OAEP', label: utf8('secret-lbl') }, priv, ct)), 'copy-check');

  // Empty & tamper & too-long plaintext across hashes
  for (const hash of ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) {
    const kp = await s.generateKey(
      { name: 'RSA-OAEP', modulusLength: 1536, publicExponent: new Uint8Array([1, 0, 1]), hash },
      true, ['encrypt', 'decrypt'],
    );
    const enc = await s.encrypt({ name: 'RSA-OAEP' }, kp.publicKey, new Uint8Array(0));
    const dec = await s.decrypt({ name: 'RSA-OAEP' }, kp.privateKey, enc);
    assert(hash + ' 空消息加密解密', enc.byteLength === 192 && dec.byteLength === 0, true);
    const bad = new Uint8Array(enc);
    bad[10] ^= 0xff;
    await rejects(assert, hash + ' 密文改一位：OperationError', () => s.decrypt({ name: 'RSA-OAEP' }, kp.privateKey, bad), 'OperationError');
  }
  await rejects(assert, '1024 位 SHA-256 明文过长（63 字节 > 62）：OperationError',
                () => s.encrypt({ name: 'RSA-OAEP' }, pub, new Uint8Array(63)), 'OperationError');

  // wrapKey / unwrapKey with RSA-OAEP
  const wrapKp = await s.generateKey(
    { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true, ['wrapKey', 'unwrapKey'],
  );
  const aes = await s.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const wrappedRaw = await s.wrapKey('raw', aes, wrapKp.publicKey, { name: 'RSA-OAEP', label: utf8('wrap') });
  const unwrappedRaw = await s.unwrapKey('raw', wrappedRaw, wrapKp.privateKey, { name: 'RSA-OAEP', label: utf8('wrap') }, 'AES-GCM', true, ['encrypt']);
  assert('RSA-OAEP wrapKey/unwrapKey raw 往返',
         hex(await s.exportKey('raw', unwrappedRaw)), hex(await s.exportKey('raw', aes)));
  const wrappedJwk = await s.wrapKey('jwk', aes, wrapKp.publicKey, 'RSA-OAEP');
  const unwrappedJwk = await s.unwrapKey('jwk', wrappedJwk, wrapKp.privateKey, 'RSA-OAEP', 'AES-GCM', false, ['decrypt']);
  assert('RSA-OAEP wrapKey/unwrapKey jwk', unwrappedJwk.extractable === false && unwrappedJwk.usages.join(',') === 'decrypt', true);
  assert('OAEP SHA-256 JWK alg=RSA-OAEP-256', (await s.exportKey('jwk', wrapKp.publicKey)).alg, 'RSA-OAEP-256');
}

// ---------------------------------------------------------------------------
// ECDSA
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partEcdsa(assert) {
  const s = crypto.subtle;
  for (const [curve, v] of Object.entries(EC_VECTORS)) {
    const pub = await s.importKey('spki', bytes(v.spki), { name: 'ECDSA', namedCurve: curve }, true, ['verify']);
    const priv = await s.importKey('pkcs8', bytes(v.pkcs8), { name: 'ECDSA', namedCurve: curve }, true, ['sign']);
    const pubFromRaw = await s.importKey('raw', bytes(v.raw), { name: 'ECDSA', namedCurve: curve }, true, ['verify']);
    assert(curve + ' algorithm', JSON.stringify(pub.algorithm), `{"name":"ECDSA","namedCurve":"${curve}"}`);
    assert(curve + ' 已知向量验签通过', await s.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, bytes(v.sig256), utf8(MSG)), true);
    assert(curve + ' raw 导入公钥验签通过', await s.verify({ name: 'ECDSA', hash: 'SHA-256' }, pubFromRaw, bytes(v.sig256), utf8(MSG)), true);
    assert(curve + ' spki/pkcs8/raw 导出原样',
           hex(await s.exportKey('spki', pub)) === v.spki &&
           hex(await s.exportKey('pkcs8', priv)) === v.pkcs8 &&
           hex(await s.exportKey('raw', pub)) === v.raw, true);

    const kp = await s.generateKey({ name: 'ECDSA', namedCurve: curve }, true, ['sign', 'verify']);
    for (const hash of ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) {
      const sig = await s.sign({ name: 'ECDSA', hash }, kp.privateKey, utf8(MSG));
      assert(`${curve} + ${hash} 签名定长 ${v.sigLen} 字节、能验过`,
             sig.byteLength === v.sigLen && await s.verify({ name: 'ECDSA', hash }, kp.publicKey, sig, utf8(MSG)), true);
    }
    const sig = await s.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.privateKey, utf8(MSG));
    const bad = new Uint8Array(sig);
    bad[bad.length - 1] ^= 1;
    assert(curve + ' 签名改一位：false', await s.verify({ name: 'ECDSA', hash: 'SHA-256' }, kp.publicKey, bad, utf8(MSG)), false);
    assert(curve + ' 签名长度不对（少 1 字节）：false',
           await s.verify({ name: 'ECDSA', hash: 'SHA-256' }, kp.publicKey, bad.subarray(1), utf8(MSG)), false);

    // JWK roundtrip
    const privJwk = await s.exportKey('jwk', priv);
    const pubJwk = await s.exportKey('jwk', pub);
    assert(curve + ' JWK kty=EC crv=' + curve, privJwk.kty + ':' + privJwk.crv + ':' + Boolean(privJwk.d && pubJwk.x && pubJwk.y && !pubJwk.d),
           'EC:' + curve + ':true');
    const privBack = await s.importKey('jwk', privJwk, { name: 'ECDSA', namedCurve: curve }, true, ['sign']);
    const pubBack = await s.importKey('jwk', pubJwk, { name: 'ECDSA', namedCurve: curve }, true, ['verify']);
    const sig2 = await s.sign({ name: 'ECDSA', hash: 'SHA-384' }, privBack, utf8('jwk-ec'));
    assert(curve + ' JWK 往返验签', await s.verify({ name: 'ECDSA', hash: 'SHA-384' }, pubBack, sig2, utf8('jwk-ec')), true);
  }

  // PKCS#8 without optional [1] publicKey still derives x/y for JWK export and signs identically
  const noPubPriv = await s.importKey('pkcs8', bytes(EC_VECTORS['P-256'].pkcs8NoPub), { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  const noPubJwk = await s.exportKey('jwk', noPubPriv);
  const refPubJwk = await s.exportKey('jwk', await s.importKey('raw', bytes(EC_VECTORS['P-256'].raw), { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']));
  assert('PKCS#8 不带公钥字段也能推出相同的 x、y', noPubJwk.x === refPubJwk.x && noPubJwk.y === refPubJwk.y, true);
  const sig = await s.sign({ name: 'ECDSA', hash: 'SHA-256' }, noPubPriv, utf8('no-pub'));
  const pub = await s.importKey('raw', bytes(EC_VECTORS['P-256'].raw), { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']);
  assert('PKCS#8 不带公钥字段签出的名能验过', await s.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, sig, utf8('no-pub')), true);
}

// ---------------------------------------------------------------------------
// ECDH
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partEcdh(assert) {
  const s = crypto.subtle;
  const aPriv = await s.importKey('pkcs8', bytes(ECDH_A_PKCS8), { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits', 'deriveKey']);
  const bPub = await s.importKey('raw', bytes(ECDH_B_RAW), { name: 'ECDH', namedCurve: 'P-256' }, true, []);
  const ss = await s.deriveBits({ name: 'ECDH', public: bPub }, aPriv, 256);
  assert('ECDH 已知向量共享秘密一致', hex(ss), ECDH_SS);
  assert('ECDH publicKey usages 必须是空的', bPub.usages.length, 0);
  assert('ECDH length=null 给整段（32 字节）', hex(await s.deriveBits({ name: 'ECDH', public: bPub }, aPriv, null)), ECDH_SS);
  assert('ECDH length=0 给空', (await s.deriveBits({ name: 'ECDH', public: bPub }, aPriv, 0)).byteLength, 0);
  assert('ECDH length=128 给前 16 字节', hex(await s.deriveBits({ name: 'ECDH', public: bPub }, aPriv, 128)), ECDH_SS.slice(0, 32));
  assert('ECDH length=12（非 8 的倍数）给前 2 字节', hex(await s.deriveBits({ name: 'ECDH', public: bPub }, aPriv, 12)), ECDH_SS.slice(0, 4));
  await rejects(assert, 'ECDH length=264 超长：OperationError',
                () => s.deriveBits({ name: 'ECDH', public: bPub }, aPriv, 264), 'OperationError');

  const derivedAes = await s.deriveKey({ name: 'ECDH', public: bPub }, aPriv, { name: 'AES-GCM', length: 128 }, true, ['encrypt']);
  assert('ECDH deriveKey 推出 AES-GCM-128', hex(await s.exportKey('raw', derivedAes)), ECDH_SS.slice(0, 32));

  for (const [curve, expectedBytes] of /** @type {const} */ ([['P-256', 32], ['P-384', 48], ['P-521', 66]])) {
    const kp1 = await s.generateKey({ name: 'ECDH', namedCurve: curve }, true, ['deriveBits']);
    const kp2 = await s.generateKey({ name: 'ECDH', namedCurve: curve }, true, ['deriveBits']);
    const s1 = hex(await s.deriveBits({ name: 'ECDH', public: kp2.publicKey }, kp1.privateKey, null));
    const s2 = hex(await s.deriveBits({ name: 'ECDH', public: kp1.publicKey }, kp2.privateKey, null));
    assert(`${curve} 双方派生一致（${expectedBytes} 字节）`, s1.length === expectedBytes * 2 && s1 === s2, true);
  }
  const p521a = await s.generateKey({ name: 'ECDH', namedCurve: 'P-521' }, false, ['deriveBits']);
  const p521b = await s.generateKey({ name: 'ECDH', namedCurve: 'P-521' }, false, ['deriveBits']);
  assert('P-521 length=521 可用', (await s.deriveBits({ name: 'ECDH', public: p521b.publicKey }, p521a.privateKey, 521)).byteLength, 66);
  await rejects(assert, 'P-521 length=536：OperationError',
                () => s.deriveBits({ name: 'ECDH', public: p521b.publicKey }, p521a.privateKey, 536), 'OperationError');

  // Errors on public parameter
  const kpOther = await s.generateKey({ name: 'ECDH', namedCurve: 'P-384' }, false, ['deriveBits']);
  const ecdsaPub = await s.importKey('spki', bytes(EC_VECTORS['P-256'].spki), { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']);
  await rejects(assert, 'ECDH public 曲线不同：InvalidAccessError',
                () => s.deriveBits({ name: 'ECDH', public: kpOther.publicKey }, aPriv, 256), 'InvalidAccessError');
  await rejects(assert, 'ECDH public 算法不对：InvalidAccessError',
                () => s.deriveBits({ name: 'ECDH', public: ecdsaPub }, aPriv, 256), 'InvalidAccessError');
  await rejects(assert, 'ECDH public 传了私钥：InvalidAccessError',
                () => s.deriveBits({ name: 'ECDH', public: aPriv }, aPriv, 256), 'InvalidAccessError');
  const aSpki = await s.importKey('spki', bytes(ECDH_A_SPKI), { name: 'ECDH', namedCurve: 'P-256' }, true, []);
  assert('ECDH spki 公钥也能和自己导回一致', hex(await s.exportKey('spki', aSpki)), ECDH_A_SPKI);
}

// ---------------------------------------------------------------------------
// Key formats, validation and unsupported errors
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partKeyFormatsAndErrors(assert) {
  const s = crypto.subtle;

  // Unsupported combinations (aligned on both platforms)
  await rejects(assert, 'RSA generateKey publicExponent=[3]：NotSupportedError',
                () => s.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 1024, publicExponent: new Uint8Array([3]), hash: 'SHA-256' }, true, ['sign']),
                'NotSupportedError');
  await rejects(assert, 'RSA generateKey modulusLength=384：NotSupportedError',
                () => s.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 384, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign']),
                'NotSupportedError');
  await rejects(assert, 'RSA generateKey modulusLength=128：OperationError',
                () => s.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 128, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign']),
                'OperationError');
  await rejects(assert, 'RSA generateKey publicExponent=空：TypeError',
                () => s.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 1024, publicExponent: new Uint8Array(0), hash: 'SHA-256' }, true, ['sign']),
                'TypeError');
  await rejects(assert, 'EC generateKey 不支持的曲线 P-192：NotSupportedError',
                () => s.generateKey({ name: 'ECDSA', namedCurve: 'P-192' }, true, ['sign']), 'NotSupportedError');
  await rejects(assert, 'Ed25519 generateKey：NotSupportedError',
                () => s.generateKey(/** @type {any} */ ({ name: 'Ed25519' }), true, ['sign']), 'NotSupportedError');
  await rejects(assert, 'X25519 generateKey：NotSupportedError',
                () => s.generateKey(/** @type {any} */ ({ name: 'X25519' }), true, ['deriveBits']), 'NotSupportedError');

  // Usage checks
  await rejects(assert, 'RSA-PKCS1-v1_5 给 encrypt 用途：SyntaxError',
                () => s.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 1024, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt']),
                'SyntaxError');
  await rejects(assert, 'RSA-OAEP 给 sign 用途：SyntaxError',
                () => s.generateKey({ name: 'RSA-OAEP', modulusLength: 1024, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign']),
                'SyntaxError');
  await rejects(assert, 'RSA generateKey 私钥用途为空（只给 verify）：SyntaxError',
                () => s.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 1024, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['verify']),
                'SyntaxError');
  await rejects(assert, 'ECDSA generateKey 私钥用途为空：SyntaxError',
                () => s.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']), 'SyntaxError');
  await rejects(assert, 'ECDH 公钥导入给非空用途：SyntaxError',
                () => s.importKey('raw', bytes(ECDH_B_RAW), { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), 'SyntaxError');
  await rejects(assert, 'ECDSA 公钥导入给 sign：SyntaxError',
                () => s.importKey('raw', bytes(EC_VECTORS['P-256'].raw), { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']), 'SyntaxError');
  await rejects(assert, 'ECDSA 私钥导入给 verify：SyntaxError',
                () => s.importKey('pkcs8', bytes(EC_VECTORS['P-256'].pkcs8), { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']), 'SyntaxError');

  // Format mismatches
  const ecKp = await s.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
  await rejects(assert, '不可导出私钥 exportKey pkcs8：InvalidAccessError', () => s.exportKey('pkcs8', ecKp.privateKey), 'InvalidAccessError');
  await rejects(assert, '公钥 exportKey pkcs8：InvalidAccessError', () => s.exportKey('pkcs8', ecKp.publicKey), 'InvalidAccessError');
  await rejects(assert, '私钥 exportKey spki：InvalidAccessError', () => s.exportKey('spki', ecKp.privateKey), 'InvalidAccessError');
  await rejects(assert, 'EC 私钥 exportKey raw：InvalidAccessError', () => s.exportKey('raw', ecKp.privateKey), 'InvalidAccessError');
  await rejects(assert, 'RSA 导入 raw：NotSupportedError',
                () => s.importKey('raw', bytes(RSA_SPKI), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, true, ['verify']), 'NotSupportedError');
  await rejects(assert, 'ECDSA 导入 raw 坏前缀（0x02 压缩格式不支持）：DataError',
                () => s.importKey('raw', new Uint8Array(65).fill(2), { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']), 'DataError');
  const offCurve = bytes(EC_VECTORS['P-256'].raw);
  offCurve[64] ^= 1;
  await rejects(assert, 'ECDSA raw 不在曲线上的点：DataError',
                () => s.importKey('raw', offCurve, { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']), 'DataError');
  await rejects(assert, 'SPKI 坏 DER：DataError',
                () => s.importKey('spki', new Uint8Array([0x30, 0x00]), { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']), 'DataError');

  // JWK errors
  const rsaPriv = await s.importKey('pkcs8', bytes(RSA_PKCS8), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, true, ['sign']);
  const rsaJwk = await s.exportKey('jwk', rsaPriv);
  await rejects(assert, 'RSA JWK alg 对不上：DataError',
                () => s.importKey('jwk', { ...rsaJwk, alg: 'RS512' }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, true, ['sign']), 'DataError');
  const ecJwk = await s.exportKey('jwk', ecKp.publicKey);
  await rejects(assert, 'EC JWK crv 对不上：DataError',
                () => s.importKey('jwk', { ...ecJwk, crv: 'P-384' }, { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']), 'DataError');
  await rejects(assert, 'EC JWK alg 对不上：DataError',
                () => s.importKey('jwk', { ...ecJwk, alg: 'ES384' }, { name: 'ECDSA', namedCurve: 'P-256' }, true, ['verify']), 'DataError');
  const p256PrivJwk = await s.exportKey('jwk', await s.importKey('pkcs8', bytes(EC_VECTORS['P-256'].pkcs8), { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']));
  await rejects(assert, 'EC JWK d 与 (x,y) 不匹配：DataError',
                () => s.importKey('jwk', { ...p256PrivJwk, x: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' },
                                  { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']), 'DataError');
}

// ---------------------------------------------------------------------------
// structuredClone & background execution
// ---------------------------------------------------------------------------

/** @param {Assert} assert */
async function partCloneAndBackground(assert) {
  const s = crypto.subtle;
  const kp = await s.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
  const cloned = structuredClone(kp);
  assert('CryptoKeyPair 克隆出新的 publicKey 和 privateKey',
         cloned !== kp && cloned.publicKey !== kp.publicKey && cloned.privateKey !== kp.privateKey &&
         cloned.publicKey instanceof CryptoKey && cloned.privateKey instanceof CryptoKey, true);
  assert('克隆保留 extractable=false', cloned.privateKey.extractable, false);
  const sig = await s.sign({ name: 'ECDSA', hash: 'SHA-256' }, cloned.privateKey, utf8('clone'));
  assert('克隆后的钥匙与原钥匙互通', await s.verify({ name: 'ECDSA', hash: 'SHA-256' }, kp.publicKey, sig, utf8('clone')), true);

  const rsaKp = await s.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 1024, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true, ['sign', 'verify'],
  );
  const pairSame = structuredClone({ a: rsaKp.privateKey, b: rsaKp.privateKey });
  assert('同一个 RSA 键克隆两次保持引用一致', pairSame.a === pairSame.b, true);
  assert('RSA algorithm 克隆完好',
         hex(/** @type {RsaHashedKeyAlgorithm} */ (pairSame.a.algorithm).publicExponent), '010001');

  // 2048-bit RSA keygen runs in the background without stalling a 10 ms timer
  let last = performance.now();
  let longest = 0;
  const timer = setInterval(() => {
    const now = performance.now();
    longest = Math.max(longest, now - last);
    last = now;
  }, 10);
  const start = performance.now();
  const big = await s.generateKey(
    { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    false, ['encrypt', 'decrypt'],
  );
  const took = performance.now() - start;
  clearInterval(timer);
  longest = Math.max(longest, performance.now() - last);
  assert('2048 位 RSA 后台生成有效', big.publicKey instanceof CryptoKey && big.privateKey instanceof CryptoKey, true);
  assert('RSA-2048 生成期间定时器不被卡住', longest < Math.max(took * 0.7, 50), true);
}
