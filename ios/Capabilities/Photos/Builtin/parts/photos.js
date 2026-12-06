// The JS half of the photo library: picking images from it and saving images into it.
//
// This is **the capability package's own part**: it isn't in the core but ships with
// NacrePhotos.framework (Builtin/parts/). It is written like the core parts, with the whole file
// one function expression, and the runtime calls it once with the same ctx after all of the core
// parts have run.
//
// Six classes, all on the global object under their ObjC class names: PHPickerFilter,
// PHPickerConfiguration, PHPickerViewController, PHPickerResult, NSItemProvider, PHPhotoLibrary.
// Present only when @nacrejs/photos is installed.
(function (ctx) {
  'use strict';

  const {
    constructNative,
    Event,
    defineNativeClass,
    describeValue,
    dispatchEventOn,
    has,
    internalEventHandlers,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeCallObjectArray,
    nativeClassCall,
    nativeClassCallValue,
    nativeClassObject,
    nativeGet,
    nativeGetOwned,
    nativeOnly,
    nativeSet,
    nativeSetOwned,
    own,
    requireNative,
    toInteger,
    toText,
  } = ctx;

  // ---- Which types the picker shows ----
  //
  // No new: the twelve ready-made ones come from the class, and the three class methods combine
  // them.
  //
  // Each read of PHPickerFilter.imagesFilter gives a new object from the system (isEqual: is true,
  // pointers differ); copied as is, PHPickerFilter.imagesFilter !== PHPickerFilter.imagesFilter.
  // So these twelve are kept by name, and every read gives the same wrapper.
  // Combined ones, and ones read back from a configuration, are still separate objects; compare
  // them with isEqual()
  const filterConstants = new Map();
  function filterConstant(name) {
    let filter = filterConstants.get(name);
    if (filter === undefined) {
      filter = nativeClassObject('PHPickerFilter', name);
      filterConstants.set(name, filter);
    }
    return filter;
  }

  // A list of subfilters -> bridge arguments, one per item.
  // Empty isn't allowed: the system fails an assertion on an empty array and the process
  // terminates, which can't be caught
  function subfilterList(subfilters, what) {
    if (subfilters === null || typeof subfilters !== 'object' ||
        typeof subfilters[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ' needs an array of PHPickerFilter, got ' +
                          describeValue(subfilters));
    }
    const list = Array.from(subfilters);
    list.forEach((item, i) => {
      if (!(item instanceof PHPickerFilter)) {
        throw new TypeError(what + ': subfilters[' + i + '] must be a PHPickerFilter, got ' +
                            describeValue(item));
      }
    });
    if (list.length === 0) {
      throw new TypeError(what + ' needs at least one PHPickerFilter');
    }
    return list;
  }

  const PHPickerFilter = defineNativeClass('PHPickerFilter', class PHPickerFilter extends NSObject {
    constructor() { nativeOnly(new.target); }

    static get imagesFilter() { return filterConstant('imagesFilter'); }
    static get videosFilter() { return filterConstant('videosFilter'); }
    static get livePhotosFilter() { return filterConstant('livePhotosFilter'); }
    static get depthEffectPhotosFilter() { return filterConstant('depthEffectPhotosFilter'); }
    static get burstsFilter() { return filterConstant('burstsFilter'); }
    static get panoramasFilter() { return filterConstant('panoramasFilter'); }
    static get screenshotsFilter() { return filterConstant('screenshotsFilter'); }
    static get screenRecordingsFilter() { return filterConstant('screenRecordingsFilter'); }
    static get cinematicVideosFilter() { return filterConstant('cinematicVideosFilter'); }
    static get slomoVideosFilter() { return filterConstant('slomoVideosFilter'); }
    static get timelapseVideosFilter() { return filterConstant('timelapseVideosFilter'); }
    static get spatialMediaFilter() { return filterConstant('spatialMediaFilter'); }

    // Matches any of them
    static anyFilterMatchingSubfilters(subfilters) {
      return nativeClassCall('PHPickerFilter', 'anyFilterMatchingSubfilters:',
                             subfilterList(subfilters, 'anyFilterMatchingSubfilters'));
    }
    // Matches all of them
    static allFilterMatchingSubfilters(subfilters) {
      return nativeClassCall('PHPickerFilter', 'allFilterMatchingSubfilters:',
                             subfilterList(subfilters, 'allFilterMatchingSubfilters'));
    }
    // Doesn't match this one
    static notFilterOfSubfilter(subfilter) {
      if (!(subfilter instanceof PHPickerFilter)) {
        throw new TypeError('notFilterOfSubfilter needs a PHPickerFilter, got ' +
                            describeValue(subfilter));
      }
      return nativeClassCall('PHPickerFilter', 'notFilterOfSubfilter:', [subfilter]);
    }

    // Whether two filters mean the same thing. Anything that isn't a filter is always false
    isEqual(other) {
      requireNative(this, 'isEqual');
      if (!(other instanceof PHPickerFilter)) return false;
      return nativeCall(this, 'isEqual:', [other]);
    }
  });

  // ---- Picker configuration ----
  //
  // Copied when the picker is created; changing this object afterwards doesn't affect pickers
  // already created
  const PHPickerConfiguration = defineNativeClass('PHPickerConfiguration',
                                                  class PHPickerConfiguration extends NSObject {
    // = init: uses the system photo library
    constructor() {
      super();
      constructNative(this, new.target, 'PHPickerConfiguration', []);
    }

    // Maximum number of items to select. Default 1; 0 means unlimited
    get selectionLimit() {
      requireNative(this, 'selectionLimit');
      return nativeGet(this, 'selectionLimit');
    }
    set selectionLimit(value) {
      requireNative(this, 'selectionLimit');
      const limit = toInteger(value, 'selectionLimit');
      // The system stores a negative number, but creating a picker with it terminates the process
      if (limit < 0) {
        throw new TypeError('selectionLimit must not be negative, got ' + limit);
      }
      nativeSet(this, 'selectionLimit', limit);
    }
    // Which types to show. null means all. The system stores a copy, so what reads back isn't the
    // object written; compare with isEqual()
    get filter() { return nativeGetOwned(this, 'filter'); }
    set filter(value) { nativeSetOwned(this, 'filter', value); }
    // Which format to give when an item has several
    get preferredAssetRepresentationMode() {
      requireNative(this, 'preferredAssetRepresentationMode');
      return nativeGet(this, 'preferredAssetRepresentationMode');
    }
    set preferredAssetRepresentationMode(value) {
      requireNative(this, 'preferredAssetRepresentationMode');
      nativeSet(this, 'preferredAssetRepresentationMode', value);
    }
    // How selection works: with or without numbers, and whether to notify on every selection
    get selection() { requireNative(this, 'selection'); return nativeGet(this, 'selection'); }
    set selection(value) { requireNative(this, 'selection'); nativeSet(this, 'selection', value); }
    // What the UI looks like: full, or a single row
    get mode() { requireNative(this, 'mode'); return nativeGet(this, 'mode'); }
    set mode(value) { requireNative(this, 'mode'); nativeSet(this, 'mode', value); }
  });

  // ---- One selected item ----
  //
  // Only the picker can produce it. It isn't an image itself: the image is fetched from
  // itemProvider
  defineNativeClass('PHPickerResult', class PHPickerResult extends NSObject {
    constructor() { nativeOnly(new.target); }

    get itemProvider() { return nativeGetOwned(this, 'itemProvider'); }
  });

  // ---- The provider of one item's content ----
  //
  // A Foundation class. Only what is needed to fetch an image from it is bound here

  // What type of object to fetch. Only UIImage for now; the class name crosses the bridge
  function loadableClass(aClass, what) {
    if (aClass !== UIImage) {
      throw new TypeError(
        what + ' supports only UIImage for now, got ' +
        (typeof aClass === 'function' && aClass.name ? aClass.name : describeValue(aClass)));
    }
    return 'UIImage';
  }

  defineNativeClass('NSItemProvider', class NSItemProvider extends NSObject {
    // = initWithObject:. Accepts only UIImage for now
    constructor(object) {
      super();
      if (!(object instanceof UIImage)) {
        throw new TypeError('new NSItemProvider supports only a UIImage for now, got ' +
                            describeValue(object));
      }
      constructNative(this, new.target, 'NSItemProvider', [object]);
      // The provider holds the image
      own(this, 'object', object);
    }

    // Which formats this item has, as uniform type identifiers (public.jpeg, public.heic…)
    get registeredTypeIdentifiers() {
      requireNative(this, 'registeredTypeIdentifiers');
      return nativeGet(this, 'registeredTypeIdentifiers');
    }
    // The file name the system suggests, without extension. null if none
    get suggestedName() {
      requireNative(this, 'suggestedName');
      return nativeGet(this, 'suggestedName');
    }
    // Whether it is a certain kind of content: 'public.image', 'public.movie'
    hasItemConformingToTypeIdentifier(typeIdentifier) {
      return nativeCall(this, 'hasItemConformingToTypeIdentifier:', [toText(typeIdentifier)]);
    }
    canLoadObjectOfClass(aClass) {
      return nativeCall(this, 'canLoadObjectOfClass:',
                        [loadableClass(aClass, 'canLoadObjectOfClass')]);
    }
    // The completionHandler: part becomes a Promise that resolves with the fetched object.
    //
    // The result of an async call can't carry a native object, so native code stores the image and
    // resolves with a number, and right after that a synchronous call here takes it by number
    loadObjectOfClass(aClass) {
      const className = loadableClass(aClass, 'loadObjectOfClass');
      requireNative(this, 'loadObjectOfClass');
      return nativeCallAsync(this, 'loadObjectOfClass:completionHandler:', [className])
        .then((token) => nativeCallObject(this, 'nacre:takeLoadedObject', [token]));
    }
  });

  // ---- The picker ----
  //
  // A page, presented with the page's presentViewController(). It runs in the system's own process
  // and the app only gets the items the user selected, so **no photo library permission is
  // needed**.
  //
  // In ObjC, finishing calls the delegate's picker:didFinishPicking:. There is no delegate here: the
  // picker is an event target, and when done (or cancelled) it dispatches pick, whose results are
  // the selected items, an empty array on cancel.
  //
  // The system **doesn't dismiss it by itself**; call dismissViewController() in the listener
  defineNativeClass('PHPickerViewController',
                    class PHPickerViewController extends UIViewController {
    // = initWithConfiguration:
    constructor(configuration) {
      super();
      if (!(configuration instanceof PHPickerConfiguration)) {
        throw new TypeError('new PHPickerViewController needs a PHPickerConfiguration, got ' +
                            describeValue(configuration));
      }
      constructNative(this, new.target, 'PHPickerViewController', [configuration]);
    }

    // The copy of the configuration made at construction
    get configuration() { return nativeGetOwned(this, 'configuration'); }
  });

  // Picking finished. Native code stores the results and sends an internal event with a number;
  // here the list of results is taken by number, and pick is built and dispatched. The detour is
  // because an event can carry only one object, and the results are a list
  const PHPickerViewControllerFinishEvent = ctx.defineEventClass(
    'PHPickerViewControllerFinishEvent', Event, { results: ['frozenArray', () => Object.freeze([])] });
  internalEventHandlers.set('@photos-picked', (picker, payload) => {
    const token = payload !== null && typeof payload === 'object' ? payload.token : null;
    const results = nativeCallObjectArray(picker, 'nacre:takeResults', [token]);
    dispatchEventOn(picker, new PHPickerViewControllerFinishEvent('pick', { results }));
  });

  // ---- Photo library ----
  //
  // Only the "add" path is bound: saving an image into it. Reading what's in the library needs full
  // library permission and isn't bound; to let the user pick images, use the picker above, which
  // needs no permission
  const PHPhotoLibrary = defineNativeClass('PHPhotoLibrary', class PHPhotoLibrary extends NSObject {
    constructor() { nativeOnly(new.target); }

    // The system singleton lives forever, so the class itself holds its wrapper
    static get sharedPhotoLibrary() {
      return own(this, 'sharedPhotoLibrary',
                 nativeClassObject('PHPhotoLibrary', 'sharedPhotoLibrary'));
    }

    // The current authorization status. Only reads; never shows the prompt
    static authorizationStatusForAccessLevel(accessLevel) {
      return nativeClassCallValue('PHPhotoLibrary', 'authorizationStatusForAccessLevel:',
                                  [accessLevel === undefined ? null : accessLevel]);
    }
    // The handler: part becomes a Promise that resolves with the authorization status.
    // If the user hasn't been asked, the system prompt is shown; if already asked, the current status
    // is given right away
    static requestAuthorizationForAccessLevel(accessLevel) {
      // A wrong level throws right here (native code knows the names), without waiting for the async
      // step
      PHPhotoLibrary.authorizationStatusForAccessLevel(accessLevel);
      return nativeCallAsync(PHPhotoLibrary.sharedPhotoLibrary,
                             'requestAuthorizationForAccessLevel:handler:', [accessLevel]);
    }

    // In ObjC this is performChanges:completionHandler:, whose first argument is a block that calls
    // [PHAssetChangeRequest creationRequestForAssetFromImage:image]. The system runs that block on
    // its own queue, not the main thread, so it can't be JS. Here it becomes an object whose key is
    // the name of the kind of change to make:
    //
    //     performChanges({ creationRequestForAssetFromImage: image })
    //
    // The completionHandler: part becomes a Promise. If the user hasn't been asked, permission is
    // requested for "add" first
    performChanges(changes) {
      const KEY = 'creationRequestForAssetFromImage';
      if (changes === null || typeof changes !== 'object') {
        throw new TypeError('performChanges needs { ' + KEY + ': image }, got ' +
                            describeValue(changes));
      }
      for (const key of Object.keys(changes)) {
        if (key !== KEY && changes[key] !== undefined) {
          throw new TypeError('performChanges does not support "' + key +
                              '" yet; the only supported change is ' + KEY);
        }
      }
      if (!has(changes, KEY)) {
        throw new TypeError('performChanges needs { ' + KEY + ': image }');
      }
      const image = changes[KEY];
      if (!(image instanceof UIImage)) {
        throw new TypeError(KEY + ' must be a UIImage, got ' + describeValue(image));
      }
      requireNative(this, 'performChanges');
      // The library copies the image in and doesn't hold it; the closure holds it until the Promise
      // settles
      return PHPhotoLibrary.requestAuthorizationForAccessLevel('addOnly')
        .then(() => nativeCallAsync(this, 'performChanges:completionHandler:', [image]))
        .then(() => undefined);
    }
  });
})
