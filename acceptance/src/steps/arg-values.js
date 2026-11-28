// Arguments from JS to native: values arrive as they are, without going through text.
//
// It watches two kinds of strings that get lost or corrupted when arguments go through text:
//   - A leading U+FEFF. If arguments are first written as JSON text and parsed back on the native
//     side with the system's parser, the parser strips one U+FEFF from the start of every string
//   - A lone surrogate (the half left over when an emoji is cut in the middle). The system's parser
//     fails on the whole text when it meets one, and native receives none of that call's arguments
// Each channel is checked once: writing a property, method arguments, strings in options,
// constructor arguments, class methods, async methods, object keys. Plus a few number edge cases,
// and toJSON being called following the steps of JSON.stringify.

/** Writes a string as code units, to make invisible characters clear in the log.
 *  @param {unknown} text */
const units = (text) => (typeof text === 'string'
  ? Array.from({ length: text.length }, (_, i) => text.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0')).join(' ')
  : '（不是字符串：' + String(text) + '）');

const BOM = '﻿';
const HALF = '\ud83d';          // the first half of 😀, a lone high surrogate

/** @param {import("../main.js").StepContext} ctx */
export async function stepArgValues(ctx) {
  const { assert } = ctx;
  console.log('--- 参数的值原样到达原生 ---');

  /**
   * Runs one group; if it throws halfway a failure is recorded, and the following groups run as usual.
   * @param {string} name
   * @param {() => void | Promise<void>} fn
   */
  const group = async (name, fn) => {
    try { await fn(); }
    catch (err) {
      assert('参数：「' + name + '」这一组跑完了',
             '中断：' + (err instanceof Error ? err.name + ': ' + err.message : String(err)), '跑完');
    }
  };

  await group('写属性', () => {
    const label = new UILabel();
    label.text = BOM + 'ab';
    assert('写属性：开头的 U+FEFF 还在', units(label.text), 'FEFF 0061 0062');
    label.text = BOM + BOM + 'ab';
    assert('写属性：开头两个 U+FEFF 都在', units(label.text), 'FEFF FEFF 0061 0062');
    label.text = BOM;
    assert('写属性：只有一个 U+FEFF 的字符串', units(label.text), 'FEFF');
    label.text = 'a' + BOM + 'b' + BOM;
    assert('写属性：中间和结尾的 U+FEFF（对照，以前就不丢）', units(label.text), '0061 FEFF 0062 FEFF');
    label.text = 'a' + HALF + 'b';
    assert('写属性：落单的代理项原样到了', units(label.text), '0061 D83D 0062');
    label.text = '完整的表情 😀';
    assert('写属性：成对的代理项（对照）', label.text, '完整的表情 😀');
    // Through a text channel this line would make the whole set of arguments fail to parse. After
    // writing it, other properties can still be read and written as usual
    label.text = HALF;
    label.numberOfLines = 3;
    assert('写了落单的代理项之后，别的属性照常', label.numberOfLines, 3);
  });

  await group('方法参数和 options', () => {
    const button = UIButton.buttonWithType('system');
    button.setTitle(BOM + '标题', { forState: ['normal'] });
    assert('方法参数：开头的 U+FEFF 还在', units(button.titleForState('normal')), 'FEFF 6807 9898');
    button.setTitle('半' + HALF, { forState: ['normal'] });
    assert('方法参数：落单的代理项原样到了', units(button.titleForState('normal')), '534A D83D');

    const alert = UIAlertController.alertControllerWithTitle(BOM + 'T', {
      message: BOM + 'M' + HALF, preferredStyle: 'alert',
    });
    assert('类方法的参数：开头的 U+FEFF 还在', units(alert.title), 'FEFF 0054');
    assert('options 里的字符串：U+FEFF 和落单的代理项都在', units(alert.message), 'FEFF 004D D83D');
  });

  await group('构造参数', () => {
    const item = new UIBarButtonItem({ title: BOM + 'A' });
    assert('构造参数：开头的 U+FEFF 还在', units(item.title), 'FEFF 0041');
    const text = new NSAttributedString(BOM + '富' + HALF);
    assert('构造参数：富文本的文字原样', units(text.string), 'FEFF 5BCC D83D');
    assert('构造参数：长度按码元算', text.length, 3);
  });

  await group('对象的键', () => {
    const storage = application.storage;
    const plain = 'nacre-arg-k';
    const marked = BOM + plain;
    storage.remove(plain);
    storage.remove(marked);
    storage.set(marked, 'with-bom');
    assert('键以 U+FEFF 开头：和不带的是两个键', storage.get(plain), null);
    assert('键以 U+FEFF 开头：读得回来', storage.get(marked), 'with-bom');
    storage.set(plain, BOM + 'value');
    assert('值以 U+FEFF 开头：读回来还在', units(storage.get(plain)), 'FEFF 0076 0061 006C 0075 0065');
    storage.remove(plain);
    storage.remove(marked);
  });

  await group('异步方法', async () => {
    // This is the case that motivated it: a CSV with a BOM, which Excel on Windows relies on to
    // detect the encoding
    const fs = application.fileSystem;
    const path = fs.documents + '/nacre-arg-bom.csv';
    await fs.writeText(path, BOM + 'name,price\n');
    const bytes = new Uint8Array(await fs.readBytes(path));
    assert('写文件：开头的 BOM 写进去了（EF BB BF）',
           Array.from(bytes.slice(0, 3), (b) => b.toString(16).toUpperCase()).join(' '), 'EF BB BF');
    assert('写文件：字节数 = 3 + 内容', bytes.length, 3 + 'name,price\n'.length);
    await fs.remove(path);

    const kc = application.keychain;
    await kc.set('nacre-arg-bom', BOM + 'secret');
    assert('异步方法（能力包）：开头的 U+FEFF 还在', units(await kc.get('nacre-arg-bom')), 'FEFF 0073 0065 0063 0072 0065 0074');
    await kc.remove('nacre-arg-bom');
  });

  await group('原生模块和列表的标识', () => {
    // These two go through the same argument channel
    const mod = application.nativeModules.get('example');
    if (mod === null || mod === undefined) {
      console.log('  ! 示例原生模块没装，「原生模块的参数原样往返」未验证');
    } else {
      assert('原生模块：开头的 U+FEFF 往返之后还在', units(mod.call('echo', BOM + 'x')), 'FEFF 0078');
      // Native modules have always rejected lone surrogates (a Swift string cannot hold them); that
      // rule is not the argument channel's business
      let refused = '没抛';
      try { mod.call('echo', 'a' + HALF); } catch (err) { refused = /** @type {any} */ (err).name; }
      assert('原生模块：落单的代理项照旧被拒', refused, 'TypeError');
      const nested = /** @type {any} */ (mod.call('echo', { [BOM + 'k']: [BOM + 'v'] }));
      assert('原生模块：嵌在对象和数组里的也一样',
             nested && units(Object.keys(nested)[0]) + ' / ' + units(nested[BOM + 'k'] && nested[BOM + 'k'][0]),
             'FEFF 006B / FEFF 0076');
    }

    const snap = new NSDiffableDataSourceSnapshot();
    snap.appendSectionsWithIdentifiers(['main']);
    snap.appendItemsWithIdentifiers([BOM + 'a', 'a']);
    assert('列表的标识：带 U+FEFF 的和不带的是两个标识', snap.numberOfItems, 2);
    assert('列表的标识：读回来各是各的',
           snap.itemIdentifiers.map((id) => units(id)).join(' | '), 'FEFF 0061 | 0061');
  });

  await group('数', () => {
    const view = new UIView();
    view.alpha = 0.1 + 0.2;
    assert('数：小数原样（单精度范围内）', Math.abs(view.alpha - 0.3) < 1e-6, true);
    view.tag = 9007199254740991;
    assert('数：2^53 - 1 这样的大整数', view.tag, 9007199254740991);
    view.tag = -5;
    assert('数：负整数', view.tag, -5);
    view.frame = new CGRect(0.5, -0, 1e3, 2.25);
    assert('数：结构体的四个数', [view.frame.x, view.frame.y, view.frame.width, view.frame.height].join(','), '0.5,0,1000,2.25');
    const label = new UILabel();
    label.numberOfLines = 2;
    assert('数：整数属性', label.numberOfLines, 2);
    let thrown = '没抛';
    // @ts-expect-error a value that deliberately cannot be converted to a number
    try { view.alpha = 'abc'; } catch (err) { thrown = err instanceof Error ? err.name : String(err); }
    assert('数：转不成数照旧抛', thrown, 'TypeError');
  });

  await group('没有值和布尔', () => {
    const label = new UILabel();
    label.text = 'x';
    label.text = null;
    assert('null 照旧是清空', label.text, null);
    const view = new UIView();
    view.isHidden = true;
    assert('布尔 true', view.isHidden, true);
    view.isHidden = false;
    assert('布尔 false', view.isHidden, false);
    // A member of options that is undefined counts as not given
    const button = UIButton.buttonWithType('system');
    let thrown = '没抛';
    // @ts-expect-error the types have no member called extra
    try { button.setTitle('t', { forState: ['normal'], extra: undefined }); }
    catch (err) { thrown = err instanceof Error ? err.name : String(err); }
    assert('options 里值是 undefined 的成员视为没带', thrown, '没抛');
  });

  await group('toJSON', () => {
    // A value written to userInfo goes through the serializer as is, and what is read back is what
    // native stored. The serializer follows JSON.stringify: if an object or BigInt has toJSON, its
    // return value is used; it is called with the key (an empty string at the top level, the index
    // inside an array), and only once; members for which it returns undefined are left out. The
    // expected values are the results of JSON.stringify in node
    const session = ctx.scene.session;
    const saved = session.userInfo;
    /** Sorts the keys before writing JSON: a native dictionary does not guarantee key order
     *  @param {unknown} value */
    const sortedJSON = (value) => JSON.stringify(value, (_, v) => (
      v !== null && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]]))
        : v));
    /** Writes into userInfo and reads back; records the error name if it throws
     *  @param {any} value */
    const roundTrip = (value) => {
      try {
        session.userInfo = value;
        return sortedJSON(session.userInfo);
      } catch (err) {
        return '抛了 ' + (err instanceof Error ? err.name : String(err));
      }
    };
    const bigIntProto = /** @type {any} */ (BigInt.prototype);
    try {
      assert('toJSON 返回 this：只调一次，按对象本身写',
             roundTrip({ v: { x: 1, toJSON() { return this; } } }), '{"v":{"x":1}}');
      assert('toJSON 返回 undefined：这个成员不带',
             roundTrip({ a: { toJSON() { return undefined; } }, b: 1 }), '{"b":1}');
      assert('toJSON 收到对象成员的键名',
             roundTrip({ k: { toJSON(/** @type {unknown} */ key) { return 'key=' + key; } } }), '{"k":"key=k"}');
      assert('toJSON 在数组里收到下标的字符串',
             roundTrip({ list: [{ toJSON(/** @type {unknown} */ key) { return typeof key + ':' + key; } }] }),
             '{"list":["string:0"]}');
      assert('toJSON 在顶层收到空串',
             roundTrip({ toJSON(/** @type {unknown} */ key) { return { top: typeof key + ':' + key }; } }),
             '{"top":"string:"}');
      assert('toJSON 返回的对象不再调它自己的 toJSON',
             roundTrip({ d: { toJSON() { return new Date(0); } } }), '{"d":{}}');
      assert('Date 照旧用它的 toJSON 写成字符串（对照）',
             roundTrip({ when: new Date(0) }), '{"when":"1970-01-01T00:00:00.000Z"}');
      bigIntProto.toJSON = function () { return this.toString(); };
      assert('BigInt 有 toJSON 时用它的返回值',
             roundTrip({ n: BigInt(10) }), '{"n":"10"}');
      delete bigIntProto.toJSON;
      assert('写不出来的值抛 TypeError，不再被吞：没有 toJSON 的 BigInt', roundTrip({ n: BigInt(10) }), '抛了 TypeError');
    } finally {
      delete bigIntProto.toJSON;
      session.userInfo = saved;
    }
  });
}
