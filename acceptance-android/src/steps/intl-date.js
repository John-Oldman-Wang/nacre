// Copied from acceptance/src/steps/intl-date.js, minus the part that compares case by case with the
// web page (along with its block and status label).
//
// **1 assertion differs from iOS**: for en-US with dateStyle medium + timeStyle short, the iOS
// expectation follows Safari ("at" between date and time); Android follows Chrome. Both use ICU
// underneath, with a comma. The name changed accordingly.
//
// Intl.DateTimeFormat: writing dates and times by locale.
//
// These are the assertions with fixed expected values, and the explicitly unsupported
// formatRangeToParts.
import { runCase } from '../support.js';

/** @param {import("../main.js").StepContext} ctx */
export function stepIntlDate(ctx) {
  const { assert } = ctx;
  console.log('  --- Intl.DateTimeFormat ---');

  // ===== 1. What can be checked without the web page: fixed expected values =====
  // The expected values were copied from the web page on this simulator. All of them give a time
  // zone, so the results do not depend on the device's time zone.
  const when = new Date(Date.UTC(2026, 0, 5, 3, 4, 5, 678));   // 2026-01-05 03:04:05.678 UTC, a Monday
  const literal = (/** @type {string} */ label, /** @type {() => unknown} */ fn,
                   /** @type {string} */ expected) => assert(label, runCase(fn), expected);
  literal('Intl.DateTimeFormat 是个函数', () => typeof Intl.DateTimeFormat, 'function');
  literal('dateStyle + timeStyle，换到纽约是前一天晚上（照 Chrome，用逗号）',
          () => new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short',
                                                   timeZone: 'America/New_York' }).format(when),
          'Jan 4, 2026, 10:04 PM');
  literal('按字段选：德语的年月日',
          () => new Intl.DateTimeFormat('de-DE', { year: 'numeric', month: 'long', day: 'numeric',
                                                   timeZone: 'UTC' }).format(when),
          '5. Januar 2026');
  literal('只要星期几', () => new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(when),
          'Monday');
  // These two are a pair: with minute 2-digit the hour in Chinese has one digit, with numeric it
  // has two.
  // It looks odd, but that is what the web page does (it depends on which entry matches in the
  // system's format data)
  literal('中文 小时 numeric + 分钟 2-digit：小时一位',
          () => new Intl.DateTimeFormat('zh-CN', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(when),
          '3:04');
  literal('中文 小时 numeric + 分钟 numeric：小时两位',
          () => new Intl.DateTimeFormat('zh-CN', { hour: 'numeric', minute: 'numeric', timeZone: 'UTC' }).format(when),
          '03:04');
  literal('hour12: false 换成 24 小时制',
          () => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: false,
                                                   timeZone: 'UTC' }).format(when),
          '03:04');
  literal('换日历：日本年号',
          () => new Intl.DateTimeFormat('ja-JP', { calendar: 'japanese', dateStyle: 'long',
                                                   timeZone: 'UTC' }).format(when),
          '令和8年1月5日');
  literal('带时区的名字',
          () => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
                                                   timeZone: 'America/New_York' }).format(when),
          '10:04 PM EST');
  literal('时区名大小写不敏感，读出来是规范的写法',
          () => new Intl.DateTimeFormat('en-US', { timeZone: 'asia/shanghai' }).resolvedOptions().timeZone,
          'Asia/Shanghai');
  literal('formatToParts 的类型',
          () => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit',
                                                   timeZone: 'America/New_York' }).formatToParts(when),
          '[{"type":"hour","value":"10"},{"type":"literal","value":":"},{"type":"minute","value":"04"},' +
          '{"type":"literal","value":" "},{"type":"dayPeriod","value":"PM"}]');
  literal('formatRange：同一个月里的两天',
          () => new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
            .formatRange(new Date(Date.UTC(2026, 10, 15, 8)), new Date(Date.UTC(2026, 10, 18, 8))),
          'Nov 15 – 18, 2026');
  literal('resolvedOptions 的键和顺序',
          () => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit',
                                                   timeZone: 'Asia/Kolkata' }).resolvedOptions(),
          '{"locale":"en-US","calendar":"gregory","numberingSystem":"latn","timeZone":"Asia/Kolkata",' +
          '"hourCycle":"h12","hour12":true,"dayPeriod":"short","hour":"numeric","minute":"2-digit"}');
  const moment = new Date(Date.UTC(2026, 10, 15, 15, 5, 9));
  literal('Date.prototype.toLocaleString 认地区了',
          () => moment.toLocaleString('de-DE', { timeZone: 'UTC' }), '15.11.2026, 15:05:09');
  literal('toLocaleDateString 只有日期', () => moment.toLocaleDateString('en-US', { timeZone: 'UTC' }),
          '11/15/2026');
  literal('toLocaleTimeString 只有时间', () => moment.toLocaleTimeString('en-US', { timeZone: 'UTC' }),
          '3:05:09 PM');
  literal('无效日期的 toLocaleString 不抛', () => new Date(NaN).toLocaleString('en-US'), 'Invalid Date');
  literal('无效日期的 format 抛 RangeError', () => new Intl.DateTimeFormat('en-US').format(new Date(NaN)),
          '抛 RangeError');
  literal('不认识的时区抛 RangeError', () => new Intl.DateTimeFormat('en-US', { timeZone: 'Mars/Olympus' }),
          '抛 RangeError');
  literal('dateStyle 不能和单个字段一起用，抛 TypeError',
          () => new Intl.DateTimeFormat('en-US', { dateStyle: 'short', year: 'numeric' }), '抛 TypeError');
  // The entry point of the number step is still intact
  literal('Intl.NumberFormat 没被这一步弄坏', () => new Intl.NumberFormat('de-DE').format(1234.5), '1.234,5');

  // ===== 2. Explicitly unsupported: formatRangeToParts =====
  try {
    new Intl.DateTimeFormat('en-US').formatRangeToParts(new Date(0), new Date(86400000));
    console.log('  ✗ formatRangeToParts 居然没抛');
  } catch (err) {
    const e = /** @type {Error} */ (err);
    const ok = e.name === 'TypeError' && String(e.message).includes('formatRangeToParts') &&
               String(e.message).includes('not supported');
    assert('formatRangeToParts 还不能用，抛 TypeError 并点名', ok ? 'TypeError' : e.name + ': ' + e.message,
           'TypeError');
  }
}
