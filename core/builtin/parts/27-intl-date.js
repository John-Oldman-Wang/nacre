// Intl.DateTimeFormat: writing dates and times for a locale
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
//
// The bar is the same as for numbers: identical, case by case, to Intl in a web page on the same
// device. Dates are harder to match than numbers (for the same options, two browser engines give
// different results in about a fifth of cases), so this is not "implement the standard on our own"
// but **following WebKit's procedure** (its source is public):
//
//   1. options → a "skeleton" (like yMMMd or jmm: it only says which fields are wanted and how
//      wide), or the ready-made pattern for dateStyle / timeStyle
//   2. have the system turn the skeleton into a pattern following the locale's conventions
//      (y年M月d日, h:mm a)
//   3. rewrite the hour letters in the pattern for the hour cycle
//   4. derive resolvedOptions back from the final pattern (so it says what was actually used)
//
// Step 2 and the formatting itself are in the native layer (NSDateFormatter); the rest is string
// processing, here.
(function (ctx) {
  'use strict';

  const { define } = ctx;
  const {
    Intl, call, info, canonicalizeLocaleList, bestAvailable, getOption, defaultNumberOption,
    supportedLocales, unsupportedMethod,
  } = ctx.intl;

  // ---------- Patterns as strings ----------

  // Cut into pieces: { field: 'MMM' } is a field, { raw: "'at' " } is literal text (the quotes are
  // kept too, so joining back needs no change at all)
  function tokenize(pattern) {
    const out = [];
    let raw = '';
    let i = 0;
    const flush = () => { if (raw !== '') { out.push({ raw }); raw = ''; } };
    while (i < pattern.length) {
      const c = pattern[i];
      if (c === "'") {
        // Text inside quotes is literal; two quotes in a row are one literal quote
        let j = i + 1;
        if (pattern[j] === "'") { raw += "''"; i += 2; continue; }
        while (j < pattern.length) {
          if (pattern[j] === "'") {
            if (pattern[j + 1] === "'") { j += 2; continue; }
            break;
          }
          j++;
        }
        raw += pattern.slice(i, j + 1);
        i = j + 1;
        continue;
      }
      if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z')) {
        let j = i;
        while (j < pattern.length && pattern[j] === c) j++;
        flush();
        out.push({ field: pattern.slice(i, j) });
        i = j;
        continue;
      }
      raw += c;
      i++;
    }
    flush();
    return out;
  }
  const join = (tokens) => tokens.map((t) => (t.field !== undefined ? t.field : t.raw)).join('');
  const isHourChar = (c) => c === 'h' || c === 'H' || c === 'k' || c === 'K';
  const HOUR_CYCLE_OF = { K: 'h11', h: 'h12', H: 'h23', k: 'h24' };
  const HOUR_CHAR_OF = { h11: 'K', h12: 'h', h23: 'H', h24: 'k' };
  const isTwelve = (hourCycle) => hourCycle === 'h11' || hourCycle === 'h12';

  // Pattern → skeleton: keep only the fields, sorted in the canonical order
  const FIELD_ORDER = 'GyYuUrQqMLlwWEecDFgdabBhHkKjJCmsSAzZOvVXx';
  function skeletonOf(pattern) {
    return tokenize(pattern).filter((t) => t.field !== undefined).map((t) => t.field)
      .sort((a, b) => FIELD_ORDER.indexOf(a[0]) - FIELD_ORDER.indexOf(b[0])).join('');
  }
  function hourCycleOfPattern(pattern) {
    for (const t of tokenize(pattern)) {
      if (t.field !== undefined && isHourChar(t.field[0])) return HOUR_CYCLE_OF[t.field[0]];
    }
    return undefined;
  }
  // Replaces the hours in a pattern with the given hour cycle. A one-digit 12-hour hour becomes two
  // digits when switched to 24-hour (WebKit does this: 3 PM becomes 15, never a single digit)
  function replaceHourCycleInPattern(pattern, hourCycle) {
    const target = HOUR_CHAR_OF[hourCycle];
    const to24 = !isTwelve(hourCycle);
    const tokens = tokenize(pattern);
    for (const t of tokens) {
      if (t.field === undefined || !isHourChar(t.field[0])) continue;
      const from12 = t.field[0] === 'h' || t.field[0] === 'K';
      const length = to24 && from12 && t.field.length === 1 ? 2 : t.field.length;
      t.field = target.repeat(length);
    }
    return join(tokens);
  }

  // ---------- Asking the system for patterns ----------

  const templateCache = new Map();
  function template(localeId, skeleton) {
    const key = localeId + '|' + skeleton;
    let pattern = templateCache.get(key);
    if (pattern === undefined) {
      pattern = call('dateTemplate:', [localeId, skeleton]);
      templateCache.set(key, pattern);
    }
    return pattern;
  }
  // The locale's default hour letter
  function defaultHourChar(localeId) {
    for (const t of tokenize(template(localeId, 'j'))) {
      if (t.field !== undefined && isHourChar(t.field[0])) return t.field[0];
    }
    return 'H';
  }
  const countHours = (skeleton) => {
    let n = 0;
    for (const c of skeleton) if (c === 'j' || isHourChar(c)) n++;
    return n;
  };
  // How many digits the hour is written with.
  //
  // When WebKit asks the system for a pattern it passes an option: the hour's digit count follows
  // what was asked for. The public interface cannot pass that option, so it is adjusted here: two
  // digits wanted means two digits; when one digit is wanted and the system gave two, it cannot
  // simply be shortened. Whether to shorten depends on which format the system matched internally
  // (in Chinese, "hour + two-digit minute" is 3:04, but "hour + one-digit minute" is 03:04). This
  // decision is asked of Swift's date interface, which passes that option internally
  const hourDigitsCache = new Map();
  function matchHourLength(pattern, skeleton, localeId, forced) {
    const want = Math.min(countHours(skeleton), 2);
    if (want === 0) return pattern;
    const tokens = tokenize(pattern);
    const hour = tokens.find((t) => t.field !== undefined && isHourChar(t.field[0]));
    if (hour === undefined || hour.field.length === want) return pattern;
    if (want === 1) {
      const id = forced === undefined ? localeId
        : localeId + (localeId.includes('@') ? ';' : '@') + 'hours=' + forced;
      const key = id + '|' + skeleton;
      let digits = hourDigitsCache.get(key);
      if (digits === undefined) {
        digits = call('hourDigits:', [skeleton, id]);
        hourDigitsCache.set(key, digits);
      }
      if (digits !== 1) return pattern;
    }
    hour.field = hour.field[0].repeat(want);
    return join(tokens);
  }
  // Skeleton → pattern, with the hour's digit count as asked
  function bestPattern(localeId, skeleton, forced) {
    // In the skeleton handed to the system the hour is written as a single letter: with two in a
    // row the system's interface gives odd results (en-US's jj gives h aaaa). The digit count is
    // adjusted afterwards by the function above
    let single = skeleton.replace(/([jhHkK])\1+/g, '$1');
    // With B (writing the period of the day), j makes the system drop the B; replacing it with the
    // locale's default hour letter makes it right
    if (single.includes('B')) single = single.replace('j', defaultHourChar(localeId));
    return matchHourLength(template(localeId, single), skeleton, localeId, forced);
  }

  // ---------- Options → skeleton ----------

  const WIDTH3 = { narrow: 5, short: 3, long: 4 };
  function buildSkeleton(f, hour12, hourCycle) {
    let s = '';
    if (f.weekday) s += 'E'.repeat(WIDTH3[f.weekday]);
    if (f.era) s += 'G'.repeat(WIDTH3[f.era]);
    if (f.year) s += f.year === '2-digit' ? 'yy' : 'y';
    if (f.month) s += 'M'.repeat({ numeric: 1, '2-digit': 2, short: 3, long: 4, narrow: 5 }[f.month]);
    if (f.day) s += f.day === '2-digit' ? 'dd' : 'd';
    if (f.hour) {
      let c = 'j';   // j: choose 12- or 24-hour by the locale's convention
      if (hour12 !== undefined) c = hour12 ? 'h' : 'H';
      else if (hourCycle !== undefined) c = isTwelve(hourCycle) ? 'h' : 'H';
      s += f.hour === '2-digit' ? c + c : c;
    }
    if (f.dayPeriod) s += 'B'.repeat({ narrow: 5, short: 1, long: 4 }[f.dayPeriod]);
    if (f.minute) s += f.minute === '2-digit' ? 'mm' : 'm';
    if (f.second) s += f.second === '2-digit' ? 'ss' : 's';
    if (f.fractionalSecondDigits) s += 'S'.repeat(f.fractionalSecondDigits);
    if (f.timeZoneName) {
      s += { short: 'z', long: 'zzzz', shortOffset: 'O', longOffset: 'OOOO',
             shortGeneric: 'v', longGeneric: 'vvvv' }[f.timeZoneName];
    }
    return s;
  }

  // ---------- Pattern → which fields were actually used ----------

  // resolvedOptions reports not the options you wrote but what is actually in the final pattern
  function fieldsOfPattern(pattern) {
    const f = {};
    for (const t of tokenize(pattern)) {
      if (t.field === undefined) continue;
      const c = t.field[0];
      const n = t.field.length;
      const wide = n <= 3 ? 'short' : n === 4 ? 'long' : n === 5 ? 'narrow' : undefined;
      if (c === 'G') f.era = wide;
      else if (c === 'y') { if (n <= 2) f.year = n === 1 ? 'numeric' : '2-digit'; }
      else if (c === 'M' || c === 'L') {
        f.month = [undefined, 'numeric', '2-digit', 'short', 'long', 'narrow'][n];
      } else if (c === 'E' || c === 'e' || c === 'c') f.weekday = wide;
      else if (c === 'd') { if (n <= 2) f.day = n === 1 ? 'numeric' : '2-digit'; }
      else if (c === 'a' || c === 'b' || c === 'B') f.dayPeriod = wide;
      else if (isHourChar(c)) {
        f.hourCycle = HOUR_CYCLE_OF[c];
        if (n <= 2) f.hour = n === 1 ? 'numeric' : '2-digit';
      } else if (c === 'm') { if (n <= 2) f.minute = n === 1 ? 'numeric' : '2-digit'; }
      else if (c === 's') { if (n <= 2) f.second = n === 1 ? 'numeric' : '2-digit'; }
      else if (c === 'z') { if (n === 1) f.timeZoneName = 'short'; else if (n === 4) f.timeZoneName = 'long'; }
      else if (c === 'O') { if (n === 1) f.timeZoneName = 'shortOffset'; else if (n === 4) f.timeZoneName = 'longOffset'; }
      else if (c === 'v' || c === 'V') { if (n === 1) f.timeZoneName = 'shortGeneric'; else if (n === 4) f.timeZoneName = 'longGeneric'; }
      else if (c === 'S') f.fractionalSecondDigits = n;
    }
    return f;
  }
  // What each piece in formatToParts is called
  function partType(field) {
    const c = field[0];
    if (c === 'G') return 'era';
    if (c === 'y' || c === 'Y' || c === 'u') return 'year';
    if (c === 'U') return 'yearName';
    if (c === 'r') return 'relatedYear';
    if (c === 'M' || c === 'L') return 'month';
    if (c === 'd') return 'day';
    if (c === 'E' || c === 'e' || c === 'c') return 'weekday';
    if (c === 'a' || c === 'b' || c === 'B') return 'dayPeriod';
    if (isHourChar(c)) return 'hour';
    if (c === 'm') return 'minute';
    if (c === 's') return 'second';
    if (c === 'S') return 'fractionalSecond';
    if ('zZOvVXx'.includes(c)) return 'timeZoneName';
    return 'unknown';
  }

  // ---------- Locale: calendar, hour cycle, numbering system ----------

  // Calendar names in the standard ↔ the system's keywords. Only these two differ
  const CALENDAR_KEYWORD = { gregory: 'gregorian', ethioaa: 'ethiopic-amete-alem' };
  const CALENDAR_ALIAS = { gregorian: 'gregory', 'ethiopic-amete-alem': 'ethioaa', islamicc: 'islamic-civil' };
  const CALENDARS = new Set([
    'buddhist', 'chinese', 'coptic', 'dangi', 'ethioaa', 'ethiopic', 'gregory', 'hebrew', 'indian',
    'islamic', 'islamic-civil', 'islamic-rgsa', 'islamic-tbla', 'islamic-umalqura', 'iso8601',
    'japanese', 'persian', 'roc',
  ]);
  const HOUR_CYCLES = ['h11', 'h12', 'h23', 'h24'];

  // Keys and values of the tag's -u- part. 'en-US-u-ca-buddhist-hc-h23' → { ca: 'buddhist', hc:
  // 'h23' }
  function unicodeKeywords(tag) {
    const out = {};
    const m = /-u((?:-[a-z0-9]{2,8})+)/.exec(tag.replace(/-x-.*$/, ''));
    if (m === null) return out;
    let key;
    for (const piece of m[1].slice(1).split('-')) {
      if (piece.length === 2) { key = piece; if (!(key in out)) out[key] = ''; }
      else if (key !== undefined) out[key] += (out[key] === '' ? '' : '-') + piece;
    }
    return out;
  }
  const baseOf = (tag) => { const at = tag.search(/-[0-9a-z](?=-)/); return at < 0 ? tag : tag.slice(0, at); };

  // The standard's ResolveLocale; the relevant keys are ca / hc / nu.
  // For each key: start with the locale's default; if the tag has it and it is recognized, use the
  // tag's (and keep it in the resolved tag); if the options have it and it differs, use the
  // options' (and drop that part of the tag)
  function resolveLocale(requested, options) {
    let locale = info().defaultLocale;
    let keywords = {};
    for (const tag of requested) {
      const found = bestAvailable(baseOf(tag));
      if (found !== undefined) { locale = found; keywords = unicodeKeywords(tag); break; }
    }
    const kept = [];
    const pick = (key, fallback, supported, option) => {
      let value = fallback;
      let fromTag = false;
      let wanted = keywords[key];
      if (wanted !== undefined && key === 'ca' && CALENDAR_ALIAS[wanted]) wanted = CALENDAR_ALIAS[wanted];
      if (wanted !== undefined && supported(wanted)) { value = wanted; fromTag = true; }
      if (option !== undefined && option.set && (option.value === null || supported(option.value)) &&
          option.value !== value) {
        value = option.value === null ? undefined : option.value;
        fromTag = false;
      }
      if (fromTag) kept.push('-' + key + '-' + value);
      return value;
    };
    const calendarDefault = call('calendar:', [locale]);
    const numberingDefault = call('numberingSystem:', [locale]);
    const calendar = pick('ca', calendarDefault, (v) => CALENDARS.has(v), options.calendar);
    const hourCycle = pick('hc', undefined, (v) => HOUR_CYCLES.includes(v), options.hourCycle);
    const numberingSystem = pick('nu', numberingDefault, (v) => info().numberingSystems.has(v),
                                 options.numberingSystem);
    // The locale identifier for the system: calendar and numbering system written as its keywords.
    // Defaults are left out
    const extra = [];
    if (calendar !== calendarDefault) extra.push('calendar=' + (CALENDAR_KEYWORD[calendar] || calendar));
    if (numberingSystem !== numberingDefault) extra.push('numbers=' + numberingSystem);
    return {
      locale: locale + (kept.length ? '-u' + kept.sort().join('') : ''),
      localeId: locale + (extra.length ? '@' + extra.join(';') : ''),
      calendar, hourCycle, numberingSystem,
    };
  }

  // ---------- Time zones ----------

  // A time zone was given: an offset (+08:00, -0530) or a name (case-insensitive). Throws if it is
  // not recognized. Returns { name: what resolvedOptions shows, native: what is handed to the
  // system }
  const zoneCache = new Map();
  function resolveTimeZone(value) {
    if (value === undefined) {
      const name = call('defaultTimeZone', []);
      return { name, native: name };
    }
    const text = String(value);
    let zone = zoneCache.get(text);
    if (zone !== undefined) return zone;
    const m = /^([+-])(\d{2})(?::?(\d{2}))?$/.exec(text);
    if (m !== null && Number(m[2]) <= 23 && Number(m[3] || 0) <= 59) {
      const minutes = (Number(m[2]) * 60 + Number(m[3] || 0)) * (m[1] === '-' ? -1 : 1);
      zone = { name: m[1] + m[2] + ':' + (m[3] || '00'), native: minutes * 60 };
    } else {
      const found = call('timeZone:', [text]);
      if (found === null) throw new RangeError('invalid time zone: ' + text);
      zone = { name: found, native: found };
    }
    zoneCache.set(text, zone);
    return zone;
  }

  // ---------- DateTimeFormat ----------

  const kSlots = Symbol('Intl.DateTimeFormat');
  function slotsOf(value, method) {
    const slots = value != null ? value[kSlots] : undefined;
    if (slots === undefined) {
      throw new TypeError('Intl.DateTimeFormat.prototype.' + method +
                          ' called on a value that is not an Intl.DateTimeFormat');
    }
    return slots;
  }

  const COMPONENTS = [
    ['weekday', ['narrow', 'short', 'long']], ['era', ['narrow', 'short', 'long']],
    ['year', ['2-digit', 'numeric']], ['month', ['2-digit', 'numeric', 'narrow', 'short', 'long']],
    ['day', ['2-digit', 'numeric']], ['dayPeriod', ['narrow', 'short', 'long']],
    ['hour', ['2-digit', 'numeric']], ['minute', ['2-digit', 'numeric']],
    ['second', ['2-digit', 'numeric']],
  ];
  const STYLES = ['full', 'long', 'medium', 'short'];

  // required / defaults: for Intl.DateTimeFormat itself they are any / date; Date's three
  // toLocale*String methods each have their own (the date-only one does not allow timeStyle, and so
  // on)
  function initialize(target, locales, optionsArg, required, defaults) {
    const requested = canonicalizeLocaleList(locales);
    let options;
    if (optionsArg === undefined) options = Object.create(null);
    else if (optionsArg === null) throw new TypeError('options must be an object, got null');
    else options = Object(optionsArg);

    getOption(options, 'localeMatcher', 'string', ['lookup', 'best fit'], 'best fit');
    const wellFormed = /^[a-zA-Z0-9]{3,8}(-[a-zA-Z0-9]{3,8})*$/;
    let calendar = getOption(options, 'calendar', 'string', undefined, undefined);
    if (calendar !== undefined) {
      if (!wellFormed.test(calendar)) {
        throw new RangeError('calendar is not a well-formed calendar value: "' + calendar + '"');
      }
      calendar = calendar.toLowerCase();
      calendar = CALENDAR_ALIAS[calendar] || calendar;
    }
    let numberingSystem = getOption(options, 'numberingSystem', 'string', undefined, undefined);
    if (numberingSystem !== undefined) {
      if (!wellFormed.test(numberingSystem)) {
        throw new RangeError('numberingSystem is not a well-formed numbering system value: "' +
                             numberingSystem + '"');
      }
      numberingSystem = numberingSystem.toLowerCase();
    }
    const hour12 = getOption(options, 'hour12', 'boolean', undefined, undefined);
    const hourCycleOption = getOption(options, 'hourCycle', 'string', HOUR_CYCLES, undefined);

    const resolved = resolveLocale(requested, {
      calendar: { set: calendar !== undefined, value: calendar },
      numberingSystem: { set: numberingSystem !== undefined, value: numberingSystem },
      // When hour12 is given, hourCycle written anywhere is ignored (including in the tag)
      hourCycle: hour12 !== undefined ? { set: true, value: null }
        : { set: hourCycleOption !== undefined, value: hourCycleOption },
    });
    const hourCycle = resolved.hourCycle;
    const localeId = resolved.localeId;
    const zone = resolveTimeZone(options.timeZone);

    const fields = {};
    for (const [name, values] of COMPONENTS) {
      fields[name] = getOption(options, name, 'string', values, undefined);
    }
    fields.fractionalSecondDigits =
      defaultNumberOption(options.fractionalSecondDigits, 1, 3, 0, 'fractionalSecondDigits');
    fields.timeZoneName = getOption(options, 'timeZoneName', 'string',
      ['short', 'long', 'shortOffset', 'longOffset', 'shortGeneric', 'longGeneric'], undefined);
    getOption(options, 'formatMatcher', 'string', ['basic', 'best fit'], 'best fit');
    const dateStyle = getOption(options, 'dateStyle', 'string', STYLES, undefined);
    const timeStyle = getOption(options, 'timeStyle', 'string', STYLES, undefined);

    const forced = hour12 !== undefined ? (hour12 ? 'h12' : 'h23')
      : hourCycle !== undefined ? (isTwelve(hourCycle) ? 'h12' : 'h23') : undefined;
    let pattern;
    if (dateStyle !== undefined || timeStyle !== undefined) {
      if (fields.weekday || fields.era || fields.year || fields.month || fields.day ||
          fields.dayPeriod || fields.hour || fields.minute || fields.second ||
          fields.fractionalSecondDigits || fields.timeZoneName) {
        throw new TypeError('dateStyle and timeStyle may not be used with other DateTimeFormat options');
      }
      if (required === 'date' && timeStyle !== undefined) {
        throw new TypeError('timeStyle is specified while formatting date is requested');
      }
      if (required === 'time' && dateStyle !== undefined) {
        throw new TypeError('dateStyle is specified while formatting time is requested');
      }
      pattern = call('datePattern:', [localeId, dateStyle === undefined ? null : dateStyle,
                                      timeStyle === undefined ? null : timeStyle]);
      if (timeStyle !== undefined && forced !== undefined) {
        // The locale's time format is 12-hour but 24-hour is wanted (or the other way round): turn
        // the pattern back into a skeleton, replace the hour letter, and ask the system again
        const got = hourCycleOfPattern(pattern);
        const want12 = forced === 'h12';
        if (got !== undefined && isTwelve(got) !== want12) {
          const skeleton = skeletonOf(pattern).replace(/[hHj]/g, want12 ? 'h' : 'H');
          pattern = bestPattern(localeId, skeleton, forced);
        }
      }
    } else {
      let needDefaults = true;
      if ((required === 'date' || required === 'any') &&
          (fields.weekday || fields.year || fields.month || fields.day)) needDefaults = false;
      if ((required === 'time' || required === 'any') &&
          (fields.dayPeriod || fields.hour || fields.minute || fields.second ||
           fields.fractionalSecondDigits)) needDefaults = false;
      if (needDefaults && (defaults === 'date' || defaults === 'all')) {
        fields.year = 'numeric'; fields.month = 'numeric'; fields.day = 'numeric';
      }
      if (needDefaults && (defaults === 'time' || defaults === 'all')) {
        fields.hour = 'numeric'; fields.minute = 'numeric'; fields.second = 'numeric';
      }
      pattern = bestPattern(localeId, buildSkeleton(fields, hour12, hourCycle), forced);
    }
    if (hourCycle !== undefined) pattern = replaceHourCycleInPattern(pattern, hourCycle);

    const used = fieldsOfPattern(pattern);
    const slots = {
      locale: resolved.locale,
      calendar: resolved.calendar,
      numberingSystem: resolved.numberingSystem,
      timeZone: zone.name,
      hourCycle: used.hourCycle,
      dateStyle, timeStyle, used, pattern, localeId,
      formatter: undefined,
      boundFormat: undefined,
    };
    const native = { locale: localeId, pattern, timeZone: zone.native };
    slots.formatter = call('dateFormatter:', [JSON.stringify(native), native]);
    Object.defineProperty(target, kSlots, { value: slots });
    return target;
  }

  // The standard's TimeClip: beyond ±8.64e15 milliseconds is not a valid time value
  function timeValue(value) {
    const number = Number(value);
    if (!Number.isFinite(number) || Math.abs(number) > 8.64e15) return NaN;
    return Math.trunc(number) + 0;
  }
  function formatMoment(slots, moment) {
    return call('formatDate:', [slots.formatter, moment]);
  }
  function momentOf(date, method) {
    const moment = date === undefined ? Date.now() : timeValue(date);
    if (Number.isNaN(moment)) {
      throw new RangeError('date value is not finite in DateTimeFormat ' + method + '()');
    }
    return moment;
  }

  function DateTimeFormat() {
    const target = new.target === undefined ? Object.create(DateTimeFormat.prototype) : this;
    return initialize(target, arguments[0], arguments[1], 'any', 'date');
  }
  define(DateTimeFormat, 'supportedLocalesOf', function supportedLocalesOf(locales, options) {
    return supportedLocales(canonicalizeLocaleList(locales), options);
  });
  Object.defineProperty(DateTimeFormat, 'prototype', { writable: false });
  const proto = DateTimeFormat.prototype;
  Object.defineProperty(proto, 'format', {
    configurable: true,
    enumerable: false,
    get() {
      const slots = slotsOf(this, 'format');
      if (slots.boundFormat === undefined) {
        slots.boundFormat = (date) => formatMoment(slots, momentOf(date, 'format'));
        Object.defineProperty(slots.boundFormat, 'name', { value: '' });
      }
      return slots.boundFormat;
    },
  });
  define(proto, 'formatRange', function formatRange(startDate, endDate) {
    const slots = slotsOf(this, 'formatRange');
    if (startDate === undefined || endDate === undefined) {
      throw new TypeError('formatRange needs a start date and an end date');
    }
    const start = timeValue(startDate);
    const end = timeValue(endDate);
    if (Number.isNaN(start) || Number.isNaN(end)) throw new RangeError('Passed date is out of range');
    return call('formatDateRange:', [slots.formatter, skeletonOf(slots.pattern),
                                     slots.hourCycle === undefined ? null : slots.hourCycle,
                                     start, end]);
  });
  define(proto, 'formatRangeToParts', function formatRangeToParts() {
    slotsOf(this, 'formatRangeToParts');
    throw unsupportedMethod('Intl.DateTimeFormat.prototype.formatRangeToParts');
  });
  define(proto, 'formatToParts', function formatToParts(date) {
    const slots = slotsOf(this, 'formatToParts');
    const pieces = call('formatDateParts:', [slots.formatter, momentOf(date, 'formatToParts')]);
    const parts = [];
    for (const [field, value] of pieces) {
      const type = field === '' ? 'literal' : partType(field);
      const last = parts[parts.length - 1];
      // Adjacent literals are merged into one piece
      if (type === 'literal' && last !== undefined && last.type === 'literal') last.value += value;
      else parts.push({ type, value });
    }
    return parts;
  });
  define(proto, 'resolvedOptions', function resolvedOptions() {
    const slots = slotsOf(this, 'resolvedOptions');
    const out = {
      locale: slots.locale,
      calendar: slots.calendar,
      numberingSystem: slots.numberingSystem,
      timeZone: slots.timeZone,
    };
    if (slots.hourCycle !== undefined) {
      out.hourCycle = slots.hourCycle;
      out.hour12 = isTwelve(slots.hourCycle);
    }
    if (slots.dateStyle === undefined && slots.timeStyle === undefined) {
      for (const key of ['weekday', 'era', 'year', 'month', 'day', 'dayPeriod', 'hour', 'minute',
                         'second', 'fractionalSecondDigits', 'timeZoneName']) {
        if (slots.used[key] !== undefined) out[key] = slots.used[key];
      }
    } else {
      if (slots.dateStyle !== undefined) out.dateStyle = slots.dateStyle;
      if (slots.timeStyle !== undefined) out.timeStyle = slots.timeStyle;
    }
    return out;
  });
  Object.defineProperty(proto, Symbol.toStringTag, {
    value: 'Intl.DateTimeFormat', writable: false, enumerable: false, configurable: true,
  });
  define(Intl, 'DateTimeFormat', DateTimeFormat);

  // ---------- Date's three toLocale*String methods ----------
  //
  // V8 without ICU ignores the locale and the options entirely, and all three output the same
  // English format. Recently used formatters are kept: calling with the same arguments over and
  // over for a column of dates in a list is the most common use
  const recent = new Map();
  function cachedFormat(locales, options, required, defaults) {
    let key;
    if ((locales === undefined || typeof locales === 'string') &&
        (options === undefined || (typeof options === 'object' && options !== null))) {
      try {
        key = required + JSON.stringify([locales === undefined ? null : locales, options || null]);
      } catch (e) { key = undefined; }
    }
    const make = () => initialize(Object.create(proto), locales, options, required, defaults);
    if (key === undefined) return make();
    let formatter = recent.get(key);
    if (formatter === undefined) {
      formatter = make();
      if (recent.size >= 32) recent.delete(recent.keys().next().value);
      recent.set(key, formatter);
    }
    return formatter;
  }
  const getTime = Date.prototype.getTime;
  for (const [name, required, defaults] of [['toLocaleString', 'any', 'all'],
                                            ['toLocaleDateString', 'date', 'date'],
                                            ['toLocaleTimeString', 'time', 'time']]) {
    define(Date.prototype, name, {
      [name]() {
        const moment = getTime.call(this);   // throws a TypeError if it is not a Date
        if (Number.isNaN(moment)) return 'Invalid Date';
        return formatMoment(cachedFormat(arguments[0], arguments[1], required, defaults)[kSlots], moment);
      },
    }[name]);
  }

})
