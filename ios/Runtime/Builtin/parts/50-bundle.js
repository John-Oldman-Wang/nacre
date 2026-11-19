// The app bundle: NSBundle. The bundle's path, finding resources by name, Info.plist, the languages
// the app supports and uses.
// For reading the project's own assets/, application.fileSystem.assets (19-filesystem.js) is more
// direct.
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    defineNativeClass,
    nativeCall,
    nativeCallObject,
    nativeClassCall,
    nativeClassCallValue,
    nativeClassObject,
    nativeGet,
    nativeOnly,
    requireNative,
    toText,
    toTextOrNull,
  } = ctx;

  // options objects: null and undefined count as an empty object; members that are undefined count
  // as absent
  function optionsOf(options) { return options == null ? {} : options; }

  // String array arguments. Only arrays are accepted; each item is converted as a string
  function stringList(value, what) {
    if (!Array.isArray(value)) throw new TypeError(what + ' needs an array of strings');
    return value.map((item) => toText(item));
  }

  defineNativeClass('NSBundle', class NSBundle extends NSObject {
    // Can't be `new`ed: the app's bundle comes from mainBundle, other bundles from bundleWithPath
    constructor() { nativeOnly(new.target); }

    static get mainBundle() { return nativeClassObject('NSBundle', 'mainBundle'); }
    static bundleWithPath(path) {
      return nativeClassCall('NSBundle', 'bundleWithPath:', [toText(path)]);
    }
    static bundleWithIdentifier(identifier) {
      return nativeClassCall('NSBundle', 'bundleWithIdentifier:', [toText(identifier)]);
    }
    static preferredLocalizationsFromArray(localizationsArray, options) {
      const list = stringList(localizationsArray, 'preferredLocalizationsFromArray');
      const o = optionsOf(options);
      if (o.forPreferences === undefined) {
        return nativeClassCallValue('NSBundle', 'preferredLocalizationsFromArray:', [list]);
      }
      const prefs = o.forPreferences === null ? null : stringList(o.forPreferences, 'forPreferences');
      return nativeClassCallValue('NSBundle', 'preferredLocalizationsFromArray:forPreferences:', [list, prefs]);
    }

    get bundlePath() { requireNative(this, 'bundlePath'); return nativeGet(this, 'bundlePath'); }
    get resourcePath() { requireNative(this, 'resourcePath'); return nativeGet(this, 'resourcePath'); }
    get bundleIdentifier() { requireNative(this, 'bundleIdentifier'); return nativeGet(this, 'bundleIdentifier'); }
    get infoDictionary() { requireNative(this, 'infoDictionary'); return nativeGet(this, 'infoDictionary'); }
    get localizedInfoDictionary() {
      requireNative(this, 'localizedInfoDictionary');
      return nativeGet(this, 'localizedInfoDictionary');
    }
    get localizations() { requireNative(this, 'localizations'); return nativeGet(this, 'localizations'); }
    get preferredLocalizations() {
      requireNative(this, 'preferredLocalizations');
      return nativeGet(this, 'preferredLocalizations');
    }
    get developmentLocalization() {
      requireNative(this, 'developmentLocalization');
      return nativeGet(this, 'developmentLocalization');
    }

    objectForInfoDictionaryKey(key) {
      return nativeCall(this, 'objectForInfoDictionaryKey:', [toText(key)]);
    }

    // Picks the selector by which options are present: forLocalization uses the four-part one,
    // inDirectory the three-part one
    pathForResource(name, options) {
      const o = optionsOf(options);
      const args = [toTextOrNull(name), toTextOrNull(o.ofType)];
      if (o.forLocalization !== undefined) {
        return nativeCall(this, 'pathForResource:ofType:inDirectory:forLocalization:',
                          [...args, toTextOrNull(o.inDirectory), toTextOrNull(o.forLocalization)]);
      }
      if (o.inDirectory !== undefined) {
        return nativeCall(this, 'pathForResource:ofType:inDirectory:', [...args, toTextOrNull(o.inDirectory)]);
      }
      return nativeCall(this, 'pathForResource:ofType:', args);
    }
    pathsForResourcesOfType(ext, options) {
      const o = optionsOf(options);
      const args = [toTextOrNull(ext), toTextOrNull(o.inDirectory)];
      if (o.forLocalization !== undefined) {
        return nativeCall(this, 'pathsForResourcesOfType:inDirectory:forLocalization:',
                          [...args, toTextOrNull(o.forLocalization)]);
      }
      return nativeCall(this, 'pathsForResourcesOfType:inDirectory:', args);
    }

    localizedStringForKey(key, options) {
      const o = optionsOf(options);
      const args = [toText(key), toTextOrNull(o.value), toTextOrNull(o.table)];
      if (o.localizations !== undefined) {
        return nativeCall(this, 'localizedStringForKey:value:table:localizations:',
                          [...args, stringList(o.localizations, 'localizations')]);
      }
      return nativeCall(this, 'localizedStringForKey:value:table:', args);
    }
    localizedAttributedStringForKey(key, options) {
      const o = optionsOf(options);
      return nativeCallObject(this, 'localizedAttributedStringForKey:value:table:',
                              [toText(key), toTextOrNull(o.value), toTextOrNull(o.table)]);
    }
  });
})
