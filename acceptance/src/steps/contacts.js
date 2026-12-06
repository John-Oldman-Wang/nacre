// The contact picker (@nacrejs/contacts): CNContactPickerViewController, the read-only values it
// hands back (CNContact, CNLabeledValue, CNPhoneNumber, CNContactProperty), and CNContactFormatter,
// which joins a name into one line.
//
// The picker is a system UI that runs in the system's own process; the App only gets the one
// contact the user picks and needs no contacts permission.
//
// Two parts:
//   - The automated part only checks what doesn't present a UI: whether the classes exist, creating
//     a picker, reading and writing properties, subscribing and unsubscribing, what invalid
//     arguments throw
//   - Really presenting the picker needs a person: the panel gets an extra row of buttons, tapping
//     one presents it, and the picked contact is printed to the terminal. The members of the
//     CNContact group can only be checked here: without the picker there is no contact

import { collectGarbage, customEventWorks, enumIgnored, ENUM_IGNORED } from '../support.js';
import { panelRow, systemPanel } from './pasteboard.js';

/**
 * Asserts that fn throws a TypeError whose message contains expected.
 *
 * @param {import("../main.js").StepContext["assert"]} assert
 * @param {string} label
 * @param {() => unknown} fn
 * @param {string} expected
 */
function throwsTypeError(assert, label, fn, expected) {
  try {
    fn();
    assert(label, '没有抛', '抛 TypeError');
  } catch (err) {
    const ok = err instanceof TypeError && err.message.includes(expected);
    assert(label, ok ? 'TypeError' : String(err), 'TypeError');
    if (ok) console.log('      ' + err.message);
  }
}

/**
 * Prints a contact to the terminal, checking each of its members along the way.
 *
 * @param {import("../main.js").StepContext["assert"]} assert
 * @param {string} tag log prefix
 * @param {CNContact} contact
 */
function checkContact(assert, tag, contact) {
  assert(tag + '是 CNContact', contact instanceof CNContact, true);
  assert(tag + 'identifier 是非空字符串',
         typeof contact.identifier === 'string' && contact.identifier.length > 0, true);
  assert(tag + '姓、名、组织都是字符串',
         [contact.givenName, contact.familyName, contact.organizationName]
           .every((s) => typeof s === 'string'), true);

  // Joining the name into one line: the order and separators are decided by the system from the
  // language and the user's settings
  const full = CNContactFormatter.stringFromContact(contact, { style: 'fullName' });
  assert(tag + 'stringFromContact 给字符串或 null', full === null || typeof full === 'string', true);
  const phonetic = CNContactFormatter.stringFromContact(contact, { style: 'phoneticFullName' });
  assert(tag + '注音那一种也给字符串或 null',
         phonetic === null || typeof phonetic === 'string', true);
  throwsTypeError(assert, tag + '不认识的 style 被拒',
                  // @ts-expect-error no such style
                  () => CNContactFormatter.stringFromContact(contact, { style: 'short' }),
                  'fullName');

  // Whether a given field was fetched
  assert(tag + 'isKeyAvailable("givenName")', contact.isKeyAvailable('givenName'), true);
  assert(tag + 'isKeyAvailable("phoneNumbers")', contact.isKeyAvailable('phoneNumbers'), true);
  throwsTypeError(assert, tag + 'isKeyAvailable 不认识的名字被拒',
                  // @ts-expect-error no such field name
                  () => contact.isKeyAvailable('phone'), 'phoneNumbers');

  // Phone numbers: labeled values whose value is a CNPhoneNumber
  const phones = contact.phoneNumbers;
  assert(tag + 'phoneNumbers 是数组', Array.isArray(phones), true);
  assert(tag + '每一项是 CNLabeledValue，值是 CNPhoneNumber',
         phones.every((p) => p instanceof CNLabeledValue && p.value instanceof CNPhoneNumber &&
                             typeof p.value.stringValue === 'string'), true);
  assert(tag + '每一项的 label 是字符串或 null，identifier 是字符串',
         phones.every((p) => (p.label === null || typeof p.label === 'string') &&
                             typeof p.identifier === 'string'), true);
  if (phones.length > 0) {
    assert(tag + '两次读 phoneNumbers，同一项是同一个对象', contact.phoneNumbers[0] === phones[0], true);
    assert(tag + '两次读 value 是同一个对象', phones[0].value === phones[0].value, true);
  }
  // Emails: labeled values whose value is a string
  const emails = contact.emailAddresses;
  assert(tag + 'emailAddresses 是数组', Array.isArray(emails), true);
  assert(tag + '每一项是 CNLabeledValue，值是字符串',
         emails.every((m) => m instanceof CNLabeledValue && typeof m.value === 'string'), true);

  // Read-only: can't be written (throws in strict mode)
  throwsTypeError(assert, tag + 'givenName 只读',
                  // @ts-expect-error read-only
                  () => { contact.givenName = 'x'; }, 'givenName');

  /** @param {CNLabeledValue<unknown>} item */
  const labelOf = (item) =>
    item.label === null ? '（没有标签）' : CNLabeledValue.localizedStringForLabel(item.label);
  console.log('    ' + tag + '姓名 = ' + JSON.stringify(full) +
              '，名 = ' + JSON.stringify(contact.givenName) +
              '，姓 = ' + JSON.stringify(contact.familyName) +
              '，组织 = ' + JSON.stringify(contact.organizationName));
  for (const p of phones) {
    console.log('    ' + tag + '电话 ' + labelOf(p) + '：' + p.value.stringValue +
                '（label 原文 ' + JSON.stringify(p.label) + '）');
  }
  for (const m of emails) {
    console.log('    ' + tag + '邮箱 ' + labelOf(m) + '：' + m.value);
  }
}

