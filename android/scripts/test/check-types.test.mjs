// Tests for check-types.mjs: reading the Kotlin enum tables, reading the type definitions, and
// comparing them with what the runtime has. Needs TypeScript from acceptance-android/node_modules.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { COMPUTED_ENUMS, compare, declarations, kotlinEnums } from '../check-types.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const ts = createRequire(path.join(root, 'acceptance-android', 'package.json'))('typescript');

const parse = (text) => declarations(ts, [ts.createSourceFile('t.d.ts', text, ts.ScriptTarget.ESNext, true)]);

// ---- Kotlin enum tables ----

test('reads tables written out, registered with mapOf', () => {
  const tables = kotlinEnums([{ file: 'A.kt', text: `
internal class ADomain : Domain {
    private val modes = EnumTable(
        "restart" to ValueAnimator.RESTART,
        "reverse" to ValueAnimator.REVERSE,
    )
    private val one = EnumTable("infinite" to -1)

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "repeatMode" to modes,
        "repeatCount" to one,
    )
}
` }]);
  assert.deepEqual([...tables], [['repeatMode', ['restart', 'reverse']], ['repeatCount', ['infinite']]]);
});

test('reads buildMap with put, if/else, run and by lazy (every name in either branch)', () => {
  const tables = kotlinEnums([{ file: 'A.kt', text: `
class A {
    private val tiles: EnumTable<Shader.TileMode> =
        if (Build.VERSION.SDK_INT >= 31) {
            EnumTable("clamp" to 0, "decal" to 3)
        } else {
            EnumTable("clamp" to 0)
        }
    private val haptics: EnumTable<Int> = run {
        val entries = ArrayList<Pair<String, Int>>()
        if (new) entries += "noHaptics" to 0
        entries += listOf("longPress" to 1)
        EnumTable(*entries.toTypedArray())
    }
    private val edges by lazy {
        EnumTable("clamp" to 0, "decal" to 3)
    }
    override val enums: Map<String, EnumTable<*>> = buildMap {
        put("bitmapTileMode", tiles)
        if (x) put("hapticFeedback", haptics)
        if (y) put("edgeTreatment", edges)
    }
}
` }]);
  assert.deepEqual(tables.get('bitmapTileMode'), ['clamp', 'decal', 'clamp']);
  assert.deepEqual(tables.get('hapticFeedback'), ['noHaptics', 'longPress']);
  assert.deepEqual(tables.get('edgeTreatment'), ['clamp', 'decal']);
});

test('follows + Other.enums and inline tables built from a map', () => {
  const tables = kotlinEnums([
    { file: 'Layout.kt', text: `
class Layout {
    private val sizes = EnumTable("matchParent" to -1)
    override val enums: Map<String, EnumTable<*>> = mapOf(
        "layoutSize" to sizes,
    ) + Gravities.enums
}
` },
    { file: 'Gravity.kt', text: `
internal object Gravities {
    private val horizontal = linkedMapOf(
        "left" to 3, "right" to 5,
    )
    val enums: Map<String, EnumTable<*>> = mapOf(
        "gravityHorizontal" to EnumTable(*horizontal.toList().toTypedArray()),
    )
}
` },
  ]);
  assert.deepEqual([...tables], [['layoutSize', ['matchParent']], ['gravityHorizontal', ['left', 'right']]]);
});

test('a computed table reads as null; one that cannot be found throws', () => {
  const tables = kotlinEnums([{ file: 'A.kt', text: `
class A {
    private val modes = EnumTable(*PorterDuff.Mode.values().map { camel(it.name) to it }.toTypedArray())
    override val enums: Map<String, EnumTable<*>> = mapOf("porterDuffMode" to modes)
}
` }]);
  assert.equal(tables.get('porterDuffMode'), null);
  assert.throws(() => kotlinEnums([{ file: 'B.kt', text: `
class B {
    override val enums: Map<String, EnumTable<*>> = mapOf("x" to missing)
}
` }]), /cannot find the enum table missing/);
  assert.throws(() => kotlinEnums([{ file: 'C.kt', text: 'class C {}\n' }]), /no enum tables found/);
});

// ---- Type definitions ----

test('reads classes, interface merges, statics and parents', () => {
  const { values } = parse(`
declare class View extends EventTarget {
  private constructor();
  alpha: number;
  get id(): number;
  addView(child: View): void;
  static fromId(id: number): View;
  private secret: number;
}
interface View { readonly nativeThing: string }
declare function setTimeout(): number;
declare const application: Application;
`);
  const view = values.get('View');
  assert.equal(view.kind, 'class');
  assert.equal(view.parent, 'EventTarget');
  assert.deepEqual([...view.instance].sort(), ['addView', 'alpha', 'id', 'nativeThing']);
  assert.deepEqual([...view.statics], ['fromId']);
  assert.equal(values.get('setTimeout').kind, 'function');
  assert.equal(values.get('application').kind, 'var');
});

