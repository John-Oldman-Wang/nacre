// Writes first drafts: a domain's files in the hand-written format (native domain, built-in script,
// acceptance tests), plus a checklist for a person.
//
// "Generate once, hand-written from then on": it only writes new files and refuses if a file
// already exists; once written they are ordinary hand-written files. Only what the mechanical rules
// (rules.mjs) can decide is written; things that need a person's judgment are left as TODOs in the
// code or put on the checklist:
//
// - View properties are registered as state (defineViewState): initial must equal the default of a
//   newly created native object, which has to be measured; what is written is a placeholder; the
//   unit of numeric values (dp or something else) cannot be determined, so a TODO is left
// - Read-only members on a view are layout values (null while free), methods are actions (throw
//   InvalidStateError while free)
// - For classes that are not views, getters and setters cross the bridge directly
// - Not written: properties and parameters of object type (a person must record the ownership),
//   overloads, listeners (a person must name the events), constructors with parameters (merged into
//   options)
import { findClass, isViewClass, lowerFirst, membersOf, globalName } from './rules.mjs';

const pascal = (s) => s.split(/[-_]/).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');
const upperFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Types the mechanical rules can write
const SIMPLE = new Set(['boolean', 'integer', 'number', 'string', 'enum', 'flags', 'javaEnum', 'color']);

/**
 * @param {{ classes: any[] }} api
 * @param {{ domain: string, classes: string[], surface: { classes: Map<string, any>, java: Map<string, string> },
 *           minSdk: number, parts: string[], exists: (p: string) => boolean, reserved: Set<string> }} options
 */
export function scaffold(api, { domain, classes, surface, minSdk, parts, exists, reserved }) {
  const Domain = pascal(domain);
  const number = Math.max(0, ...parts.map((f) => parseInt(f, 10)).filter(Number.isFinite)) + 1;
  const paths = {
    kotlin: `android/runtime/src/main/kotlin/nacre/runtime/${Domain}Domain.kt`,
    js: `android/runtime/src/main/builtin/parts/${String(number).padStart(2, '0')}-${domain}.js`,
    step: `acceptance-android/src/steps/${domain}.js`,
    notes: `android/build/bindgen/${domain}.md`,
  };
  for (const p of Object.values(paths)) {
    if (exists(p)) throw new Error(p + ' already exists; scaffold only writes new files');
  }

  const todo = [];
  const tables = []; // { name, constants, values, javaEnum }
  const tableFor = (owner, member, type) => {
    const found = tables.find((t) => t.constants.join() === type.constants.join());
    if (found) return found.name;
    // A Java enum is named after its own type (Gadget.Mode -> gadgetMode), regardless of which
    // member uses it first
    const name = lowerFirst(owner) + upperFirst(type.javaType ? type.javaType.slice(type.javaType.lastIndexOf('.') + 1) : member);
    tables.push({ name, constants: type.constants, values: type.values, javaType: type.javaType || null });
    return name;
  };

  const units = classes.map((fqn) => {
    const cls = findClass(api, fqn);
    if (!cls) throw new Error(fqn + ': not in the extracted API; run extract first');
    const js = globalName(fqn, { reserved });
    const existing = surface.classes.has(js) && surface.java.get(js) === fqn ? surface.classes.get(js) : null;
    const known = existing ? new Set([...existing.members, ...existing.statics]) : new Set();
    const m = membersOf(api, fqn, { minSdk });
    const view = isViewClass(api, fqn);
    const unit = { fqn, cls, js, existing, view, properties: [], methods: [], statics: [], m };

    for (const t of m.todo) todo.push({ cls: js, member: t.member, reason: t.reason, java: t.java });
    for (const p of m.properties) {
      if (known.has(p.name)) continue;
      if (!SIMPLE.has(p.type.kind)) {
        todo.push({ cls: js, member: p.name, reason: p.type.kind === 'object' ? 'object' : 'type', java: p.java });
        continue;
      }
      if (p.type.constants) p.table = tableFor(js, p.name, p.type);
      unit.properties.push(p);
    }
    for (const x of m.methods) {
      if (known.has(x.name)) continue;
      const bad = x.params.find((p) => !SIMPLE.has(p.type.kind));
      const objectReturn = x.returns.kind === 'object';
      if (bad || (!SIMPLE.has(x.returns.kind) && x.returns.kind !== 'void' && !(objectReturn && x.static))) {
        todo.push({ cls: js, member: x.name, reason: (bad && bad.type.kind === 'object') || objectReturn ? 'object' : 'type', java: x.java });
        continue;
      }
      for (const p of x.params) if (p.type.constants) p.table = tableFor(js, x.name + upperFirst(p.name), p.type);
      if (x.returns.constants) x.returnTable = tableFor(js, x.name, x.returns);
      (x.static ? unit.statics : unit.methods).push(x);
    }
    // new on a view takes no arguments; the runtime calls the native constructor on attach (passing
    // the activity)
    if (!existing && !view && m.constructors.some((c) => c.params.length > 0)) {
      todo.push({ cls: js, member: 'constructor', reason: 'constructor', java: m.constructors.map((c) => c.java).join('; ') });
    }
    return unit;
  });

  const parentOf = (unit) => {
    if (unit.view) {
      for (let s = unit.cls.super; s; s = (findClass(api, s) || {}).super) {
        if (s === 'android.view.View') return 'View';
        const name = globalName(s, { reserved });
        if (surface.classes.has(name) || units.some((u) => u.fqn === s)) return name;
      }
      return 'View';
    }
    return unit.m.todo.some((t) => t.reason === 'listener') ? 'EventTarget' : null;
  };

  const files = {
    [paths.kotlin]: kotlinFile({ domain, Domain, units, tables, jsPath: paths.js }),
    [paths.js]: jsFile({ domain, units, parentOf, kotlinPath: paths.kotlin }),
    [paths.step]: stepFile({ domain, Domain, units }),
  };
  files[paths.notes] = notesFile({ domain, Domain, units, todo, paths });
  return { files, todo };
}

