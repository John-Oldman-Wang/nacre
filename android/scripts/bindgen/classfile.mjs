// Reads a .class file: class name, superclass, member signatures, access flags, constant values,
// deprecation marks, nullability annotations.
//
// The format is in chapter 4 of the JVM specification. Only what bindgen needs is read: method
// bodies, line numbers and the like are skipped. android.jar is a stub: every method body is throw
// new RuntimeException("Stub!"), but the signatures and annotations are complete.

const ACC = {
  PUBLIC: 0x0001, PROTECTED: 0x0004, STATIC: 0x0008, FINAL: 0x0010,
  BRIDGE: 0x0040, INTERFACE: 0x0200, ABSTRACT: 0x0400, SYNTHETIC: 0x1000,
  ANNOTATION: 0x2000, ENUM: 0x4000,
};

// Nullability annotations: android.jar uses android.annotation's; somewhat older APIs use
// androidx's two Recently* ones
const NULLABLE = new Set(['android.annotation.Nullable', 'androidx.annotation.RecentlyNullable', 'androidx.annotation.Nullable']);
const NONNULL = new Set(['android.annotation.NonNull', 'androidx.annotation.RecentlyNonNull', 'androidx.annotation.NonNull']);

const PRIMITIVE = { B: 'byte', C: 'char', D: 'double', F: 'float', I: 'int', J: 'long', S: 'short', Z: 'boolean', V: 'void' };

// Internal name (android/view/View$OnClickListener) -> Java notation
// (android.view.View.OnClickListener)
export const javaName = (internal) => internal.replace(/[/$]/g, '.');

/** Reads one type descriptor starting at i; returns [type, next position] */
function readType(desc, i) {
  let dims = 0;
  while (desc[i] === '[') { dims++; i++; }
  let type;
  if (desc[i] === 'L') {
    const end = desc.indexOf(';', i);
    type = javaName(desc.slice(i + 1, end));
    i = end + 1;
  } else {
    type = PRIMITIVE[desc[i]];
    if (type === undefined) throw new Error('bad type descriptor: ' + desc);
    i++;
  }
  return [type + '[]'.repeat(dims), i];
}

/** (ILjava/lang/String;)V → { params: ['int', 'java.lang.String'], returns: 'void' } */
export function parseMethodDescriptor(desc) {
  if (desc[0] !== '(') throw new Error('bad method descriptor: ' + desc);
  const params = [];
  let i = 1;
  while (desc[i] !== ')') {
    const [t, next] = readType(desc, i);
    params.push(t);
    i = next;
  }
  const [returns] = readType(desc, i + 1);
  return { params, returns };
}

/**
 * @param {Buffer} buf
 */
