// Comparison: for each bound class, the members Java has that JS does not yet have; also measures
// how much the mechanical rules get right.
//
// "Matched" means a name computed by the mechanical rules also exists in the hand-written code;
// "only hand-written" means it exists in the hand-written code but the rules cannot compute it
// (merged, renamed, added by us, on-properties for events and the like); "missing" means the rules
// compute it, it is not in the hand-written code, and it is not listed in overrides.json's exclude;
// "needs review" means the rules do not decide it (overloads, listeners, getters and setters with
// different types).
import { findClass, membersOf } from './rules.mjs';

/**
 * @param {{ classes: any[] }} api result of extract
 * @param {{ classes: Map<string, any>, java: Map<string, string> }} surface result of readSurface
 * @param {{ exclude?: Record<string, string[]> }} overrides
 * @param {{ minSdk: number }} options
 */
export function report(api, surface, overrides, { minSdk }) {
  const exclude = (overrides && overrides.exclude) || {};
  const classes = [];
  const unresolved = [];
  for (const js of [...surface.classes.keys()].sort()) {
    const java = surface.java.get(js);
    if (!java || !findClass(api, java)) { unresolved.push(js); continue; }
    const handwritten = surface.classes.get(js);
    const own = new Set([...handwritten.members, ...handwritten.statics]);
    const skip = new Set(exclude[java] || []);
    const m = membersOf(api, java, { minSdk });

    const mechanical = [];
    for (const p of m.properties) {
      if ((p.getter && skip.has(p.getter)) || (p.setter && skip.has(p.setter))) continue;
      mechanical.push({ js: p.name, java: p.java, kind: p.readonly ? 'readonly' : 'property', since: p.since });
    }
    for (const x of m.methods) {
      if (skip.has(x.name)) continue;
      mechanical.push({ js: x.name, java: x.java, kind: x.static ? 'static' : 'method', since: x.since });
    }
    const names = new Set(mechanical.map((x) => x.js));
    // The hand-written code redefines a superclass member on the subclass (paddingTop on TextView):
    // what is computable on the superclass also counts as matched
    const fromAncestors = ancestorNames(api, java, minSdk);
    const matched = [...mechanical.filter((x) => own.has(x.js)).map((x) => x.js),
      ...[...own].filter((n) => !names.has(n) && fromAncestors.has(n))];
    const missing = mechanical.filter((x) => !own.has(x.js));
    // Needs review: those that already have a member of the same name in the hand-written code
    // count as handled (the overloads were merged into one method)
    const todo = m.todo.filter((t) => !skip.has(t.member) && !own.has(t.member));
    const onlyHandwritten = [...own].filter((n) => !names.has(n) && !fromAncestors.has(n)).sort();
    const count = (reason) => m.skipped.filter((x) => x.reason === reason).length;
    classes.push({ js, java, matched, onlyHandwritten, missing, todo,
                   skipped: { deprecated: count('deprecated'), inherited: count('inherited'), callback: count('callback') } });
  }
  const sum = (key) => classes.reduce((n, c) => n + c[key].length, 0);
  return {
    classes, unresolved,
    totals: { classes: classes.length, matched: sum('matched'), onlyHandwritten: sum('onlyHandwritten'),
              missing: sum('missing'), todo: sum('todo') },
  };
}

function ancestorNames(api, java, minSdk) {
  const out = new Set();
  const seen = new Set();
  const visit = (name) => {
    const c = name && !seen.has(name) ? findClass(api, name) : null;
    if (!c) return;
    seen.add(name);
    const m = membersOf(api, name, { minSdk });
    for (const p of m.properties) out.add(p.name);
    for (const x of m.methods) out.add(x.name);
    visit(c.super);
    for (const i of c.interfaces) visit(i);
  };
  const self = findClass(api, java);
  visit(self.super);
  for (const i of self.interfaces) visit(i);
  return out;
}

const kinds = { property: 'property', readonly: 'read-only', method: 'method', static: 'static method' };

export function reportMarkdown(r) {
  const t = r.totals;
  const handwritten = t.matched + t.onlyHandwritten;
  const lines = [
    '# Members missing from the bound classes',
    '',
    'Written by bindgen report; not under version control.',
    '',
    `${t.classes} classes: ${handwritten} handwritten members, of which the mechanical rules produce the same name for ${t.matched} (matched)` +
      (handwritten > 0 ? ` (${(t.matched / handwritten * 100).toFixed(1)}%)` : '') +
      `; ${t.missing} missing; ${t.todo} need review.`,
    '',
  ];
  if (r.unresolved.length > 0) {
    lines.push('No matching class in android.jar (our own, or from AndroidX): ' + r.unresolved.map((n) => '`' + n + '`').join(', '), '');
  }
  for (const c of r.classes) {
    lines.push(`## ${c.js} (${c.java})`, '');
    lines.push(`Matched ${c.matched.length}, only handwritten ${c.onlyHandwritten.length}, missing ${c.missing.length}, ` +
               `need review ${c.todo.length}. Not counted: ${c.skipped.deprecated} deprecated, ${c.skipped.inherited} overriding a superclass, ` +
               `${c.skipped.callback} called by the system.`, '');
    if (c.missing.length > 0) {
      lines.push('Missing:', '');
      for (const x of c.missing) {
        lines.push(`- \`${x.js}\` (${kinds[x.kind]}): \`${x.java}\`` + (x.since ? `, since API ${x.since}` : ''));
      }
      lines.push('');
    }
    if (c.todo.length > 0) {
      const why = { overloaded: 'overloaded', listener: 'listener', mismatch: 'getter and setter types differ' };
      lines.push('Needs review:', '');
      for (const x of c.todo) lines.push(`- \`${x.member}\` (${why[x.reason] || x.reason}): \`${x.java}\``);
      lines.push('');
    }
    if (c.onlyHandwritten.length > 0) {
      lines.push('Only handwritten: ' + c.onlyHandwritten.map((n) => '`' + n + '`').join(', '), '');
    }
  }
  return lines.join('\n');
}