// ---------------------------------------------------------------- Kotlin

function kotlinFile({ domain, Domain, units, tables, jsPath }) {
  const helpers = new Set();
  const imports = new Set(units.map((u) => importOf(u.fqn)));
  // The class the enum's constants live in (may be another class: ScrollView's directions use
  // View.FOCUS_UP)
  for (const t of tables) {
    imports.add(importOf(t.javaType || t.constants[0].slice(0, t.constants[0].lastIndexOf('.'))));
  }
  const needsBuild = units.some((u) => [...u.properties, ...u.methods, ...u.statics].some((x) => x.since));
  if (needsBuild) imports.add('android.os.Build');
  imports.add('org.json.JSONObject');
  const javaEnumOf = (t) => t.javaType;

  const lines = [];
  lines.push(`// ${domain}: ${units.map((u) => u.fqn).join(', ')}. First drafted by bindgen scaffold; handwritten from here on.`);
  lines.push(`// The JS side is in ${jsPath.replace('android/runtime/src/main/', '')}.`);
  lines.push('//');
  lines.push('// TODO Describe this group and where it differs from Java. JS is the source of truth for state:',
             '//   JS has already checked types and ranges, so this side only sets values.');
  lines.push('package nacre.runtime');
  lines.push('');
  const body = [];
  body.push(`internal class ${Domain}Domain(host: DomainHost) : Domain(host) {`);
  body.push('');
  body.push('    override val classes: Map<Class<*>, String> = mapOf(');
  for (const u of units) body.push(`        ${kotlinRef(u.cls)}::class.java to "${u.js}",`);
  body.push('    )');

  if (tables.length > 0) {
    body.push('');
    body.push('    // ---- Enums (the names are handed to JS; JS catches wrong names on the spot) ----');
    for (const t of tables) {
      const owner = (c) => (t.javaType ? kotlinType(t.javaType) + '.' + c : kotlinConst(c));
      body.push(`    private val ${t.name} = EnumTable(`);
      t.values.forEach((v, i) => {
        body.push(`        "${v}" to ${owner(t.constants[i])}` + (i === t.values.length - 1 ? ')' : ','));
      });
    }
    body.push('    override val enums: Map<String, EnumTable<*>> = mapOf(');
    for (const t of tables) body.push(`        "${t.name}" to ${t.name},`);
    body.push('    )');
  }

  // Views are created by the runtime on attach; the constructor takes the activity (Context)
  const ctor = units.filter((u) => !u.existing);
  if (ctor.length > 0) {
    body.push('');
    body.push('    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? = when (className) {');
    for (const u of ctor) {
      if (u.view) {
        const three = u.cls.constructors.some((c) => c.params.map((p) => p.type).join() === 'android.content.Context,android.util.AttributeSet,int');
        const one = u.cls.constructors.some((c) => c.params.map((p) => p.type).join() === 'android.content.Context');
        if (three || one) {
          body.push(`        "${u.js}" -> ${kotlinRef(u.cls)}(context(objects, className)${three ? ', null, 0' : ''})`);
          helpers.add('context');
        } else {
          body.push(`        // TODO create ${u.js}: it has no (Context) or (Context, AttributeSet, int) constructor`);
        }
      } else if (u.cls.constructors.some((c) => c.params.length === 0) && !u.cls.abstract) {
        body.push(`        "${u.js}" -> ${kotlinRef(u.cls)}()`);
      }
    }
    body.push('        else -> null');
    body.push('    }');
  }

  const conv = (t, expr, what) => {
    switch (t.kind) {
      case 'boolean': helpers.add('bool'); return `bool(${expr}, ${what})`;
      case 'integer': if (t.long) { helpers.add('long'); return `long(${expr}, ${what})`; }
        helpers.add('int'); return `int(${expr}, ${what})`;
      case 'number': helpers.add('num'); return `num(${expr}, ${what})`;
      case 'string': helpers.add('text'); if (t.nullable) helpers.add('textOrNull');
        return `${t.nullable ? 'textOrNull' : 'text'}(${expr}, ${what})`;
      case 'color': helpers.add('color'); return `color(${expr}, ${what})`;
      case 'flags': helpers.add('flags'); return `flags(${t.table}, ${expr}, ${what})`;
      default: return `${t.table}.forProperty(${what}, ${expr})`;
    }
  };
  const argConv = (t, expr, what) => (t.kind === 'enum' || t.kind === 'javaEnum' ? `${t.table}.forArgument(${what}, ${expr})` : conv(t, expr, what));
  const toJson = (t, expr) => {
    switch (t.kind) {
      case 'boolean': case 'integer': case 'number': return `${expr}.toString()`;
      case 'string': helpers.add('jsonText'); return `jsonText(${expr}${t.nullable ? '?' : ''}.toString())`;
      case 'color': return `(${expr}.toLong() and 0xFFFFFFFFL).toString()`;
      case 'flags': helpers.add('flagNames'); return `flagNames(${t.table}, ${expr})`;
      default: helpers.add('jsonText');
        // Java marked it as possibly null; check for null first
        return t.nullable ? `jsonText(${expr}?.let { ${t.table}.name(it) })` : `jsonText(${t.table}.name(${expr}))`;
    }
  };
  const guard = (x) => (x.since ? `if (Build.VERSION.SDK_INT < ${Math.ceil(x.since)}) return ${x.static !== undefined ? 'null' : 'false'}; ` : '');
  const sinceNote = (x) => (x.since ? `    // TODO only since API ${Math.ceil(x.since)}: how the JS side reports it missing on older systems` : null);

  // ---- Reading ----
  const readers = units.filter((u) => u.properties.some((p) => p.getter) );
  if (readers.length > 0) {
    body.push('');
    body.push('    override fun read(target: Any, name: String): String? {');
    for (const u of readers) {
      body.push(`        if (target is ${kotlinRef(u.cls)}) return when (name) {`);
      for (const p of u.properties.filter((x) => x.getter)) {
        const t = { ...p.type, table: p.table, nullable: p.type.nullable || p.getterNullable };
        const value = toJson(t, `target.${p.getter}()`);
        body.push(p.since ? `            "${p.name}" -> if (Build.VERSION.SDK_INT < ${Math.ceil(p.since)}) null else ${value}`
                          : `            "${p.name}" -> ${value}`);
      }
      body.push('            else -> null');
      body.push('        }');
    }
    body.push('        return null');
    body.push('    }');
  }

  // ---- Writing ----
  const writers = units.filter((u) => u.properties.some((p) => p.setter));
  if (writers.length > 0) {
    body.push('');
    body.push('    override fun write(target: Any, name: String, value: Any?): Boolean {');
    for (const u of writers) {
      body.push(`        if (target is ${kotlinRef(u.cls)}) {`);
      body.push('            when (name) {');
      for (const p of u.properties.filter((x) => x.setter)) {
        const t = { ...p.type, table: p.table };
        const set = `target.${p.setter}(${conv(t, 'value', 'name')})`;
        if (p.since) {
          body.push(sinceNote(p).replace('    //', '                //'));
          body.push(`                "${p.name}" -> { if (Build.VERSION.SDK_INT < ${Math.ceil(p.since)}) return false; ${set} }`);
        } else {
          body.push(`                "${p.name}" -> ${set}`);
        }
      }
      body.push('                else -> return false');
      body.push('            }');
      body.push('            return true');
      body.push('        }');
    }
    body.push('        return false');
    body.push('    }');
  }

  // ---- Methods ----
  const callers = units.filter((u) => u.methods.length > 0);
  if (callers.length > 0) {
    body.push('');
    body.push('    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {');
    for (const u of callers) {
      body.push(`        if (target is ${kotlinRef(u.cls)}) return when (name) {`);
      for (const x of u.methods) {
        const a = x.params.map((p, i) => argConv({ ...p.type, table: p.table }, `args.getOrNull(${i})`, `"${x.name}"`)).join(', ');
        const call = `target.${x.name}(${a})`;
        const g = x.since ? `if (Build.VERSION.SDK_INT < ${Math.ceil(x.since)}) null else ` : '';
        body.push(x.returns.kind === 'void'
          ? `            "${x.name}" -> ${g}{ ${call}; "null" }`
          : `            "${x.name}" -> ${g}${toJson({ ...x.returns, table: x.returnTable }, call)}`);
      }
      body.push('            else -> null');
      body.push('        }');
    }
    body.push('        return null');
    body.push('    }');
  }

  // ---- Class methods ----
  const valueStatics = units.flatMap((u) => u.statics.filter((x) => x.returns.kind !== 'object').map((x) => [u, x]));
  const objectStatics = units.flatMap((u) => u.statics.filter((x) => x.returns.kind === 'object').map((x) => [u, x]));
  const staticCall = ([u, x]) => {
    const a = x.params.map((p, i) => argConv({ ...p.type, table: p.table }, `args.getOrNull(${i})`, `"${x.name}"`)).join(', ');
    return `${kotlinRef(u.cls)}.${x.name}(${a})`;
  };
  if (valueStatics.length > 0) {
    body.push('');
    body.push('    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? =');
    body.push('        when (className + "." + name) {');
    for (const [u, x] of valueStatics) {
      const call = staticCall([u, x]);
      body.push(x.returns.kind === 'void' ? `            "${u.js}.${x.name}" -> { ${call}; "null" }`
                                         : `            "${u.js}.${x.name}" -> ${toJson({ ...x.returns, table: x.returnTable }, call)}`);
    }
    body.push('            else -> null');
    body.push('        }');
  }
  if (objectStatics.length > 0) {
    body.push('');
    body.push('    override fun classCallObject(className: String, name: String, args: List<*>, objects: List<Any?>): Any? =');
    body.push('        when (className + "." + name) {');
    for (const [u, x] of objectStatics) body.push(`            "${u.js}.${x.name}" -> ${staticCall([u, x])}`);
    body.push('            else -> NOT_MINE');
    body.push('        }');
  }

  // ---- Value conversion ----
  if (helpers.size > 0) {
    body.push('');
    body.push('    // ---- Value conversion (JS has already converted the types per Web IDL; this side only validates) ----');
    const defs = {
      context: [
        '    private fun context(objects: List<Any?>, className: String): android.content.Context =',
        '        objects.getOrNull(0) as? android.content.Context ?: throw NacreTypeError("new $className: argument 1 must be a Context")'],
      bool: ['    private fun bool(v: Any?, what: String): Boolean = v as? Boolean ?: throw NacreTypeError("$what must be a boolean")'],
      int: ['    private fun int(v: Any?, what: String): Int = (v as? Double)?.toInt() ?: throw NacreTypeError("$what must be a number")'],
      long: ['    private fun long(v: Any?, what: String): Long = (v as? Double)?.toLong() ?: throw NacreTypeError("$what must be a number")'],
      num: ['    private fun num(v: Any?, what: String): Float = (v as? Double)?.toFloat() ?: throw NacreTypeError("$what must be a number")'],
      text: ['    private fun text(v: Any?, what: String): String = v as? String ?: throw NacreTypeError("$what must be a string")'],
      textOrNull: ['    private fun textOrNull(v: Any?, what: String): String? = if (v == null) null else text(v, what)'],
      color: [
        '    private fun color(v: Any?, what: String): Int {',
        '        val d = v as? Double ?: throw NacreTypeError("$what must be a color")',
        '        if (d < 0 || d > 0xFFFFFFFFL.toDouble() || d != Math.floor(d)) throw NacreTypeError("$what must be a color")',
        '        return d.toLong().toInt()',
        '    }'],
      flags: [
        '    // Bitmask: JS passes an array of names',
        '    private fun flags(table: EnumTable<Int>, v: Any?, what: String): Int =',
        '        (v as? List<*> ?: throw NacreTypeError("$what must be an array")).fold(0) { bits, n -> bits or table.forProperty(what, n) }'],
      flagNames: [
        '    private fun flagNames(table: EnumTable<Int>, bits: Int): String =',
        '        org.json.JSONArray(table.names.filter { (bits and table.forArgument("", it)) == table.forArgument("", it) }).toString()'],
      jsonText: ['    private fun jsonText(s: String?): String = if (s == null) "null" else JSONObject.quote(s)'],
    };
    for (const key of Object.keys(defs)) if (helpers.has(key)) body.push(...defs[key]);
  }
  body.push('}');

  for (const i of [...imports].sort()) lines.push('import ' + i);
  lines.push('');
  return [...lines, ...body, ''].join('\n');
}

