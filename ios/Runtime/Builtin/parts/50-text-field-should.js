// Fields carried by the text field's should… events
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
//
// The five should… events themselves need nothing here: UITextField inherits UIControl's
// subscription hook, which hands names to native as is, where a registered domain claims them
// (NacreTextFieldDelegate.mm).
// This only takes care of one thing: the range carried by beforeinput crosses the bridge as {
// location, length } and is turned into an NSRange, the same type as UITextView.selectedRange.
(function (ctx) {
  'use strict';

  ctx.eventFieldConverters.set('UITextBeforeInputEvent', (fields) => {
    const range = fields.range;
    // NSRange is defined in the multi-line text part; this function only runs when an event is
    // dispatched, by which time it exists
    return {
      range: new NSRange(range.location, range.length),
      replacementString: fields.replacementString,
    };
  });
})
