// Fields carried by the multi-line text view's interception events. The native side is in
// NacreTextViewShould.mm.
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
//
// The four events themselves need nothing here: UITextView's subscription hook hands names to
// native as is, where that domain claims them. The range carried by beforeinput is already turned
// into an NSRange in the single-line text field part (converted by event name, shared by both
// classes); this only handles linkclick's.
(function (ctx) {
  'use strict';

  ctx.eventFieldConverters.set('UITextViewLinkClickEvent', (fields) => ({
    url: fields.url,
    range: new NSRange(fields.range.location, fields.range.length),
  }));
})