// Nested classes are written Outer.Inner in Kotlin; import the outer one
function importOf(fqn) {
  const parts = fqn.split('.');
  const idx = parts.findIndex((s) => /^[A-Z]/.test(s));
  return parts.slice(0, idx + 1).join('.');
}
function kotlinRef(cls) {
  return cls.outer ? kotlinRef({ name: cls.outer, outer: null, simpleName: cls.outer.slice(cls.outer.lastIndexOf('.') + 1) }) + '.' + cls.simpleName
                   : cls.simpleName;
}
function kotlinType(fqn) {
  const parts = fqn.split('.');
  const idx = parts.findIndex((s) => /^[A-Z]/.test(s));
  return parts.slice(idx).join('.');
}
// android.widget.LinearLayout.VERTICAL → LinearLayout.VERTICAL
function kotlinConst(fqn) {
  return kotlinType(fqn);
}

// ---------------------------------------------------------------- Built-in script

const ARGS = (x) => x.params.map((p) => p.name).join(', ');

function jsConvert(t, expr, what, position) {
  // position: 'property' logs a warning for a misspelled enum; 'argument' throws
  switch (t.kind) {
    case 'boolean': return `Boolean(${expr})`;
    case 'integer': return t.range ? `inRange(toInteger(${expr}, ${what}), ${t.range.from ?? '-Infinity'}, ${t.range.to ?? 'Infinity'}, ${what})` : `toInteger(${expr}, ${what})`;
    case 'number': return t.range ? `inRange(toNumber(${expr}, ${what}), ${t.range.from ?? '-Infinity'}, ${t.range.to ?? 'Infinity'}, ${what})` : `toNumber(${expr}, ${what})`;
    case 'string': return t.nullable ? `toTextOrNull(${expr})` : `toText(${expr})`;
    case 'color': return position === 'property' ? `colorState(${expr}, ${what})` : `colorArgument(${expr}, ${what})`;
    case 'flags': return position === 'property' ? `flagsProperty('${t.table}', ${expr}, ${what})` : `flagsArgument('${t.table}', ${expr}, ${what})`;
    default: return position === 'property' ? `enumProperty('${t.table}', ${expr}, ${what})` : `enumArgument('${t.table}', ${expr}, ${what})`;
  }
}
// The ones that log a warning and return IGNORE
const mayIgnore = (t) => ['enum', 'javaEnum', 'flags', 'color'].includes(t.kind);
const toNative = (t, expr) => (t.kind === 'color' ? `parseColor(${expr})` : expr);

