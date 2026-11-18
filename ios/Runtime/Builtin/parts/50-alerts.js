// System alerts and the share sheet
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    constructNative,
    defineField,
    defineNativeClass,
    describeValue,
    finalCheck,
    has,
    kSubscribe,
    nativeCall,
    nativeClassCall,
    nativeClassNames,
    nativeGet,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeSet,
    nativeSetOwned,
    ownAll,
    ownOne,
    requireNative,
    subscribeNative,
    toBoolean,
    toText,
    toTextOrNull,
  } = ctx;

  // ---- System alerts ----
  //
  // UIAlertController is a page (a subclass of UIViewController), shown with a page's
  // presentViewController(). Two styles: 'alert' is the dialog in the middle of the screen,
  // 'actionSheet' the menu that rises from the bottom. Each button on the alert is a UIAlertAction.
  //
  // In ObjC, tapping a button calls the handler (a block) given at creation. There is no callback
  // parameter here: a button is an event target and dispatches click when tapped.
  //
  // Neither class has **a `new`**: the entry points ObjC provides are class methods.
  // UIAlertAction's title and style can only be given at creation, and so can UIAlertController's
  // style
  //
  // An alert **can't listen to the page's three dismissal events** (beforedismiss / dismiss /
  // dismissattempt): they depend on the presentation delegate, and the system doesn't allow
  // touching an alert's presentation delegate. The native side claims every subscription on an
  // alert, and these three names throw. The @dismissed that the runtime subscribes to for every
  // presented page is also caught there; when the system dismisses the alert, the button's handler
  // fires it in its place, so the "presenter holds it" edge can still be released
  function noPublicInit(newTarget, hint) {
    finalCheck(newTarget);   // If it's subclassing, report the subclassing first
    throw new TypeError(
      'Illegal constructor: ' + (nativeClassNames.get(newTarget) || 'this class') +
      ' has no public initializer; use ' + hint);
  }

  defineNativeClass('UIAlertAction', class UIAlertAction extends NSObject {
    constructor() {
      noPublicInit(new.target, 'UIAlertAction.actionWithTitle(title, { style })');
    }

    // The handler: part is gone, replaced by the event on the button.
    // The title is converted to a string, null giving the empty string: the system doesn't accept a
    // button without a title
    static actionWithTitle(title, options) {
      const o = options === undefined || options === null ? {} : options;
      return nativeClassCall('UIAlertAction', 'actionWithTitle:style:handler:',
                             [toText(title), o.style]);
    }

    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    get title() { requireNative(this, 'title'); return nativeGet(this, 'title'); }
    get style() { requireNative(this, 'style'); return nativeGet(this, 'style'); }
    // When false the button is gray and can't be tapped. Changing it while the alert is on screen
    // also takes effect
    get isEnabled() { requireNative(this, 'isEnabled'); return nativeGet(this, 'isEnabled'); }
    set isEnabled(value) { requireNative(this, 'isEnabled'); nativeSet(this, 'isEnabled', toBoolean(value)); }
  });

  defineNativeClass('UIAlertController', class UIAlertController extends UIViewController {
    constructor() {
      noPublicInit(new.target,
        'UIAlertController.alertControllerWithTitle(title, { message, preferredStyle })');
    }

    static alertControllerWithTitle(title, options) {
      const o = options === undefined || options === null ? {} : options;
      return nativeClassCall(
        'UIAlertController', 'alertControllerWithTitle:message:preferredStyle:',
        [toTextOrNull(title), has(o, 'message') ? toTextOrNull(o.message) : null, o.preferredStyle]);
    }

    // title is inherited from UIViewController; it is what the alert displays
    get message() { requireNative(this, 'message'); return nativeGet(this, 'message'); }
    set message(value) { requireNative(this, 'message'); nativeSet(this, 'message', toTextOrNull(value)); }
    get preferredStyle() {
      requireNative(this, 'preferredStyle');
      return nativeGet(this, 'preferredStyle');
    }
    get severity() { requireNative(this, 'severity'); return nativeGet(this, 'severity'); }
    set severity(value) { requireNative(this, 'severity'); nativeSet(this, 'severity', value); }

    // Ownership edge: the alert holds its buttons. The buttons are created in JS and handed in, and
    // their wrappers must stay alive after the reference is dropped, because the listeners are on
    // the wrappers
    get actions() {
      return ownAll(this, 'actions', nativeGetObjectArray(this, 'actions'));
    }
    addAction(action) {
      nativeCall(this, 'addAction:', [action]);
      ownOne(this, 'actions', action);
    }
    // The bold button in the alert; it is also what Return triggers when a keyboard is attached.
    // Must be a button that has already been added
    get preferredAction() { return nativeGetOwned(this, 'preferredAction'); }
    set preferredAction(value) { nativeSetOwned(this, 'preferredAction', value); }

    // Text fields. In ObjC it is addTextFieldWithConfigurationHandler:, whose configuration block
    // receives the newly created text field; here that text field is the return value instead
    get textFields() {
      return ownAll(this, 'textFields', nativeGetObjectArray(this, 'textFields'));
    }
    addTextField() {
      nativeCall(this, 'addTextFieldWithConfigurationHandler:', []);
      const fields = this.textFields;
      return fields[fields.length - 1];
    }
  });

  // ---- System share sheet ----
  //
  // Also a page, likewise shown with presentViewController(). What to share is given at
  // construction and can't change afterwards; one sheet shares once.

  // Things to share -> bridge arguments. Images are native objects and passed as is; text and URLs
  // are wrapped as { text } / { url } so the native side can tell which string is a URL
  function activityItemArgs(items) {
    if (items === null || typeof items !== 'object' ||
        typeof items[Symbol.iterator] !== 'function') {
      throw new TypeError(
        'new UIActivityViewController: activityItems must be an array of strings, ' +
        'URLs and UIImages, got ' + describeValue(items));
    }
    return Array.from(items, (item, i) => {
      if (item instanceof UIImage) return item;
      if (item instanceof URL) return { url: item.href };
      const kind = typeof item;
      if (kind === 'string' || kind === 'number' || kind === 'boolean' || kind === 'bigint') {
        return { text: String(item) };
      }
      throw new TypeError('activityItems[' + i + '] must be a string, a URL or a UIImage, got ' +
                          describeValue(item));
    });
  }

  // A list of names (an array of enum values). Whether a name is recognized is native's call; this
  // only checks "is it an array"
  function nameList(value, what) {
    if (value === null || typeof value !== 'object' ||
        typeof value[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ' must be an array of names, got ' + describeValue(value));
    }
    return Array.from(value);
  }

  // The data the complete event carries. The native side stores the completion callback's result on
  // the sheet and fires an event without data; this listener is attached at construction, so it
  // comes before every other listener, and it takes the result out and attaches it to the event
  // object.
  //
  // This detour is needed because the core's event sink only recognizes the payload shapes it
  // knows; new shapes are dropped, and that file isn't this domain's to change. The result is
  // cleared once taken, so when JS dispatches a complete event itself, nothing is attached
  function attachCompletion(event) {
    const result = nativeCall(this, 'nacre:takeCompletion', []);
    if (result === null) return;
    defineField(event, 'activityType', result.activityType);
    defineField(event, 'completed', result.completed);
    let failure = null;
    if (result.activityError !== null) {
      failure = new Error(result.activityError.message);
      defineField(failure, 'code', result.activityError.code);
      defineField(failure, 'domain', result.activityError.domain);
    }
    defineField(event, 'activityError', failure);
  }

  defineNativeClass('UIActivityViewController',
                    class UIActivityViewController extends UIViewController {
    // = initWithActivityItems:applicationActivities:
    constructor(activityItems, options) {
      super();
      const o = options === undefined || options === null ? {} : options;
      if (o.applicationActivities !== undefined && o.applicationActivities !== null) {
        throw new TypeError(
          'new UIActivityViewController: applicationActivities is not supported yet');
      }
      constructNative(this, new.target, 'UIActivityViewController',
                      activityItemArgs(activityItems));
      this.addEventListener('complete', attachCompletion);
    }

    // System activities that shouldn't appear in the sheet. null excludes none
    get excludedActivityTypes() {
      requireNative(this, 'excludedActivityTypes');
      return nativeGet(this, 'excludedActivityTypes');
    }
    set excludedActivityTypes(value) {
      requireNative(this, 'excludedActivityTypes');
      nativeSet(this, 'excludedActivityTypes',
                value === null || value === undefined
                  ? null : nameList(value, 'excludedActivityTypes'));
    }
    // Sections hidden entirely
    get excludedActivitySectionTypes() {
      requireNative(this, 'excludedActivitySectionTypes');
      return nativeGet(this, 'excludedActivitySectionTypes');
    }
    set excludedActivitySectionTypes(value) {
      requireNative(this, 'excludedActivitySectionTypes');
      nativeSet(this, 'excludedActivitySectionTypes',
                nameList(value, 'excludedActivitySectionTypes'));
    }
    // The system may show one activity enlarged at the top of the sheet. false disallows it
    get allowsProminentActivity() {
      requireNative(this, 'allowsProminentActivity');
      return nativeGet(this, 'allowsProminentActivity');
    }
    set allowsProminentActivity(value) {
      requireNative(this, 'allowsProminentActivity');
      nativeSet(this, 'allowsProminentActivity', toBoolean(value));
    }
  });
})
