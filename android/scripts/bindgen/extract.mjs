// android.jar + annotations.zip + api-versions.xml -> a neutral API description. Only records what
// the SDK says, without applying our rules (that is rules.mjs's job).
//
// All three are under platforms/android-XX/ in the SDK:
// - android.jar: class files (stubs). Signatures, access flags, constant values, deprecation marks,
//   some nullability annotations
// - data/annotations.zip: one XML per package, recording which int parameter corresponds to which
//   group of constants (@IntDef, marked whether it is a bitmask),
//   @ColorInt, value ranges (@FloatRange / @IntRange). These annotations have source retention only
//     and are not in the class files
// - data/api-versions.xml: the version in which each class and member was added, and from which it
//   is deprecated
//
// Units (pixels or dp) are in none of them: @Px in the sources also has source retention only, and
// the SDK does not carry it.
import { readZip } from './zip.mjs';
import { parseClass } from './classfile.mjs';

const ACC_PUBLIC = 0x0001;
const ACC_STATIC = 0x0008;

/**
 * @param {{ jar: Buffer, annotations?: Buffer, apiVersions?: string, packages?: string[] }} input
 *   packages: which packages to include, written as prefixes ('android.'). Defaults to android.*
 *   only
 */
export function extractAndroid({ jar, annotations, apiVersions, packages = ['android.'] }) {
  const prefixes = packages.map((p) => p.replace(/\./g, '/'));
  const versions = apiVersions ? parseApiVersions(apiVersions) : { classes: new Map(), min: 1 };
  const marks = annotations ? parseAnnotationsZip(annotations) : new Map();

  const parsed = [];
  for (const [path, read] of readZip(jar)) {
    if (!path.endsWith('.class') || !prefixes.some((p) => path.startsWith(p))) continue;
    parsed.push(parseClass(read()));
  }

  const classes = [];
  for (const info of parsed) {
    const self = info.innerClasses.find((ic) => ic.inner === info.name);
    // Whether a nested class is public is decided by its own entry in InnerClasses; anonymous and
    // local classes have no simple name
    if (self && (self.simpleName === null || (self.access & ACC_PUBLIC) === 0)) continue;
    if (!self && !info.public) continue;
    if (info.annotation || info.synthetic) continue;

    const outer = self ? self.outer : null;
    const isStaticNested = self ? (self.access & ACC_STATIC) !== 0 : true;
    const version = versions.classes.get(info.name) || null;
    const classSince = version && version.since !== null ? version.since : versions.min;
    const dep = (fromFile, v) => (v && v.deprecated !== null ? v.deprecated : (fromFile ? true : null));
    const memberVersion = (key) => (version ? version.members.get(key) : undefined) || null;

    const fields = info.fields
      .filter((f) => f.public && !f.synthetic)
      .map((f) => {
        const v = memberVersion('f:' + f.name);
        return {
          name: f.name, type: f.type, static: f.static, final: f.final,
          value: f.value === undefined ? null : f.value,
          since: v && v.since !== null ? v.since : classSince,
          deprecated: dep(f.deprecated, v),
        };
      });

    const callable = (m, isConstructor) => {
      const v = memberVersion('m:' + m.name + m.descriptor);
      let params = m.params.map((type, k) => ({ name: m.paramNames[k] || 'arg' + k, type, nullable: m.paramNullable[k] }));
      // A non-static inner class: the first constructor parameter is the outer object, which cannot
      // be written in Java; drop it
      if (isConstructor && !isStaticNested && outer && params.length > 0 && params[0].type === outer) params = params.slice(1);
      const key = info.name + ' ' + (isConstructor ? info.name.slice(info.name.lastIndexOf('.') + 1) : m.name) +
                  '(' + params.map((p) => p.type).join(',') + ')';
      params.forEach((p, k) => Object.assign(p, marks.get(key + ' ' + k) || {}));
      const out = {
        params,
        since: v && v.since !== null ? v.since : classSince,
        deprecated: dep(m.deprecated, v),
      };
      if (!isConstructor) {
        out.name = m.name;
        out.returns = { type: m.returns, nullable: m.returnNullable, ...(marks.get(key) || {}) };
        out.static = m.static;
        out.abstract = m.abstract;
      }
      return out;
    };

    const visible = info.methods.filter((m) => m.public && !m.synthetic && !m.bridge);
    classes.push({
      name: info.name,
      simpleName: outer ? info.name.slice(outer.length + 1) : info.name.slice(info.name.lastIndexOf('.') + 1),
      outer,
      package: packageOf(info.name, outer),
      kind: info.enum ? 'enum' : info.interface ? 'interface' : 'class',
      abstract: info.abstract && !info.interface,
      final: info.final,
      static: isStaticNested,
      super: info.super === 'java.lang.Object' || info.super === 'java.lang.Enum' ? null : info.super,
      interfaces: info.interfaces,
      since: classSince,
      deprecated: dep(info.deprecated, version),
      fields,
      enumConstants: info.fields.filter((f) => f.enum).map((f) => f.name),
      constructors: visible.filter((m) => m.name === '<init>').map((m) => callable(m, true)),
      methods: visible.filter((m) => m.name !== '<init>' && m.name !== '<clinit>').map((m) => callable(m, false)),
    });
  }
  classes.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return { classes };
}