export function parseClass(buf) {
  let p = 0;
  const u1 = () => buf[p++];
  const u2 = () => { const v = buf.readUInt16BE(p); p += 2; return v; };
  const u4 = () => { const v = buf.readUInt32BE(p); p += 4; return v; };

  if (u4() !== 0xCAFEBABE) throw new Error('not a class file');
  p += 4; // version

  // ---- Constant pool ----
  const count = u2();
  const pool = new Array(count);
  for (let i = 1; i < count; i++) {
    const tag = u1();
    switch (tag) {
      case 1: { const len = u2(); pool[i] = { tag, text: buf.toString('utf8', p, p + len) }; p += len; break; }
      case 3: pool[i] = { tag, value: buf.readInt32BE(p) }; p += 4; break;
      case 4: pool[i] = { tag, value: buf.readFloatBE(p) }; p += 4; break;
      case 5: pool[i] = { tag, value: Number(buf.readBigInt64BE(p)) }; p += 8; i++; break;
      case 6: pool[i] = { tag, value: buf.readDoubleBE(p) }; p += 8; i++; break;
      case 7: case 8: case 16: case 19: case 20: pool[i] = { tag, ref: u2() }; break;
      case 9: case 10: case 11: case 12: case 17: case 18: pool[i] = { tag }; p += 4; break;
      case 15: pool[i] = { tag }; p += 3; break;
      default: throw new Error('bad constant pool tag ' + tag);
    }
  }
  const utf8 = (i) => pool[i].text;
  const className = (i) => (i === 0 ? null : utf8(pool[i].ref));
  const constant = (i) => {
    const c = pool[i];
    return c.tag === 8 ? utf8(c.ref) : c.value;
  };

  // ---- Annotations: only the type names are needed ----
  function skipElementValue() {
    const tag = String.fromCharCode(u1());
    if ('BCDFIJSZsc'.includes(tag)) p += 2;
    else if (tag === 'e') p += 4;
    else if (tag === '@') readAnnotation();
    else if (tag === '[') { const n = u2(); for (let i = 0; i < n; i++) skipElementValue(); }
    else throw new Error('bad annotation element tag ' + tag);
  }
  function readAnnotation() {
    const type = utf8(u2());
    const pairs = u2();
    for (let i = 0; i < pairs; i++) { p += 2; skipElementValue(); }
    return type.startsWith('L') ? javaName(type.slice(1, -1)) : type;
  }
  const readAnnotations = () => {
    const n = u2();
    const names = [];
    for (let i = 0; i < n; i++) names.push(readAnnotation());
    return names;
  };
  const nullability = (names) => {
    if (names.some((n) => NULLABLE.has(n))) return true;
    if (names.some((n) => NONNULL.has(n))) return false;
    return null;
  };

  // A set of attributes: returns the kinds it recognizes
  function readAttributes() {
    const n = u2();
    const out = { deprecated: false, annotations: [], paramAnnotations: null, constantValue: undefined, innerClasses: null,
                  methodParameters: null, locals: null };
    for (let i = 0; i < n; i++) {
      const name = utf8(u2());
      const len = u4();
      const end = p + len;
      if (name === 'Deprecated') out.deprecated = true;
      else if (name === 'ConstantValue') out.constantValue = constant(u2());
      else if (name === 'RuntimeVisibleAnnotations' || name === 'RuntimeInvisibleAnnotations') {
        out.annotations.push(...readAnnotations());
      } else if (name === 'RuntimeVisibleParameterAnnotations' || name === 'RuntimeInvisibleParameterAnnotations') {
        const params = u1();
        const list = out.paramAnnotations || [];
        for (let k = 0; k < params; k++) list[k] = (list[k] || []).concat(readAnnotations());
        out.paramAnnotations = list;
      } else if (name === 'MethodParameters') {
        // Only present with javac -parameters; in android.jar the names are empty, so parameter
        // names come from the local variable table below
        const k = u1();
        out.methodParameters = [];
        for (let j = 0; j < k; j++) { const idx = u2(); p += 2; out.methodParameters.push(idx === 0 ? null : utf8(idx)); }
      } else if (name === 'Code') {
        // The stub's method body is useless; only its local variable table is needed: the parameter
        // names are there (android.jar is compiled with -g)
        p += 4;
        const codeLength = u4();
        p += codeLength;
        const handlers = u2();
        p += handlers * 8;
        const inner = readAttributes();
        out.locals = inner.locals;
      } else if (name === 'LocalVariableTable') {
        const k = u2();
        out.locals = new Map();
        for (let j = 0; j < k; j++) {
          const startPc = u2(); p += 2;
          const local = utf8(u2()); p += 2;
          const slot = u2();
          if (startPc === 0 && !out.locals.has(slot)) out.locals.set(slot, local);
        }
      } else if (name === 'InnerClasses') {
        const k = u2();
        out.innerClasses = [];
        for (let j = 0; j < k; j++) {
          const inner = className(u2());
          const outer = className(u2());
          const simple = u2();
          const access = u2();
          out.innerClasses.push({ inner: javaName(inner), outer: outer && javaName(outer),
                                  simpleName: simple === 0 ? null : utf8(simple), access });
        }
      }
      p = end;
    }
    if (out.annotations.includes('java.lang.Deprecated')) out.deprecated = true;
    return out;
  }

  const access = u2();
  const name = javaName(className(u2()));
  const superName = className(u2());
  const interfaces = [];
  for (let n = u2(); n > 0; n--) interfaces.push(javaName(className(u2())));

  const fields = [];
  for (let n = u2(); n > 0; n--) {
    const flags = u2();
    const fieldName = utf8(u2());
    const [type] = readType(utf8(u2()), 0);
    const attrs = readAttributes();
    fields.push({
      name: fieldName, type,
      public: (flags & ACC.PUBLIC) !== 0, protected: (flags & ACC.PROTECTED) !== 0,
      static: (flags & ACC.STATIC) !== 0, final: (flags & ACC.FINAL) !== 0,
      enum: (flags & ACC.ENUM) !== 0, synthetic: (flags & ACC.SYNTHETIC) !== 0,
      value: attrs.constantValue, deprecated: attrs.deprecated,
    });
  }

  const methods = [];
  for (let n = u2(); n > 0; n--) {
    const flags = u2();
    const methodName = utf8(u2());
    const descriptor = utf8(u2());
    const { params, returns } = parseMethodDescriptor(descriptor);
    const attrs = readAttributes();
    // There may be fewer parameter annotations than parameters in the descriptor (an inner class
    // constructor has an extra outer object): align from the end
    const paramNullable = params.map((_, k) => {
      const list = attrs.paramAnnotations;
      if (!list) return null;
      const idx = k - (params.length - list.length);
      return idx < 0 ? null : nullability(list[idx] || []);
    });
    // Parameter names: use MethodParameters if it has names, otherwise look up the local variable
    // table by slot (long and double take two slots)
    let slot = (flags & ACC.STATIC) !== 0 ? 0 : 1;
    const paramNames = params.map((type, k) => {
      const fromAttr = attrs.methodParameters && attrs.methodParameters[k];
      const fromLocals = attrs.locals ? attrs.locals.get(slot) : undefined;
      slot += type === 'long' || type === 'double' ? 2 : 1;
      return fromAttr || fromLocals || null;
    });
    methods.push({
      name: methodName, descriptor, params, paramNames, returns,
      public: (flags & ACC.PUBLIC) !== 0, protected: (flags & ACC.PROTECTED) !== 0,
      static: (flags & ACC.STATIC) !== 0, abstract: (flags & ACC.ABSTRACT) !== 0,
      final: (flags & ACC.FINAL) !== 0,
      synthetic: (flags & ACC.SYNTHETIC) !== 0, bridge: (flags & ACC.BRIDGE) !== 0,
      deprecated: attrs.deprecated, paramNullable, returnNullable: nullability(attrs.annotations),
    });
  }

  const attrs = readAttributes();
  return {
    name, super: superName && javaName(superName), interfaces,
    public: (access & ACC.PUBLIC) !== 0, final: (access & ACC.FINAL) !== 0,
    interface: (access & ACC.INTERFACE) !== 0, abstract: (access & ACC.ABSTRACT) !== 0,
    annotation: (access & ACC.ANNOTATION) !== 0, enum: (access & ACC.ENUM) !== 0,
    synthetic: (access & ACC.SYNTHETIC) !== 0,
    deprecated: attrs.deprecated,
    innerClasses: attrs.innerClasses || [],
    fields, methods,
  };
}