/** @param {import("../main.js").StepContext} ctx */
export function stepContacts(ctx) {
  const { assert, vc } = ctx;
  console.log('--- 通讯录选择器（@nacrejs/contacts）---');

  // ===== Classes =====
  assert('六个类都在全局上',
         [CNContactPickerViewController, CNContact, CNLabeledValue, CNPhoneNumber,
          CNContactProperty, CNContactFormatter].every((c) => typeof c === 'function'), true);

  // The contact group are read-only values that only the picker can hand back; CNContactFormatter
  // only exposes class methods
  for (const Kind of [CNContact, CNLabeledValue, CNPhoneNumber, CNContactProperty,
                      CNContactFormatter]) {
    throwsTypeError(assert, Kind.name + ' 不能 new',
                    // @ts-expect-error the constructor is not public
                    () => new Kind(), 'Illegal constructor');
  }
  {
    class Mine extends CNContactPickerViewController {}
    const mine = new Mine();
    assert('能继承选择器：子类 new 出来是 CNContactPickerViewController',
           mine instanceof CNContactPickerViewController && mine instanceof Mine, true);
  }

  // ===== Creating a picker, reading and writing properties =====
  const picker = new CNContactPickerViewController();
  assert('选择器是 CNContactPickerViewController', picker instanceof CNContactPickerViewController, true);
  assert('它是页面（UIViewController）', picker instanceof UIViewController, true);
  assert('每次 new 得到新的对象', new CNContactPickerViewController() !== picker, true);
  assert('刚建好还没被呈现', picker.presentingViewController, null);

  // displayedPropertyKeys: which fields the contact details show. null shows all of them
  assert('displayedPropertyKeys 默认是 null', picker.displayedPropertyKeys, null);
  picker.displayedPropertyKeys = ['phoneNumbers', 'emailAddresses'];
  assert('写两个字段名，读回来一样',
         JSON.stringify(picker.displayedPropertyKeys), '["phoneNumbers","emailAddresses"]');
  picker.displayedPropertyKeys = ['givenName', 'familyName', 'organizationName', 'postalAddresses',
                                  'birthday', 'urlAddresses', 'contactRelations'];
  assert('没有做成 CNContact 成员的字段名也能写（只是让详情页显示它）',
         picker.displayedPropertyKeys && picker.displayedPropertyKeys.length, 7);
  assert('不认识的字段名：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error no such field name
    picker.displayedPropertyKeys = ['phone'];
  }, () => picker.displayedPropertyKeys), ENUM_IGNORED);
  assert('数组里不是字符串：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error requires field names
    picker.displayedPropertyKeys = [1];
  }, () => picker.displayedPropertyKeys), ENUM_IGNORED);
  throwsTypeError(assert, '不是数组被拒',
                  // @ts-expect-error requires an array
                  () => { picker.displayedPropertyKeys = 'phoneNumbers'; }, 'array');
  assert('写错之后原来的值没动',
         picker.displayedPropertyKeys && picker.displayedPropertyKeys.length, 7);
  picker.displayedPropertyKeys = null;
  assert('写 null 读回 null', picker.displayedPropertyKeys, null);
  picker.displayedPropertyKeys = [];
  // Whether an empty array reads back as an empty array or as null isn't stated in the header;
  // print it and see
  console.log('  · 写空数组之后读回来 = ' + JSON.stringify(picker.displayedPropertyKeys));
  picker.displayedPropertyKeys = null;

  // The page's own properties work as usual
  picker.modalPresentationStyle = 'pageSheet';
  assert('页面的 modalPresentationStyle 照常读写', picker.modalPresentationStyle, 'pageSheet');

  // ===== Subscribing and unsubscribing =====
  //
  // Four events. Which one is listened to decides the picker's mode (single pick, multiple pick,
  // picking one field), so this only checks "can subscribe, can unsubscribe, a misspelled name
  // throws" without presenting
  let seen = 0;
  const count = () => { seen += 1; };
  const names = /** @type {const} */ (
    ['cancel', 'contactselect', 'contactsselect', 'contactpropertyselect']);
  for (const name of names) {
    picker.addEventListener(name, count);
    picker.dispatchEvent(new Event(name));
  }
  assert('四个事件都订得上，自己派发的事件监听器收得到', seen, 4);
  for (const name of names) {
    picker.removeEventListener(name, count);
    picker.dispatchEvent(new Event(name));
  }
  assert('退订之后不再收到', seen, 4);
  picker.addEventListener('contactselect', count, { once: true });
  picker.dispatchEvent(new Event('contactselect'));
  picker.dispatchEvent(new Event('contactselect'));
  assert('once 只收一次', seen, 5);

  assert('不认识的事件名当自定义事件', customEventWorks(picker, 'not-a-real-event'), '收到一次');
  throwsTypeError(assert, '@ 开头的名字是运行时保留的',
                  // @ts-expect-error a runtime-internal name
                  () => picker.addEventListener('@contactpicker:contact', count), 'reserved');
  // The kind not done in the first step: picking one field of several contacts
  assert('didselectcontactproperties 还不支持，当自定义事件', customEventWorks(picker, 'didselectcontactproperties'), '收到一次');
  // It's a page, so page events can be subscribed as usual
  let pageEvents = 0;
  for (const name of /** @type {const} */ (['dismiss', 'appear', 'traitchange'])) {
    const noop = () => {};
    picker.addEventListener(name, noop);
    picker.removeEventListener(name, noop);
    pageEvents += 1;
  }
  assert('页面的 dismiss / appear / traitchange 照常订得上、退得掉', pageEvents, 3);

  // ===== CNLabeledValue.localizedStringForLabel =====
  //
  // The system's built-in labels are stored as a token (mobile is _$!<Mobile>!$_) that has to be
  // converted to the current language before it's shown to the user. Callable without a contact
  const mobile = CNLabeledValue.localizedStringForLabel('_$!<Mobile>!$_');
  assert('系统自带的标签换成了给人看的写法',
         typeof mobile === 'string' && mobile.length > 0 && mobile !== '_$!<Mobile>!$_', true);
  console.log('      _$!<Mobile>!$_ → ' + JSON.stringify(mobile) +
              '，_$!<Home>!$_ → ' + JSON.stringify(CNLabeledValue.localizedStringForLabel('_$!<Home>!$_')));
  assert('用户自己起的标签原样还回来', CNLabeledValue.localizedStringForLabel('Warehouse'), 'Warehouse');
  // @ts-expect-error requires a string; by the conversion rules a number becomes a string
  assert('数转成字符串', CNLabeledValue.localizedStringForLabel(5), '5');
  // @ts-expect-error requires a string; null counts as an empty string
  assert('null 当空串', CNLabeledValue.localizedStringForLabel(null), '');

  // ===== CNContactFormatter.stringFromContact: invalid arguments =====
  //
  // Normal use needs a contact and is checked with the buttons below
  throwsTypeError(assert, 'stringFromContact 第一个参数不是联系人被拒',
                  // @ts-expect-error requires a CNContact
                  () => CNContactFormatter.stringFromContact(picker, { style: 'fullName' }),
                  'CNContact');
  throwsTypeError(assert, 'stringFromContact 给 null 被拒',
                  // @ts-expect-error requires a CNContact
                  () => CNContactFormatter.stringFromContact(null, { style: 'fullName' }),
                  'CNContact');
  throwsTypeError(assert, 'stringFromContact 不带 style 被拒，并且列出可选值',
                  // @ts-expect-error style is required
                  () => CNContactFormatter.stringFromContact(picker), 'phoneticFullName');
  throwsTypeError(assert, 'stringFromContact 的 style 写错被拒',
                  // @ts-expect-error no such style
                  () => CNContactFormatter.stringFromContact(picker, { style: 'short' }),
                  'phoneticFullName');

  // ===== On screen: a row of buttons; tapping one presents the system picker =====
  //
  // After the system dismisses the picker (picked or canceled), the "the presenting page holds it"
  // edge has to be released, or its wrapper is never collected. Same as in the alert step: register
  // it, force a GC afterwards and check the result
  const reclaimed = new FinalizationRegistry((/** @type {{ gone: boolean }} */ token) => {
    token.gone = true;
  });
  /** @param {{ gone: boolean }} token */
  const checkReclaimed = (token) => {
    collectGarbage().then((ran) => {
      console.log(!ran ? '  ! 真实触摸：GC 没跑到，选择器有没有被回收这一条未验证'
        : token.gone ? '  ✓ 真实触摸：选择器被系统关掉之后，它的包装被回收了'
          : '  ✗ 真实触摸：选择器被系统关掉之后，它的包装还没被回收');
    });
  };
  /**
   * Creates a picker and presents it. Each tap creates a new one: the picker is discarded after
   * use.
   *
   * @param {string} what
   * @param {(picker: CNContactPickerViewController, finish: () => void) => void} configure
   */
  const open = (what, configure) => () => {
    const shown = new CNContactPickerViewController();
    const token = { gone: false };
    reclaimed.register(shown, token);
    const finish = () => checkReclaimed(token);
    shown.addEventListener('cancel', (e) => {
      console.log('  ✓ 真实触摸：' + what + '，用户取消了，e.target 是这个选择器 = ' +
                  (e.target === shown));
      finish();
    });
    configure(shown, finish);
    vc.presentViewController(shown, { animated: true }).then(
      (ok) => console.log('  ✓ 真实触摸：' + what + '，选择器弹出来了，present 兑现 = ' + ok),
      (err) => console.log('  ✗ 真实触摸：' + what + '，present 被拒: ' + err.message));
  };

  panelRow(systemPanel(ctx), [
    // Single pick: tapping a contact picks it and closes the picker
    ['选联系人', open('选联系人', (shown, finish) => {
      shown.addEventListener('contactselect', (e) => {
        assert('真实触摸：选联系人，e.target 是这个选择器', e.target === shown, true);
        assert('真实触摸：选联系人，是 CNContactPickerContactEvent', e instanceof CNContactPickerContactEvent, true);
        checkContact(assert, '真实触摸：选联系人，', e.contact);
        finish();
      });
    })],
    // Picking one phone number: tap a contact to open its details, which show only phone numbers;
    // tapping a number picks it
    ['选电话', open('选电话', (shown, finish) => {
      shown.displayedPropertyKeys = ['phoneNumbers'];
      shown.addEventListener('contactpropertyselect', (e) => {
        const property = e.contactProperty;
        assert('真实触摸：选电话，拿到的是 CNContactProperty',
               property instanceof CNContactProperty, true);
        assert('真实触摸：选电话，key 是 phoneNumbers', property.key, 'phoneNumbers');
        assert('真实触摸：选电话，value 是 CNPhoneNumber',
               property.value instanceof CNPhoneNumber, true);
        assert('真实触摸：选电话，identifier 是字符串', typeof property.identifier, 'string');
        assert('真实触摸：选电话，label 是字符串或 null',
               property.label === null || typeof property.label === 'string', true);
        const value = property.value;
        console.log('    真实触摸：选电话，选中的号码 = ' +
                    (value instanceof CNPhoneNumber ? value.stringValue : String(value)) +
                    '，标签 = ' + (property.label === null ? '（没有）'
                      : CNLabeledValue.localizedStringForLabel(property.label)));
        checkContact(assert, '真实触摸：选电话，它所属的联系人，', property.contact);
        finish();
      });
    })],
    // Multiple pick: several can be checked in the list; tapping "Done" hands them all back
    ['多选', open('多选', (shown, finish) => {
      shown.addEventListener('contactsselect', (e) => {
        const picked = e.contacts;
        assert('真实触摸：多选，contacts 是数组', Array.isArray(picked), true);
        console.log('    真实触摸：多选，选了 ' + picked.length + ' 个');
        picked.forEach((contact, i) => {
          checkContact(assert, '真实触摸：多选第 ' + (i + 1) + ' 个，', contact);
        });
        finish();
      });
    })],
  ]);
  console.log('  ✓ 面板里多了一排按钮：选联系人 / 选电话 / 多选，点了才弹出系统的选择器');
}