function packageOf(name, outer) {
  let top = name;
  if (outer) {
    // The outermost class: keep going outward
    top = outer;
  }
  const parts = top.split('.');
  // The package name is the segments that start with a lowercase letter
  const idx = parts.findIndex((s) => /^[A-Z]/.test(s));
  return parts.slice(0, idx < 0 ? parts.length - 1 : idx).join('.');
}

// ---- api-versions.xml ----

const attr = (text, name) => {
  const m = text.match(new RegExp('\\b' + name + '="([^"]*)"'));
  return m ? m[1] : null;
};
// "33", "36.1" and the extension form "35,0:34" all take the first number
const version = (s) => (s === null ? null : parseFloat(s));
const unescape = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

export function parseApiVersions(text) {
  const classes = new Map();
  const head = text.match(/<api\b[^>]*>/);
  const min = head ? version(attr(head[0], 'min')) || 1 : 1;
  let current = null;
  for (const line of text.split('\n')) {
    const t = line.trim();
    if (t.startsWith('<class ')) {
      current = {
        since: version(attr(t, 'since')), deprecated: version(attr(t, 'deprecated')),
        members: new Map(),
      };
      classes.set(attr(t, 'name').replace(/[/$]/g, '.'), current);
    } else if (t.startsWith('</class>')) {
      current = null;
    } else if (current && (t.startsWith('<method ') || t.startsWith('<field '))) {
      const key = (t.startsWith('<method ') ? 'm:' : 'f:') + unescape(attr(t, 'name'));
      current.members.set(key, { since: version(attr(t, 'since')), deprecated: version(attr(t, 'deprecated')) });
    }
  }
  return { classes, min };
}

// ---- annotations.zip ----

export function parseAnnotationsZip(buf) {
  const marks = new Map();
  for (const [path, read] of readZip(buf)) {
    if (path.endsWith('.xml')) parseAnnotationsXml(read().toString('utf8'), marks);
  }
  return marks;
}

// An item's name: "class returnType method(param, param) index"; the return value item has no
// index, and constructors have no return type. Keys are normalized to "class method(param,param)"
// plus " index"; generics are removed from parameter types and varargs written as arrays
export function parseAnnotationsXml(text, marks = new Map()) {
  for (const item of text.matchAll(/<item name="([^"]+)">([\s\S]*?)<\/item>/g)) {
    const key = annotationKey(unescape(item[1]));
    if (key === null) continue;
    const found = {};
    for (const a of item[2].matchAll(/<annotation name="([^"]+)"\s*(?:\/>|>([\s\S]*?)<\/annotation>)/g)) {
      const vals = {};
      for (const v of (a[2] || '').matchAll(/<val name="([^"]+)" val="([^"]*)"\s*\/>/g)) vals[v[1]] = unescape(v[2]);
      switch (a[1]) {
        case 'androidx.annotation.IntDef':
        case 'androidx.annotation.LongDef':
          found.intDef = { values: listOf(vals.value), flag: vals.flag === 'true' };
          break;
        case 'androidx.annotation.StringDef':
          found.stringDef = { values: listOf(vals.value) };
          break;
        case 'androidx.annotation.ColorInt':
        case 'androidx.annotation.ColorLong':
          found.colorInt = true;
          break;
        case 'androidx.annotation.FloatRange':
        case 'androidx.annotation.IntRange': {
          const range = {};
          if (vals.from !== undefined) range.from = parseFloat(vals.from);
          if (vals.to !== undefined) range.to = parseFloat(vals.to);
          found.range = range;
          break;
        }
        default:
          break;
      }
    }
    if (Object.keys(found).length > 0) marks.set(key, { ...(marks.get(key) || {}), ...found });
  }
  return marks;
}

const listOf = (s) => (s || '').replace(/^\{|\}$/g, '').split(',').map((x) => x.trim()).filter((x) => x !== '');

function stripGenerics(type) {
  let out = '';
  let depth = 0;
  for (const ch of type) {
    if (ch === '<') depth++;
    else if (ch === '>') depth--;
    else if (depth === 0) out += ch;
  }
  return out.replace(/\.\.\.$/, '[]').trim();
}

function annotationKey(name) {
  const space = name.indexOf(' ');
  if (space < 0) return null;
  const cls = name.slice(0, space);
  const m = name.slice(space + 1).match(/([\w$]+)\(([^()]*)\)(?: (\d+))?$/);
  if (!m) return null; // annotations on fields: not used for now
  // Commas between parameters may also be inside generics; remove generics before splitting
  const params = stripGenerics(m[2]).split(',').map((s) => s.trim()).filter((s) => s !== '');
  return cls + ' ' + m[1] + '(' + params.join(',') + ')' + (m[3] !== undefined ? ' ' + m[3] : '');
}
