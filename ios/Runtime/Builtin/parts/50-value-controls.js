// Value controls: UISwitch / UISlider / UIStepper / UISegmentedControl / UIPageControl /
// UIDatePicker
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
//
// All six are subclasses of UIControl. For "the value changed" listen to change: the 16 control
// events already exist on UIControl, so there isn't a single line of subscription code here.
(function (ctx) {
  'use strict';

  const {
    RECT_FIELDS,
    SIZE_FIELDS,
    colorArg,
    colorString,
    constructNative,
    defineNativeClass,
    describeValue,
    has,
    nativeCall,
    nativeCallObject,
    nativeGet,
    nativeGetOwned,
    nativeSet,
    nativeSetOwned,
    own,
    ownAll,
    ownOne,
    requireNative,
    stateKey,
    stateOption,
    structArg,
    toBoolean,
    toInteger,
    toNumber,
    toRect,
    toSize,
    toTextOrNull,
  } = ctx;

  // An item options must contain. Missing means throw, the same attitude as stateOption
  function requiredOption(options, key, what) {
    const o = options == null ? {} : options;
    if (!has(o, key)) throw new TypeError(what + ' needs { ' + key + ' }');
    return o[key];
  }
  // animated may be omitted, which means no animation
  function animatedOption(options) {
    return toBoolean((options == null ? {} : options).animated);
  }

  // ---- Dates ----
  // On the JS side it is a Date; what crosses the bridge is the number of milliseconds (the
  // quantity getTime() returns).
  // Like the Web's input.valueAsDate: only Date is accepted, with no conversion from strings or
  // numbers.
  // Date.prototype.getTime is used to recognize it: it has its own type check and throws for
  // anything that isn't a Date
  const dateTime = Date.prototype.getTime;
  function dateArg(value, what) {
    let ms;
    try {
      ms = dateTime.call(value);
    } catch (e) {
      throw new TypeError(what + ' must be a Date, got ' + describeValue(value));
    }
    if (!Number.isFinite(ms)) {
      throw new TypeError(what + ' must be a valid Date, got an invalid one');
    }
    return ms;
  }
  function dateOrNullArg(value, what) {
    return value == null ? null : dateArg(value, what);
  }
  function toDate(ms) {
    return ms === null ? null : new Date(ms);
  }

  // Switch. Its size is decided by the system; writing the frame's width and height has no effect
  defineNativeClass('UISwitch', class UISwitch extends UIControl {
    constructor() {
      super();
      constructNative(this, new.target, 'UISwitch', []);
    }

    get isOn() { requireNative(this, 'isOn'); return nativeGet(this, 'isOn'); }
    set isOn(value) { requireNative(this, 'isOn'); nativeSet(this, 'isOn', toBoolean(value)); }
    // The only difference from writing isOn is that it can animate. Neither dispatches change
    setOn(on, options) {
      nativeCall(this, 'setOn:animated:', [toBoolean(on), animatedOption(options)]);
    }

    // Track color when on. null is the system green
    get onTintColor() {
      requireNative(this, 'onTintColor');
      return colorString(nativeGetOwned(this, 'onTintColor'));
    }
    set onTintColor(value) {
      requireNative(this, 'onTintColor');
      const color = colorArg(value, 'onTintColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'onTintColor', color);
    }
    // Color of the round thumb
    get thumbTintColor() {
      requireNative(this, 'thumbTintColor');
      return colorString(nativeGetOwned(this, 'thumbTintColor'));
    }
    set thumbTintColor(value) {
      requireNative(this, 'thumbTintColor');
      const color = colorArg(value, 'thumbTintColor');
      if (color === undefined) return;
      nativeSetOwned(this, 'thumbTintColor', color);
    }
  });

  // Slider. The three values are 32-bit floats natively: write 0.3 and it reads back as
  // 0.30000001192092896
  defineNativeClass('UISlider', class UISlider extends UIControl {
    constructor() {
      super();
      constructNative(this, new.target, 'UISlider', []);
    }

    // Values outside minimumValue to maximumValue are pinned to the ends
    get value() { requireNative(this, 'value'); return nativeGet(this, 'value'); }
    set value(value) { requireNative(this, 'value'); nativeSet(this, 'value', toNumber(value, 'value')); }
    get minimumValue() { requireNative(this, 'minimumValue'); return nativeGet(this, 'minimumValue'); }
    set minimumValue(value) {
      requireNative(this, 'minimumValue');
      nativeSet(this, 'minimumValue', toNumber(value, 'minimumValue'));
    }
    get maximumValue() { requireNative(this, 'maximumValue'); return nativeGet(this, 'maximumValue'); }
    set maximumValue(value) {
      requireNative(this, 'maximumValue');
      nativeSet(this, 'maximumValue', toNumber(value, 'maximumValue'));
    }
    setValue(value, options) {
      nativeCall(this, 'setValue:animated:', [toNumber(value, 'setValue'), animatedOption(options)]);
    }
    // true: dispatches change continuously while dragging; false: only once on release
    get isContinuous() { requireNative(this, 'isContinuous'); return nativeGet(this, 'isContinuous'); }
    set isContinuous(value) {
      requireNative(this, 'isContinuous');
      nativeSet(this, 'isContinuous', toBoolean(value));
    }
    get sliderStyle() { requireNative(this, 'sliderStyle'); return nativeGet(this, 'sliderStyle'); }
    set sliderStyle(value) { requireNative(this, 'sliderStyle'); nativeSet(this, 'sliderStyle', value); }

    // ---- Colors ----
    get minimumTrackTintColor() {
      requireNative(this, 'minimumTrackTintColor');
      return colorString(nativeGetOwned(this, 'minimumTrackTintColor'));
    }
    set minimumTrackTintColor(value) {
      requireNative(this, 'minimumTrackTintColor');
      const color = colorArg(value, 'minimumTrackTintColor');
      if (color === undefined) return;
      nativeSetOwned(this, 'minimumTrackTintColor', color);
    }
    get maximumTrackTintColor() {
      requireNative(this, 'maximumTrackTintColor');
      return colorString(nativeGetOwned(this, 'maximumTrackTintColor'));
    }
    set maximumTrackTintColor(value) {
      requireNative(this, 'maximumTrackTintColor');
      const color = colorArg(value, 'maximumTrackTintColor');
      if (color === undefined) return;
      nativeSetOwned(this, 'maximumTrackTintColor', color);
    }
    get thumbTintColor() {
      requireNative(this, 'thumbTintColor');
      return colorString(nativeGetOwned(this, 'thumbTintColor'));
    }
    set thumbTintColor(value) {
      requireNative(this, 'thumbTintColor');
      const color = colorArg(value, 'thumbTintColor');
      if (color === undefined) return;
      nativeSetOwned(this, 'thumbTintColor', color);
    }

    // ---- Images at both ends of the track ----
    get minimumValueImage() {
      requireNative(this, 'minimumValueImage');
      return nativeGetOwned(this, 'minimumValueImage');
    }
    set minimumValueImage(value) {
      requireNative(this, 'minimumValueImage');
      nativeSetOwned(this, 'minimumValueImage', value);
    }
    get maximumValueImage() {
      requireNative(this, 'maximumValueImage');
      return nativeGetOwned(this, 'maximumValueImage');
    }
    set maximumValueImage(value) {
      requireNative(this, 'maximumValueImage');
      nativeSetOwned(this, 'maximumValueImage', value);
    }

    // ---- Three per-state images, set the same way as UIButton's setImage ----
    setThumbImage(image, options) {
      const state = stateOption(options, 'setThumbImage');
      nativeCall(this, 'setThumbImage:forState:', [image, state]);
      own(this, stateKey('thumbImage', state), image);
    }
    setMinimumTrackImage(image, options) {
      const state = stateOption(options, 'setMinimumTrackImage');
      nativeCall(this, 'setMinimumTrackImage:forState:', [image, state]);
      own(this, stateKey('minimumTrackImage', state), image);
    }
    setMaximumTrackImage(image, options) {
      const state = stateOption(options, 'setMaximumTrackImage');
      nativeCall(this, 'setMaximumTrackImage:forState:', [image, state]);
      own(this, stateKey('maximumTrackImage', state), image);
    }
    // The getters accept only a single state, the same as UIButton
    thumbImageForState(state) {
      return own(this, stateKey('thumbImage', state),
                 nativeCallObject(this, 'thumbImageForState:', [[state]]));
    }
    minimumTrackImageForState(state) {
      return own(this, stateKey('minimumTrackImage', state),
                 nativeCallObject(this, 'minimumTrackImageForState:', [[state]]));
    }
    maximumTrackImageForState(state) {
      return own(this, stateKey('maximumTrackImage', state),
                 nativeCallObject(this, 'maximumTrackImageForState:', [[state]]));
    }
    get currentThumbImage() {
      requireNative(this, 'currentThumbImage');
      return nativeGetOwned(this, 'currentThumbImage');
    }
    get currentMinimumTrackImage() {
      requireNative(this, 'currentMinimumTrackImage');
      return nativeGetOwned(this, 'currentMinimumTrackImage');
    }
    get currentMaximumTrackImage() {
      requireNative(this, 'currentMaximumTrackImage');
      return nativeGetOwned(this, 'currentMaximumTrackImage');
    }

    // ---- Where each part is drawn. bounds is usually just slider.bounds ----
    trackRectForBounds(bounds) {
      return toRect(nativeCall(this, 'trackRectForBounds:',
                               [structArg(bounds, RECT_FIELDS, 'trackRectForBounds')]));
    }
    minimumValueImageRectForBounds(bounds) {
      return toRect(nativeCall(this, 'minimumValueImageRectForBounds:',
                               [structArg(bounds, RECT_FIELDS, 'minimumValueImageRectForBounds')]));
    }
    maximumValueImageRectForBounds(bounds) {
      return toRect(nativeCall(this, 'maximumValueImageRectForBounds:',
                               [structArg(bounds, RECT_FIELDS, 'maximumValueImageRectForBounds')]));
    }
    thumbRectForBounds(bounds, options) {
      const what = 'thumbRectForBounds';
      const trackRect = requiredOption(options, 'trackRect', what);
      const value = requiredOption(options, 'value', what);
      return toRect(nativeCall(this, 'thumbRectForBounds:trackRect:value:', [
        structArg(bounds, RECT_FIELDS, what),
        structArg(trackRect, RECT_FIELDS, 'trackRect'),
        toNumber(value, 'value'),
      ]));
    }
  });

  // Stepper: a minus and a plus. The value is a double
  defineNativeClass('UIStepper', class UIStepper extends UIControl {
    constructor() {
      super();
      constructNative(this, new.target, 'UIStepper', []);
    }

    get value() { requireNative(this, 'value'); return nativeGet(this, 'value'); }
    set value(value) { requireNative(this, 'value'); nativeSet(this, 'value', toNumber(value, 'value')); }
    get minimumValue() { requireNative(this, 'minimumValue'); return nativeGet(this, 'minimumValue'); }
    set minimumValue(value) {
      requireNative(this, 'minimumValue');
      nativeSet(this, 'minimumValue', toNumber(value, 'minimumValue'));
    }
    get maximumValue() { requireNative(this, 'maximumValue'); return nativeGet(this, 'maximumValue'); }
    set maximumValue(value) {
      requireNative(this, 'maximumValue');
      nativeSet(this, 'maximumValue', toNumber(value, 'maximumValue'));
    }
    // How much one tap adds or subtracts. Must be greater than 0
    get stepValue() { requireNative(this, 'stepValue'); return nativeGet(this, 'stepValue'); }
    set stepValue(value) {
      requireNative(this, 'stepValue');
      nativeSet(this, 'stepValue', toNumber(value, 'stepValue'));
    }
    // true: dispatches change on every increment while held down; false: only on release
    get isContinuous() { requireNative(this, 'isContinuous'); return nativeGet(this, 'isContinuous'); }
    set isContinuous(value) {
      requireNative(this, 'isContinuous');
      nativeSet(this, 'isContinuous', toBoolean(value));
    }
    // Keeps adding or subtracting while held down
    get autorepeat() { requireNative(this, 'autorepeat'); return nativeGet(this, 'autorepeat'); }
    set autorepeat(value) {
      requireNative(this, 'autorepeat');
      nativeSet(this, 'autorepeat', toBoolean(value));
    }
    // Tapping past the maximum wraps to the minimum (and the other way round)
    get wraps() { requireNative(this, 'wraps'); return nativeGet(this, 'wraps'); }
    set wraps(value) { requireNative(this, 'wraps'); nativeSet(this, 'wraps', toBoolean(value)); }
  });

  // The segments given at construction: strings or UIImages, which can be mixed
  function segmentItems(items) {
    if (items == null) return [];
    if (typeof items !== 'object' || typeof items[Symbol.iterator] !== 'function') {
      throw new TypeError('new UISegmentedControl needs an array of strings and UIImages, got ' +
                          describeValue(items));
    }
    return Array.from(items, (item, i) => {
      if (item instanceof UIImage) return item;
      const kind = typeof item;
      if (kind === 'string' || kind === 'number' || kind === 'boolean') return String(item);
      throw new TypeError('new UISegmentedControl: items[' + i +
                          '] must be a string or a UIImage, got ' + describeValue(item));
    });
  }

  // Segmented control: several segments laid out horizontally, one selected at a time.
  // Each segment's image is recorded on the segmentImages ownership edge. After a segment is
  // removed or replaced with text, its image stays a while longer (until removeAllSegments or until
  // the control itself is collected), which never gives a wrong answer
  defineNativeClass('UISegmentedControl', class UISegmentedControl extends UIControl {
    constructor(items) {
      super();
      const list = segmentItems(items);
      constructNative(this, new.target, 'UISegmentedControl', list);
      for (const item of list) {
        if (typeof item !== 'string') ownOne(this, 'segmentImages', item);
      }
    }

    get numberOfSegments() {
      requireNative(this, 'numberOfSegments');
      return nativeGet(this, 'numberOfSegments');
    }
    // The index of the selected segment. -1 when none is selected
    get selectedSegmentIndex() {
      requireNative(this, 'selectedSegmentIndex');
      return nativeGet(this, 'selectedSegmentIndex');
    }
    set selectedSegmentIndex(value) {
      requireNative(this, 'selectedSegmentIndex');
      nativeSet(this, 'selectedSegmentIndex', toInteger(value, 'selectedSegmentIndex'));
    }
    // true: segments don't stay selected after a tap, acting as a row of buttons
    get isMomentary() { requireNative(this, 'isMomentary'); return nativeGet(this, 'isMomentary'); }
    set isMomentary(value) {
      requireNative(this, 'isMomentary');
      nativeSet(this, 'isMomentary', toBoolean(value));
    }
    // true: each segment's width follows its content; false: all segments are equally wide
    get apportionsSegmentWidthsByContent() {
      requireNative(this, 'apportionsSegmentWidthsByContent');
      return nativeGet(this, 'apportionsSegmentWidthsByContent');
    }
    set apportionsSegmentWidthsByContent(value) {
      requireNative(this, 'apportionsSegmentWidthsByContent');
      nativeSet(this, 'apportionsSegmentWidthsByContent', toBoolean(value));
    }
    get selectedSegmentTintColor() {
      requireNative(this, 'selectedSegmentTintColor');
      return colorString(nativeGetOwned(this, 'selectedSegmentTintColor'));
    }
    set selectedSegmentTintColor(value) {
      requireNative(this, 'selectedSegmentTintColor');
      const color = colorArg(value, 'selectedSegmentTintColor');
      if (color === undefined) return;
      nativeSetOwned(this, 'selectedSegmentTintColor', color);
    }

    // ---- Inserting and removing ----
    insertSegmentWithTitle(title, options) {
      const what = 'insertSegmentWithTitle';
      const index = toInteger(requiredOption(options, 'atIndex', what), 'atIndex');
      nativeCall(this, 'insertSegmentWithTitle:atIndex:animated:',
                 [toTextOrNull(title), index, animatedOption(options)]);
    }
    insertSegmentWithImage(image, options) {
      const what = 'insertSegmentWithImage';
      const index = toInteger(requiredOption(options, 'atIndex', what), 'atIndex');
      nativeCall(this, 'insertSegmentWithImage:atIndex:animated:',
                 [image, index, animatedOption(options)]);
      ownOne(this, 'segmentImages', image);
    }
    removeSegmentAtIndex(index, options) {
      nativeCall(this, 'removeSegmentAtIndex:animated:',
                 [toInteger(index, 'removeSegmentAtIndex'), animatedOption(options)]);
    }
    removeAllSegments() {
      nativeCall(this, 'removeAllSegments', []);
      ownAll(this, 'segmentImages', []);
    }

    // ---- Each segment's content. A segment is either a title or an image; setting one removes the
    // other ----
    setTitle(title, options) {
      const index = toInteger(requiredOption(options, 'forSegmentAtIndex', 'setTitle'),
                              'forSegmentAtIndex');
      nativeCall(this, 'setTitle:forSegmentAtIndex:', [toTextOrNull(title), index]);
    }
    titleForSegmentAtIndex(index) {
      return nativeCall(this, 'titleForSegmentAtIndex:',
                        [toInteger(index, 'titleForSegmentAtIndex')]);
    }
    setImage(image, options) {
      const index = toInteger(requiredOption(options, 'forSegmentAtIndex', 'setImage'),
                              'forSegmentAtIndex');
      nativeCall(this, 'setImage:forSegmentAtIndex:', [image, index]);
      ownOne(this, 'segmentImages', image);
    }
    imageForSegmentAtIndex(index) {
      const image = nativeCallObject(this, 'imageForSegmentAtIndex:',
                                     [toInteger(index, 'imageForSegmentAtIndex')]);
      ownOne(this, 'segmentImages', image);
      return image;
    }
    // A width of 0 means "automatic"
    setWidth(width, options) {
      const index = toInteger(requiredOption(options, 'forSegmentAtIndex', 'setWidth'),
                              'forSegmentAtIndex');
      nativeCall(this, 'setWidth:forSegmentAtIndex:', [toNumber(width, 'setWidth'), index]);
    }
    widthForSegmentAtIndex(index) {
      return nativeCall(this, 'widthForSegmentAtIndex:',
                        [toInteger(index, 'widthForSegmentAtIndex')]);
    }
    // Nudges the title or image within this segment. A size: width moves it right, height moves it
    // down
    setContentOffset(offset, options) {
      const index = toInteger(requiredOption(options, 'forSegmentAtIndex', 'setContentOffset'),
                              'forSegmentAtIndex');
      nativeCall(this, 'setContentOffset:forSegmentAtIndex:',
                 [structArg(offset, SIZE_FIELDS, 'setContentOffset'), index]);
    }
    contentOffsetForSegmentAtIndex(index) {
      return toSize(nativeCall(this, 'contentOffsetForSegmentAtIndex:',
                               [toInteger(index, 'contentOffsetForSegmentAtIndex')]));
    }
    setEnabled(enabled, options) {
      const index = toInteger(requiredOption(options, 'forSegmentAtIndex', 'setEnabled'),
                              'forSegmentAtIndex');
      nativeCall(this, 'setEnabled:forSegmentAtIndex:', [toBoolean(enabled), index]);
    }
    isEnabledForSegmentAtIndex(index) {
      return nativeCall(this, 'isEnabledForSegmentAtIndex:',
                        [toInteger(index, 'isEnabledForSegmentAtIndex')]);
    }
  });

  // Page control: a row of small dots showing "how many pages, and which one now"
  defineNativeClass('UIPageControl', class UIPageControl extends UIControl {
    constructor() {
      super();
      constructNative(this, new.target, 'UIPageControl', []);
    }

    get numberOfPages() { requireNative(this, 'numberOfPages'); return nativeGet(this, 'numberOfPages'); }
    set numberOfPages(value) {
      requireNative(this, 'numberOfPages');
      nativeSet(this, 'numberOfPages', toInteger(value, 'numberOfPages'));
    }
    // Counted from 0. Out-of-range values are pinned between 0 and the last page
    get currentPage() { requireNative(this, 'currentPage'); return nativeGet(this, 'currentPage'); }
    set currentPage(value) {
      requireNative(this, 'currentPage');
      nativeSet(this, 'currentPage', toInteger(value, 'currentPage'));
    }
    get hidesForSinglePage() {
      requireNative(this, 'hidesForSinglePage');
      return nativeGet(this, 'hidesForSinglePage');
    }
    set hidesForSinglePage(value) {
      requireNative(this, 'hidesForSinglePage');
      nativeSet(this, 'hidesForSinglePage', toBoolean(value));
    }
    // Whether you can press and drag along the dots to change pages
    get allowsContinuousInteraction() {
      requireNative(this, 'allowsContinuousInteraction');
      return nativeGet(this, 'allowsContinuousInteraction');
    }
    set allowsContinuousInteraction(value) {
      requireNative(this, 'allowsContinuousInteraction');
      nativeSet(this, 'allowsContinuousInteraction', toBoolean(value));
    }
    get backgroundStyle() { requireNative(this, 'backgroundStyle'); return nativeGet(this, 'backgroundStyle'); }
    set backgroundStyle(value) {
      requireNative(this, 'backgroundStyle');
      nativeSet(this, 'backgroundStyle', value);
    }
    get direction() { requireNative(this, 'direction'); return nativeGet(this, 'direction'); }
    set direction(value) { requireNative(this, 'direction'); nativeSet(this, 'direction', value); }
    // How the last page change happened: a tap (discrete) or a drag (continuous)
    get interactionState() {
      requireNative(this, 'interactionState');
      return nativeGet(this, 'interactionState');
    }

    get pageIndicatorTintColor() {
      requireNative(this, 'pageIndicatorTintColor');
      return colorString(nativeGetOwned(this, 'pageIndicatorTintColor'));
    }
    set pageIndicatorTintColor(value) {
      requireNative(this, 'pageIndicatorTintColor');
      const color = colorArg(value, 'pageIndicatorTintColor');
      if (color === undefined) return;
      nativeSetOwned(this, 'pageIndicatorTintColor', color);
    }
    get currentPageIndicatorTintColor() {
      requireNative(this, 'currentPageIndicatorTintColor');
      return colorString(nativeGetOwned(this, 'currentPageIndicatorTintColor'));
    }
    set currentPageIndicatorTintColor(value) {
      requireNative(this, 'currentPageIndicatorTintColor');
      const color = colorArg(value, 'currentPageIndicatorTintColor');
      if (color === undefined) return;
      nativeSetOwned(this, 'currentPageIndicatorTintColor', color);
    }

    // ---- Replacing the dots with images ----
    get preferredIndicatorImage() {
      requireNative(this, 'preferredIndicatorImage');
      return nativeGetOwned(this, 'preferredIndicatorImage');
    }
    set preferredIndicatorImage(value) {
      requireNative(this, 'preferredIndicatorImage');
      nativeSetOwned(this, 'preferredIndicatorImage', value);
    }
    get preferredCurrentPageIndicatorImage() {
      requireNative(this, 'preferredCurrentPageIndicatorImage');
      return nativeGetOwned(this, 'preferredCurrentPageIndicatorImage');
    }
    set preferredCurrentPageIndicatorImage(value) {
      requireNative(this, 'preferredCurrentPageIndicatorImage');
      nativeSetOwned(this, 'preferredCurrentPageIndicatorImage', value);
    }
    // Replaces it for one page only
    setIndicatorImage(image, options) {
      const page = toInteger(requiredOption(options, 'forPage', 'setIndicatorImage'), 'forPage');
      nativeCall(this, 'setIndicatorImage:forPage:', [image, page]);
      own(this, 'indicatorImage:' + page, image);
    }
    indicatorImageForPage(page) {
      const index = toInteger(page, 'indicatorImageForPage');
      return own(this, 'indicatorImage:' + index,
                 nativeCallObject(this, 'indicatorImageForPage:', [index]));
    }
    setCurrentPageIndicatorImage(image, options) {
      const page = toInteger(requiredOption(options, 'forPage', 'setCurrentPageIndicatorImage'),
                             'forPage');
      nativeCall(this, 'setCurrentPageIndicatorImage:forPage:', [image, page]);
      own(this, 'currentPageIndicatorImage:' + page, image);
    }
    currentPageIndicatorImageForPage(page) {
      const index = toInteger(page, 'currentPageIndicatorImageForPage');
      return own(this, 'currentPageIndicatorImage:' + index,
                 nativeCallObject(this, 'currentPageIndicatorImageForPage:', [index]));
    }

    // The minimum size needed to fit this many pages
    sizeForNumberOfPages(pageCount) {
      return toSize(nativeCall(this, 'sizeForNumberOfPages:',
                               [toInteger(pageCount, 'sizeForNumberOfPages')]));
    }
  });

  // Date picker. Dates are Date on the JS side
  defineNativeClass('UIDatePicker', class UIDatePicker extends UIControl {
    constructor() {
      super();
      constructNative(this, new.target, 'UIDatePicker', []);
    }

    // Every read is a new Date object (Date is mutable, and a shared one could be changed by
    // anyone)
    get date() { requireNative(this, 'date'); return toDate(nativeGet(this, 'date')); }
    set date(value) { requireNative(this, 'date'); nativeSet(this, 'date', dateArg(value, 'date')); }
    setDate(date, options) {
      nativeCall(this, 'setDate:animated:', [dateArg(date, 'setDate'), animatedOption(options)]);
    }
    // The selectable range. null means no limit
    get minimumDate() { requireNative(this, 'minimumDate'); return toDate(nativeGet(this, 'minimumDate')); }
    set minimumDate(value) {
      requireNative(this, 'minimumDate');
      nativeSet(this, 'minimumDate', dateOrNullArg(value, 'minimumDate'));
    }
    get maximumDate() { requireNative(this, 'maximumDate'); return toDate(nativeGet(this, 'maximumDate')); }
    set maximumDate(value) {
      requireNative(this, 'maximumDate');
      nativeSet(this, 'maximumDate', dateOrNullArg(value, 'maximumDate'));
    }

    // What to pick: time, date, both, a countdown duration, year and month
    get datePickerMode() { requireNative(this, 'datePickerMode'); return nativeGet(this, 'datePickerMode'); }
    set datePickerMode(value) {
      requireNative(this, 'datePickerMode');
      nativeSet(this, 'datePickerMode', value);
    }
    // The desired style; read datePickerStyle for the one actually used
    get preferredDatePickerStyle() {
      requireNative(this, 'preferredDatePickerStyle');
      return nativeGet(this, 'preferredDatePickerStyle');
    }
    set preferredDatePickerStyle(value) {
      requireNative(this, 'preferredDatePickerStyle');
      nativeSet(this, 'preferredDatePickerStyle', value);
    }
    get datePickerStyle() {
      requireNative(this, 'datePickerStyle');
      return nativeGet(this, 'datePickerStyle');
    }

    // The selected duration in countdown mode, in **seconds**
    get countDownDuration() {
      requireNative(this, 'countDownDuration');
      return nativeGet(this, 'countDownDuration');
    }
    set countDownDuration(value) {
      requireNative(this, 'countDownDuration');
      nativeSet(this, 'countDownDuration', toNumber(value, 'countDownDuration'));
    }
    // The step between entries in the minutes column
    get minuteInterval() { requireNative(this, 'minuteInterval'); return nativeGet(this, 'minuteInterval'); }
    set minuteInterval(value) {
      requireNative(this, 'minuteInterval');
      nativeSet(this, 'minuteInterval', toInteger(value, 'minuteInterval'));
    }
    get roundsToMinuteInterval() {
      requireNative(this, 'roundsToMinuteInterval');
      return nativeGet(this, 'roundsToMinuteInterval');
    }
    set roundsToMinuteInterval(value) {
      requireNative(this, 'roundsToMinuteInterval');
      nativeSet(this, 'roundsToMinuteInterval', toBoolean(value));
    }
  });
})