function jsFile({ domain, units, parentOf, kotlinPath }) {
  const out = [];
  out.push(`// ${domain}: ${units.map((u) => u.fqn).join(', ')}. First drafted by bindgen scaffold; handwritten from here on.`);
  out.push(`// The native side is in ${kotlinPath.replace('android/runtime/src/main/kotlin/nacre/runtime/', '')}.`);
  out.push('//');
  out.push('// TODO Describe this group and where it differs from Java.');
  out.push('(function (ctx) {');
  out.push("  'use strict';");
  out.push('');
  out.push('  const {');
  for (const name of ['EventTarget', 'IGNORE', 'attachedNative', 'colorState', 'constructNative', 'define', 'defineNativeClass',
    'defineViewState', 'describeValue', 'enumArgument', 'enumProperty', 'nativeCall', 'nativeClassCallObject', 'nativeClassCallValue',
    'nativeGet', 'nativeSet', 'parseColor', 'requireAttached', 'toInteger', 'toText', 'toTextOrNull']) out.push(`    ${name},`);
  out.push('  } = ctx;');
  const globals = [...new Set([...units.filter((u) => u.existing).map((u) => u.js),
    ...units.map((u) => parentOf(u)).filter((p) => p && p !== 'EventTarget' && !units.some((u) => u.js === p && !u.existing))])].sort();
  if (globals.length > 0) out.push(`  const { ${globals.join(', ')} } = globalThis;`);
  out.push('');
  out.push('  // ---- Argument conversion (per Web IDL) ----');
  out.push('');
  out.push('  function toNumber(v, what) {');
  out.push('    const n = Number(v);');
  out.push("    if (!Number.isFinite(n)) throw new TypeError(what + ': expected a finite number, got ' + describeValue(v));");
  out.push('    return n;');
  out.push('  }');
  out.push('  function inRange(n, from, to, what) {');
  out.push("    if (n < from || n > to) throw new RangeError(what + ': ' + n + ' is out of range [' + from + ', ' + to + ']');");
  out.push('    return n;');
  out.push('  }');
  out.push('  function colorArgument(v, what) {');
  out.push('    const argb = parseColor(toText(v));');
  out.push("    if (argb === null) throw new TypeError(what + ': ' + JSON.stringify(toText(v)) + ' is not a valid color');");
  out.push('    return argb;');
  out.push('  }');
  out.push('  // Bitmask: an array of names. In a property, one unknown name makes the whole assignment a no-op');
  out.push('  function flagsProperty(table, v, what) {');
  out.push("    if (!Array.isArray(v)) throw new TypeError(what + ': expected an array of names, got ' + describeValue(v));");
  out.push('    for (const name of v) if (enumProperty(table, name, what) === IGNORE) return IGNORE;');
  out.push('    return v.map(String);');
  out.push('  }');
  out.push('  function flagsArgument(table, v, what) {');
  out.push("    if (!Array.isArray(v)) throw new TypeError(what + ': expected an array of names, got ' + describeValue(v));");
  out.push('    return v.map((name) => enumArgument(table, name, what));');
  out.push('  }');
  out.push('  function requireArgs(args, count, what) {');
  out.push('    if (args.length < count) {');
  out.push("      throw new TypeError(\"Failed to execute '\" + what + \"': \" + count + ' argument' + (count > 1 ? 's' : '') +");
  out.push("                          ' required, but only ' + args.length + ' present.');");
  out.push('    }');
  out.push('  }');

  for (const u of units) {
    out.push('');
    out.push(`  // ---- ${u.js} (${u.fqn}) ----`);
    out.push('');
    const target = u.view ? 'standIn' : 'this';
    const getterBody = (p) => (u.view
      ? `const standIn = attachedNative(this); return standIn === null ? null : nativeGet(standIn, '${p.name}');`
      : `return nativeGet(this, '${p.name}');`);
    const methodBody = (x, indent) => {
      const lines = [];
      if (x.params.length > 0) lines.push(`requireArgs(arguments, ${x.params.length}, '${x.name}');`);
      if (u.view) lines.push(`const standIn = requireAttached(this, '${x.name}');`);
      const args = x.params.map((p) => jsConvert({ ...p.type, table: p.table }, p.name, `'${x.name}'`, 'argument')).join(', ');
      lines.push(`return nativeCall(${target}, '${x.name}', [${args}]);`);
      return lines.map((l) => indent + l);
    };
    const staticBody = (x, indent) => {
      const lines = [];
      if (x.params.length > 0) lines.push(`requireArgs(arguments, ${x.params.length}, '${x.name}');`);
      const args = x.params.map((p) => jsConvert({ ...p.type, table: p.table }, p.name, `'${x.name}'`, 'argument')).join(', ');
      lines.push(`return ${x.returns.kind === 'object' ? 'nativeClassCallObject' : 'nativeClassCallValue'}('${u.js}', '${x.name}', [${args}]);`);
      return lines.map((l) => indent + l);
    };
    // Classes that are not views: properties cross the bridge directly. Setter-only ones read back
    // the value JS wrote
    const plainProperty = (p, indent, inClass) => {
      const t = { ...p.type, table: p.table };
      const lines = [];
      let setBody;
      if (mayIgnore(t)) {
        const conv = jsConvert(t, 'v', `'${p.name}'`, 'property');
        setBody = [`const value = ${conv};`, `if (value !== IGNORE) nativeSet(this, '${p.name}', ${toNative(t, 'value')});`];
      } else if (t.range) {
        // The value range is written in the setter, so it is obvious that it throws
        const n = t.kind === 'integer' ? `toInteger(v, '${p.name}')` : `toNumber(v, '${p.name}')`;
        const from = t.range.from ?? -Infinity;
        const to = t.range.to ?? Infinity;
        setBody = [`const n = ${n};`,
          `if (n < ${from} || n > ${to}) throw new RangeError('${p.name}: ' + n + ' is out of range [${from}, ${to}]');`,
          `nativeSet(this, '${p.name}', n);`];
      } else {
        setBody = [`nativeSet(this, '${p.name}', ${jsConvert(t, 'v', `'${p.name}'`, 'property')});`];
      }
      let getBody = [`return nativeGet(this, '${p.name}');`];
      if (!p.getter) getBody = ['// TODO setter only: read back the value JS wrote (store it on this object)', 'return null;'];
      else if (t.kind === 'color') getBody = ['// TODO native reads back an ARGB integer: a color must read back as the exact string written', `return nativeGet(this, '${p.name}');`];
      if (p.since) lines.push(`// TODO only since API ${Math.ceil(p.since)}: how to report it missing on older systems`);
      const block = (head, body) => (body.length === 1 ? [`${head} { ${body[0]} }`] : [`${head} {`, ...body.map((l) => '  ' + l), '}']);
      if (inClass) {
        lines.push(...block(`get ${p.name}()`, getBody));
        if (!p.readonly) lines.push(...block(`set ${p.name}(v)`, setBody));
      } else {
        lines.push(`Object.defineProperty(${u.js}.prototype, '${p.name}', {`);
        lines.push('  get() {', ...getBody.map((l) => '    ' + l), '  },');
        if (!p.readonly) lines.push('  set(v) {', ...setBody.map((l) => '    ' + l), '  },');
        lines.push('  enumerable: false,', '  configurable: true,', '});');
      }
      return lines.map((l) => indent + l);
    };

    if (!u.existing) {
      const parent = parentOf(u);
      out.push(`  class ${u.js}${parent ? ' extends ' + parent : ''} {`);
      if (!u.view) {
        const noArg = u.cls.constructors.some((c) => c.params.length === 0) && !u.cls.abstract;
        out.push('    constructor() {');
        if (parent) out.push('      super();');
        if (noArg) out.push(`      constructNative(this, new.target, '${u.js}', []);`);
        else {
          out.push('      // TODO constructor: if the Java constructor takes parameters, merge them into an options object;',
                   '      // if the system creates it, keep this line');
          out.push(`      throw new TypeError('Illegal constructor: ${u.js} is created by the system, not by new');`);
        }
        out.push('    }');
      }
      for (const p of u.properties) {
        if (u.view && !p.readonly) continue; // writable view properties are registered as state, after the class
        if (u.view) out.push(`    // Layout value: null while free${p.since ? `. TODO only since API ${Math.ceil(p.since)}` : ''}`, `    get ${p.name}() { ${getterBody(p)} }`);
        else out.push(...plainProperty(p, '    ', true));
      }
      for (const x of u.methods) {
        if (x.since) out.push(`    // TODO only since API ${Math.ceil(x.since)}: how to report it missing on older systems`);
        out.push(`    ${x.name}(${ARGS(x)}) {`, ...methodBody(x, '      '), '    }');
      }
      for (const x of u.statics) out.push(`    static ${x.name}(${ARGS(x)}) {`, ...staticBody(x, '      '), '    }');
      out.push('  }');
      out.push(`  defineNativeClass('${u.js}', ${u.js});`);
    } else {
      for (const p of u.properties) {
        if (u.view && !p.readonly) continue;
        if (u.view) {
          out.push(`  Object.defineProperty(${u.js}.prototype, '${p.name}', {`);
          out.push(`    get() { ${getterBody(p)} },`, '    enumerable: false,', '    configurable: true,', '  });');
        } else out.push(...plainProperty(p, '  ', false));
      }
      for (const x of u.methods) {
        out.push(`  define(${u.js}.prototype, '${x.name}', function ${x.name}(${ARGS(x)}) {`, ...methodBody(x, '    '), '  });');
      }
      for (const x of u.statics) {
        out.push(`  define(${u.js}, '${x.name}', function ${x.name}(${ARGS(x)}) {`, ...staticBody(x, '    '), '  });');
      }
    }

    if (u.view) {
      for (const p of u.properties.filter((x) => !x.readonly)) {
        const t = { ...p.type, table: p.table };
        out.push('');
        out.push(`  defineViewState(${u.js}, '${p.name}', {`);
        out.push('    order: 800,');
        out.push(`    initial: ${placeholder(t)}, // TODO default value: must equal the default of a new native object; measure, then fill in`);
        if (t.kind === 'integer' || t.kind === 'number') {
          out.push("    // TODO unit: lengths on screen are dp (add units: 'dp', use px(page, value) in apply); other quantities as is");
        }
        if (p.since) out.push(`    // TODO only since API ${Math.ceil(p.since)}: how to report it missing on older systems`);
        if (t.kind === 'color') out.push('    convert: colorState,');
        else if (t.kind === 'boolean') out.push('    convert: (v) => Boolean(v),');
        else if (t.kind === 'string') out.push(`    convert: (v) => ${t.nullable ? 'toTextOrNull' : 'toText'}(v),`);
        else out.push(`    convert: (v, what) => ${jsConvert(t, 'v', 'what', 'property')},`);
        out.push(`    apply: (standIn, value) => nativeSet(standIn, '${p.name}', ${toNative(t, 'value')}),`);
        out.push('  });');
      }
    }
  }
  out.push('})');
  out.push('');
  return out.join('\n');
}