test('declare var X: XConstructor | undefined is a class that may be absent', () => {
  const { values } = parse(`
interface RenderEffect extends Base { readonly kind: string }
interface RenderEffectConstructor {
  readonly prototype: RenderEffect;
  createBlurEffect(radius: number): RenderEffect;
}
declare var RenderEffect: RenderEffectConstructor | undefined;
`);
  const effect = values.get('RenderEffect');
  assert.equal(effect.kind, 'class');
  assert.equal(effect.parent, 'Base');
  assert.deepEqual([...effect.instance], ['kind']);
  assert.deepEqual([...effect.statics], ['createBlurEffect']);
});

test('reads unions of string literals; other aliases are null', () => {
  const { unions } = parse(`
type ScaleType = 'center' | 'fitXY';
type One = 'infinite';
type Mixed = 'a' | number;
`);
  assert.deepEqual(unions.get('ScaleType'), ['center', 'fitXY']);
  assert.deepEqual(unions.get('One'), ['infinite']);
  assert.equal(unions.get('Mixed'), null);
});

// ---- Comparing ----

class Base { get shared() { return 1; } }
class View extends Base { get alpha() { return 1; } addView() {} static fromId() {} }

test('agreeing globals, members and enums give no problems', () => {
  const declared = parse(`
declare class Base { readonly shared: number; addEventListener(): void }
declare class View extends Base {
  alpha: number;
  addView(): void;
  addEventListener(): void;
  static fromId(): View;
}
declare const console: unknown;
type ScaleType = 'center' | 'fitXY';
`);
  // addEventListener redeclared for typing is fine as long as it exists somewhere up the chain
  Base.prototype.addEventListener = () => {};
  const problems = compare(new Map([['Base', Base], ['View', View]]), declared, new Map([['scaleType', ['center', 'fitXY']]]), new Set());
  delete Base.prototype.addEventListener;
  assert.deepEqual(problems, []);
});

test('reports names and members missing on either side', () => {
  const declared = parse(`
declare class Base { readonly shared: number }
declare class View extends Base { alpha: number; removeView(): void }
declare function fetch(): void;
`);
  const problems = compare(new Map([['Base', Base], ['View', View], ['Extra', () => {}]]), declared, new Map(), new Set());
  assert.deepEqual(problems.sort(), [
    'Extra is on the global object but not declared',
    'View: addView exists at runtime but is not declared',
    'View: removeView is declared (t.d.ts) but does not exist at runtime',
    'View: static fromId exists at runtime but is not declared',
    'fetch is declared (t.d.ts) but the built-in scripts do not put it on the global object',
  ]);
});

test('a class declared as a variable or function is reported; a plain function is not', () => {
  const declared = parse(`
declare const View: unknown;
declare function setTimeout(): number;
`);
  function setTimeout() {}
  const problems = compare(new Map([['View', View], ['setTimeout', setTimeout]]), declared, new Map(), new Set());
  assert.deepEqual(problems, ['View is a class at runtime but declared as a var (t.d.ts)']);
});

test('reports enum unions that are missing or differ', () => {
  const declared = parse(`
type ScaleType = 'center' | 'matrix';
type Snap = string;
`);
  const computed = [...COMPUTED_ENUMS][0];
  const problems = compare(new Map(), declared, new Map([
    ['scaleType', ['center', 'fitXY']],
    ['snap', ['none']],
    ['ellipsize', ['end']],
    ['newTable', null],
    [computed, null],
  ]));
  const Computed = computed[0].toUpperCase() + computed.slice(1);
  assert.deepEqual(problems, [
    "enum table scaleType: ScaleType lacks 'fitXY'",
    "enum table scaleType: ScaleType has 'matrix', which the table does not",
    'enum table snap: Snap is not a union of string literals',
    'enum table ellipsize: no union type Ellipsize in the types',
    'enum table newTable: no union type NewTable in the types',
    `enum table ${computed}: no union type ${Computed} in the types`,
  ]);
  assert.deepEqual(compare(new Map(), parse(''), new Map(), new Set(['gone'])),
                   ['COMPUTED_ENUMS lists gone, which is no longer an enum table']);
});

test('fields the constructor puts on the instance count as members', () => {
  class Request { constructor() { this.url = ''; Object.defineProperty(this, 'method', { value: 'GET' }); this.extra = 1; } }
  class Child extends Request { get mode() { return 'cors'; } }
  const declared = parse(`
declare class Request { readonly url: string; readonly method: string; readonly headers: unknown }
declare class Child extends Request { readonly mode: string }
`);
  const problems = compare(new Map([['Request', Request], ['Child', Child]]), declared, new Map(), new Set());
  assert.deepEqual(problems.sort(), [
    'Request: extra exists at runtime but is not declared',
    'Request: headers is declared (t.d.ts) but does not exist at runtime',
  ]);
});
