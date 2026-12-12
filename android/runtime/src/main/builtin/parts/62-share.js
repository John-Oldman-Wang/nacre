// System share sheet: activity.canShare() and activity.share() with text, URL, and
// FileProvider-backed local files. The native side is ShareDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing Activity (10-view.js) without changing
// that file.
(function (ctx) {
  'use strict';

  const {
    Activity,
    DOMException,
    define,
    describeValue,
    isDestroyed,
    nativeCall,
    nativeCallAsync,
    nativeClassCallValue,
    requireInstance,
    toTextOrNull,
  } = ctx;

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const failed = (method, on) => "Failed to execute '" + method + "' on '" + on + "'";

  function rejecting(fn) {
    try {
      return fn();
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function normalizeFiles(files, what) {
    if (files === undefined || files === null) return [];
    if (!isObject(files) || typeof files[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': files must be an array of paths or ShareFile objects, got ' + describeValue(files));
    }
    const out = [];
    for (const entry of files) {
      if (typeof entry === 'string') {
        if (entry === '') throw new TypeError(what + ': file path must be a non-empty string');
        out.push({ path: entry, mimeType: null, name: null });
      } else if (isObject(entry) && !Array.isArray(entry)) {
        if (typeof entry.path !== 'string' || entry.path === '') {
          throw new TypeError(what + ': file.path must be a non-empty string');
        }
        const mimeType = toTextOrNull(entry.mimeType);
        if (mimeType === '') throw new TypeError(what + ': file.mimeType is empty');
        const name = toTextOrNull(entry.name);
        if (name === '') throw new TypeError(what + ': file.name is empty');
        out.push({ path: entry.path, mimeType, name });
      } else {
        throw new TypeError(what + ': each item in files must be a string or a ShareFile object, got ' + describeValue(entry));
      }
    }
    return out;
  }

  function parseShareOptions(self, args, methodName) {
    const what = failed(methodName, 'Activity');
    requireInstance(self, Activity, what);
    if (args.length < 1) {
      throw new TypeError(what + ': 1 argument required, but only 0 present.');
    }
    const options = args[0];
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
    }
    const text = toTextOrNull(options.text);
    const url = toTextOrNull(options.url);
    const title = toTextOrNull(options.title);
    const subject = toTextOrNull(options.subject);
    const chooserTitle = toTextOrNull(options.chooserTitle);
    const files = normalizeFiles(options.files, what);
    const normalizedText = text === '' ? null : text;
    const normalizedUrl = url === '' ? null : url;
    const hasContent = normalizedText !== null || normalizedUrl !== null || files.length > 0;
    return {
      hasContent,
      payload: {
        text: normalizedText,
        url: normalizedUrl,
        title: title === '' ? null : title,
        subject: subject === '' ? null : subject,
        chooserTitle: chooserTitle === '' ? null : chooserTitle,
        files,
      },
    };
  }

  // Activities with a share sheet currently open
  const sharing = new WeakSet();

  define(Activity.prototype, 'canShare', function canShare(options) {
    const parsed = parseShareOptions(this, arguments, 'canShare');
    if (!parsed.hasContent || isDestroyed(this)) return false;
    return nativeCall(this, 'canShare', [parsed.payload]);
  });

  define(Activity.prototype, 'share', function share(options) {
    return rejecting(() => {
      const what = failed('share', 'Activity');
      const parsed = parseShareOptions(this, arguments, 'share');
      if (!parsed.hasContent) {
        throw new TypeError(what + ': at least one of text, url, or non-empty files is required');
      }
      if (isDestroyed(this)) {
        throw new DOMException(what + ': the activity has been destroyed', 'InvalidStateError');
      }
      if (sharing.has(this)) {
        throw new DOMException(what + ': a share sheet is already open on this activity', 'InvalidStateError');
      }
      sharing.add(this);
      const done = () => { sharing.delete(this); };
      return nativeCallAsync(this, 'share', [parsed.payload]).then(
        (result) => {
          done();
          return Object.freeze({
            completed: Boolean(result && result.completed),
            target: result && result.target != null ? String(result.target) : null,
          });
        },
        (err) => {
          done();
          throw err;
        },
      );
    });
  });

  // Internal inspection hook for verifying Intent and FileProvider URI generation without
  // launching the chooser; keyed by a Symbol so it stays off public enumeration and check-types.
  Object.defineProperty(Activity.prototype, Symbol.for('nacre.share.inspect'), {
    value: function inspectShare(options) {
      const parsed = parseShareOptions(this, arguments, 'share');
      if (!parsed.hasContent) {
        throw new TypeError(failed('share', 'Activity') + ': at least one of text, url, or non-empty files is required');
      }
      return nativeClassCallValue('@share', 'inspect', [parsed.payload]);
    },
    configurable: true,
  });
})