function placeholder(t) {
  switch (t.kind) {
    case 'boolean': return 'false';
    case 'integer': case 'number': return '0';
    case 'string': return t.nullable ? 'null' : "''";
    case 'color': return "'#000000'";
    case 'flags': return '[]';
    default: return `'${t.values[0]}'`;
  }
}

// ---------------------------------------------------------------- Acceptance tests

function sample(t) {
  switch (t.kind) {
    case 'boolean': return 'true';
    case 'integer': return t.range && t.range.to !== undefined ? String(t.range.to) : '2';
    case 'number': return t.range && t.range.to !== undefined ? String(t.range.to / 2) : '1.5';
    case 'string': return "'abc'";
    case 'color': return "'#ff0000'";
    case 'flags': return `['${t.values[t.values.length - 1]}']`;
    default: return `'${t.values[t.values.length > 1 ? 1 : 0]}'`;
  }
}

function stepFile({ domain, Domain, units }) {
  const out = [];
  out.push(`// ${domain}: first drafted by bindgen scaffold; handwritten from here on.`);
  out.push('//');
  out.push('// Only a read-write round trip for each writable property. Write assertions on default values',
           '// and real use after measuring them on a phone.');
  out.push('');
  out.push('/** @param {import("../main.js").StepContext} ctx */');
  out.push(`export async function step${Domain}(ctx) {`);
  out.push('  const { assert } = ctx;');
  out.push(`  console.log('--- ${domain} ---');`);
  const used = new Set();
  for (const u of units) {
    const writable = u.properties.filter((p) => !p.readonly && !p.since);
    if (writable.length === 0) continue;
    let v = u.js.charAt(0).toLowerCase();
    if (used.has(v)) v = lowerFirst(u.js);
    used.add(v);
    const canNew = u.view || (u.cls.constructors.some((c) => c.params.length === 0) && !u.cls.abstract);
    out.push('');
    if (!canNew) {
      out.push(`  // TODO ${u.js} cannot be created with new: get one from elsewhere and verify it`);
      continue;
    }
    out.push(`  const ${v} = new ${u.js}();`);
    for (const p of writable) {
      const t = p.type;
      const value = sample(t);
      out.push(`  ${v}.${p.name} = ${value};`);
      out.push(t.kind === 'flags'
        ? `  assert('${u.js}：${p.name} 写了读回来', JSON.stringify(${v}.${p.name}), JSON.stringify(${value}));`
        : `  assert('${u.js}：${p.name} 写了读回来', ${v}.${p.name}, ${value});`);
      if (t.kind === 'enum' || t.kind === 'javaEnum') {
        out.push(`  ${v}.${p.name} = 'noSuchName';`);
        out.push(`  assert('${u.js}：${p.name} 写错了名字，值不变', ${v}.${p.name}, ${value});`);
      }
    }
  }
  out.push('}');
  out.push('');
  return out.join('\n');
}

// ---------------------------------------------------------------- Checklist for a person

const WHY = {
  overloaded: 'Overloaded: merge into one method that takes options',
  listener: 'Listener: turn it into an event, named after what the user did',
  mismatch: 'The getter and setter have different Java types',
  object: 'Object type: ownership must be recorded by hand (own / ownOne / disown)',
  type: 'The type rules do not recognize it',
  constructor: 'Constructor takes parameters: views take no arguments to new; other classes take options',
};

function notesFile({ domain, Domain, units, todo, paths }) {
  const out = [];
  out.push(`# ${domain}: what to do after the draft`);
  out.push('');
  out.push('Written by bindgen scaffold; not under version control. Files written:');
  out.push('');
  for (const p of [paths.kotlin, paths.js, paths.step]) out.push('- `' + p + '`');
  out.push('');
  out.push('## Add one line to each entry point');
  out.push('');
  out.push(`- \`android/runtime/src/main/kotlin/nacre/runtime/Domains.kt\`: register \`${Domain}Domain\``);
  out.push(`- \`acceptance-android/src/main.js\`: register \`step${Domain}\``);
  out.push('- The design notes: add a section for this group (how it is implemented, where it differs from iOS, measurements)');
  out.push('');
  out.push('## Written, but needs finishing by hand');
  out.push('');
  out.push('- View state: measure `initial` on a newly created native object; the units of numbers; `order`');
  out.push('- Members only available from API 31 on: how to report them missing on older systems');
  out.push('- The acceptance step only has read-write round trips: write default values and real use after measuring them on a phone');
  out.push('- Enum names: the mechanical rules dropped the shared prefix; check that the results read well');
  out.push('');
  out.push('## Members not written');
  out.push('');
  if (todo.length === 0) out.push('None.');
  for (const t of todo) out.push(`- \`${t.cls}.${t.member}\`: ${WHY[t.reason] || t.reason}. \`${t.java}\``);
  out.push('');
  out.push(`Classes: ${units.map((u) => u.js + (u.existing ? ' (already handwritten; only what it lacked was added)' : '')).join(', ')}`);
  out.push('');
  return out.join('\n');
}
