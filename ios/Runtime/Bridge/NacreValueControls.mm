// Value controls: UISwitch, UISlider, UIStepper, UISegmentedControl, UIPageControl, UIDatePicker.
// All six are UIControl subclasses.
//
// One domain per file, holding its branches on every channel; each entry point returns whether it
// claims the call. This domain is **registered** (the +load at the end of the file, see
// NacreRegisterDomain in NacreExtension.h): the core dispatcher, the internal header and
// NacreRuntime.mm do not know about it, so every function here is static.
//
// There is no event code here: change and the other 16 control events go through the core's
// existing UIControl branch, which the JS side gets by inheriting from UIControl.
//
// Every "measured" in this file was measured with a small headless native program on the iPhone Air
// simulator (iOS 27.2). These measurements decide which values below are stopped first: UIKit
// reacts to out-of-range values in three ways (throwing an ObjC exception, quietly changing it to
// another value, doing nothing), and the latter two are "a write that fails without an error" on
// the JS side.

#import "NacreBridge.h"

#include <cfloat>
#include <cmath>

namespace nacre_bridge {

// ---- Enums ----

NACRE_ENUM_MAP(SliderStyle, UISliderStyle,
               @"default": @(UISliderStyleDefault),
               @"thumbless": @(UISliderStyleThumbless))

NACRE_ENUM_MAP(PageControlBackgroundStyle, UIPageControlBackgroundStyle,
               @"automatic": @(UIPageControlBackgroundStyleAutomatic),
               @"prominent": @(UIPageControlBackgroundStyleProminent),
               @"minimal": @(UIPageControlBackgroundStyleMinimal))

NACRE_ENUM_MAP(PageControlDirection, UIPageControlDirection,
               @"natural": @(UIPageControlDirectionNatural),
               @"leftToRight": @(UIPageControlDirectionLeftToRight),
               @"rightToLeft": @(UIPageControlDirectionRightToLeft),
               @"topToBottom": @(UIPageControlDirectionTopToBottom),
               @"bottomToTop": @(UIPageControlDirectionBottomToTop))

NACRE_ENUM_MAP(PageControlInteractionState, UIPageControlInteractionState,
               @"none": @(UIPageControlInteractionStateNone),
               @"discrete": @(UIPageControlInteractionStateDiscrete),
               @"continuous": @(UIPageControlInteractionStateContinuous))

NACRE_ENUM_MAP(DatePickerMode, UIDatePickerMode,
               @"time": @(UIDatePickerModeTime),
               @"date": @(UIDatePickerModeDate),
               @"dateAndTime": @(UIDatePickerModeDateAndTime),
               @"countDownTimer": @(UIDatePickerModeCountDownTimer),
               @"yearAndMonth": @(UIDatePickerModeYearAndMonth))

NACRE_ENUM_MAP(DatePickerStyle, UIDatePickerStyle,
               @"automatic": @(UIDatePickerStyleAutomatic),
               @"wheels": @(UIDatePickerStyleWheels),
               @"compact": @(UIDatePickerStyleCompact),
               @"inline": @(UIDatePickerStyleInline))

// ---- Small helpers ----

// UISlider's three values are float in ObjC. JS gives a double, and casting one outside float's
// range directly gives inf; pin it to float's two ends, after which the slider itself pins it
// between min / max
static float ToFloat(double d) {
  if (d > FLT_MAX) return FLT_MAX;
  if (d < -FLT_MAX) return -FLT_MAX;
  return (float)d;
}

// On the bridge a date is "milliseconds since 1970", a JSON number, the same quantity as JS's
// Date.prototype.getTime(). null is JSON's null.
// Rounded to whole milliseconds: NSDate is seconds as a double, and a new picker's default date
// carries microseconds
static id DateToJSON(NSDate* date) {
  if (date == nil) return NSNull.null;
  return @(std::round(date.timeIntervalSince1970 * 1000.0));
}

// The value-taking functions below return true when **the value is usable**, so the NACRE_NUM
// family of macros cannot be used inside them (on failure the macros make the enclosing function
// return "true", which means the opposite here)

static bool DateValue(NSString* what, id value, NSDate* __strong* out, std::string* error) {
  if (!RequireNumber(value, what, error)) return false;
  *out = [NSDate dateWithTimeIntervalSince1970:SafeNumber(value) / 1000.0];
  return true;
}

// Counts: must not be negative
static bool CountValue(NSString* what, id value, NSInteger* out, std::string* error) {
  if (!RequireInteger(value, what, error)) return false;
  double d = SafeNumber(value);
  if (d < 0) {
    *error = [NSString stringWithFormat:@"%@ must be a non-negative integer, got %@", what,
                                        value].UTF8String;
    return false;
  }
  *out = (NSInteger)d;
  return true;
}

// Index of an existing item: 0 to count - 1. what is the subject in the error message
static bool IndexValue(NSString* what, NSString* noun, id value, NSInteger count,
                       NSInteger* out, std::string* error) {
  if (!RequireInteger(value, what, error)) return false;
  double d = SafeNumber(value);
  if (d < 0 || d >= count) {
    *error = count == 0
                 ? [NSString stringWithFormat:@"%@: %@ %@ is out of range; there are none",
                                              what, noun, value].UTF8String
                 : [NSString stringWithFormat:@"%@: %@ %@ is out of range; expected 0 to %ld",
                                              what, noun, value, (long)(count - 1)].UTF8String;
    return false;
  }
  *out = (NSInteger)d;
  return true;
}

// State arguments: string array -> UIControlState. The same table as the UIButton group
static bool StateValue(NSString* what, id value, UIControlState* out, std::string* error) {
  id bad = nil;
  if (ControlStateArgFromNames(value, out, &bad)) return true;
  *error = bad != nil
               ? EnumError(what, bad, NamesForControlStateArg())
               : [NSString stringWithFormat:
                     @"%@ needs an array of state names; expected any of: %@", what,
                     NamesForControlStateArg()].UTF8String;
  return false;
}

// Image arguments. May be null; a given object must be a UIImage, otherwise an error is filled in
// rather than swallowing it as nil.
// Returns true when the value is usable
static bool imageArg(const NacreArgs& args, size_t i, NSString* sel, UIImage* __strong* out,
                     std::string* error) {
  id given = args.object(i);
  // An object slot is null in the scalar path. If the scalar path holds something, JS gave
  // something that is not a native object (a string, a number, a plain object): that is not "no
  // image", it is a wrong value
  id scalar = args.value(i);
  BOOL isNull = given == nil && (scalar == nil || scalar == NSNull.null);
  if (isNull || [given isKindOfClass:UIImage.class]) {
    *out = given;
    return true;
  }
  NSString* first = [sel componentsSeparatedByString:@":"].firstObject;
  ObjectTypeError(first.UTF8String, "UIImage", true, error);
  return false;
}

// Taking values when writing object properties. NACRE_OBJECT_OR_NIL cannot be used here: on failure
// it does `return;`, while this channel of registered domains returns bool. Returns true when the
// value is usable
static bool ObjectOrNil(id value, Class cls, const char* className, const std::string& name,
                        std::string* error) {
  if (value == nil || [value isKindOfClass:cls]) return true;
  ObjectTypeError(name, className, true, error);
  return false;
}

// The countdown and year-month modes only have the wheels style
static bool WheelsOnly(UIDatePickerMode mode) {
  return mode == UIDatePickerModeCountDownTimer || mode == UIDatePickerModeYearAndMonth;
}
static bool NotWheels(UIDatePickerStyle style) {
  return style == UIDatePickerStyleCompact || style == UIDatePickerStyleInline;
}

// ---- Scalar properties: read ----

static id ReadSwitchProperty(id object, NSString* key) {
  UISwitch* sw = (UISwitch*)object;
  if ([key isEqualToString:@"isOn"]) return @(sw.isOn);
  return nil;
}

static id ReadSliderProperty(id object, NSString* key) {
  UISlider* slider = (UISlider*)object;
  // Convert float to double before handing it out: 0.3 reads back as 0.30000001192092896, passing
  // on the fact that native is single precision as is, like UIView.alpha
  if ([key isEqualToString:@"value"]) return @((double)slider.value);
  if ([key isEqualToString:@"minimumValue"]) return @((double)slider.minimumValue);
  if ([key isEqualToString:@"maximumValue"]) return @((double)slider.maximumValue);
  if ([key isEqualToString:@"isContinuous"]) return @(slider.isContinuous);
  if ([key isEqualToString:@"sliderStyle"]) return NameForSliderStyle(slider.sliderStyle);
  return nil;
}

static id ReadStepperProperty(id object, NSString* key) {
  UIStepper* stepper = (UIStepper*)object;
  if ([key isEqualToString:@"value"]) return @(stepper.value);
  if ([key isEqualToString:@"minimumValue"]) return @(stepper.minimumValue);
  if ([key isEqualToString:@"maximumValue"]) return @(stepper.maximumValue);
  if ([key isEqualToString:@"stepValue"]) return @(stepper.stepValue);
  if ([key isEqualToString:@"isContinuous"]) return @(stepper.isContinuous);
  if ([key isEqualToString:@"autorepeat"]) return @(stepper.autorepeat);
  if ([key isEqualToString:@"wraps"]) return @(stepper.wraps);
  return nil;
}

static id ReadSegmentedProperty(id object, NSString* key) {
  UISegmentedControl* seg = (UISegmentedControl*)object;
  if ([key isEqualToString:@"numberOfSegments"]) return @(seg.numberOfSegments);
  if ([key isEqualToString:@"selectedSegmentIndex"]) {
    // "No selection" is -1 in the header (UISegmentedControlNoSegment). Measured: after deleting
    // the selected segment it reads -2, so any negative number is normalized to -1
    NSInteger index = seg.selectedSegmentIndex;
    return @(index < 0 ? -1 : index);
  }
  if ([key isEqualToString:@"isMomentary"]) return @(seg.isMomentary);
  if ([key isEqualToString:@"apportionsSegmentWidthsByContent"]) {
    return @(seg.apportionsSegmentWidthsByContent);
  }
  return nil;
}

static id ReadPageControlProperty(id object, NSString* key) {
  UIPageControl* pages = (UIPageControl*)object;
  if ([key isEqualToString:@"numberOfPages"]) return @(pages.numberOfPages);
  if ([key isEqualToString:@"currentPage"]) return @(pages.currentPage);
  if ([key isEqualToString:@"hidesForSinglePage"]) return @(pages.hidesForSinglePage);
  if ([key isEqualToString:@"allowsContinuousInteraction"]) {
    return @(pages.allowsContinuousInteraction);
  }
  if ([key isEqualToString:@"backgroundStyle"]) {
    return NameForPageControlBackgroundStyle(pages.backgroundStyle);
  }
  if ([key isEqualToString:@"direction"]) return NameForPageControlDirection(pages.direction);
  if ([key isEqualToString:@"interactionState"]) {
    return NameForPageControlInteractionState(pages.interactionState);
  }
  return nil;
}

static id ReadDatePickerProperty(id object, NSString* key) {
  UIDatePicker* picker = (UIDatePicker*)object;
  if ([key isEqualToString:@"date"]) return DateToJSON(picker.date);
  if ([key isEqualToString:@"minimumDate"]) return DateToJSON(picker.minimumDate);
  if ([key isEqualToString:@"maximumDate"]) return DateToJSON(picker.maximumDate);
  if ([key isEqualToString:@"datePickerMode"]) return NameForDatePickerMode(picker.datePickerMode);
  if ([key isEqualToString:@"preferredDatePickerStyle"]) {
    return NameForDatePickerStyle(picker.preferredDatePickerStyle);
  }
  if ([key isEqualToString:@"datePickerStyle"]) {
    return NameForDatePickerStyle(picker.datePickerStyle);
  }
  if ([key isEqualToString:@"countDownDuration"]) return @(picker.countDownDuration);
  if ([key isEqualToString:@"minuteInterval"]) return @(picker.minuteInterval);
  if ([key isEqualToString:@"roundsToMinuteInterval"]) return @(picker.roundsToMinuteInterval);
  return nil;
}

static id ReadValueControlsProperty(id object, NSString* key) {
  if ([object isKindOfClass:UISwitch.class]) return ReadSwitchProperty(object, key);
  if ([object isKindOfClass:UISlider.class]) return ReadSliderProperty(object, key);
  if ([object isKindOfClass:UIStepper.class]) return ReadStepperProperty(object, key);
  if ([object isKindOfClass:UISegmentedControl.class]) return ReadSegmentedProperty(object, key);
  if ([object isKindOfClass:UIPageControl.class]) return ReadPageControlProperty(object, key);
  if ([object isKindOfClass:UIDatePicker.class]) return ReadDatePickerProperty(object, key);
  return nil;
}

// ---- Scalar properties: write ----

static BOOL WriteSwitchProperty(id object, NSString* key, id value, std::string* error) {
  UISwitch* sw = (UISwitch*)object;
  if ([key isEqualToString:@"isOn"]) { sw.on = NACRE_BOOL(value, key); return YES; }
  return NO;
}

static BOOL WriteSliderProperty(id object, NSString* key, id value, std::string* error) {
  UISlider* slider = (UISlider*)object;
  if ([key isEqualToString:@"value"]) {
    slider.value = ToFloat(NACRE_NUM(value, key));
    return YES;
  }
  // Measured: writing a minimum larger than the maximum (or the reverse) is not an error in UIKit;
  // the other end is pulled to match
  if ([key isEqualToString:@"minimumValue"]) {
    slider.minimumValue = ToFloat(NACRE_NUM(value, key));
    return YES;
  }
  if ([key isEqualToString:@"maximumValue"]) {
    slider.maximumValue = ToFloat(NACRE_NUM(value, key));
    return YES;
  }
  if ([key isEqualToString:@"isContinuous"]) {
    slider.continuous = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"sliderStyle"]) {
    UISliderStyle style;
    if (!SliderStyleFromName(value, &style)) {
      *error = EnumError(key, value, NamesForSliderStyle());
      return YES;
    }
    slider.sliderStyle = style;
    return YES;
  }
  return NO;
}

static BOOL WriteStepperProperty(id object, NSString* key, id value, std::string* error) {
  UIStepper* stepper = (UIStepper*)object;
  if ([key isEqualToString:@"value"]) { stepper.value = NACRE_NUM(value, key); return YES; }
  // The header says the minimum must be less than the maximum. Measured, it need not be: no error,
  // and the other end is pulled to match
  if ([key isEqualToString:@"minimumValue"]) {
    stepper.minimumValue = NACRE_NUM(value, key);
    return YES;
  }
  if ([key isEqualToString:@"maximumValue"]) {
    stepper.maximumValue = NACRE_NUM(value, key);
    return YES;
  }
  if ([key isEqualToString:@"stepValue"]) {
    double step = NACRE_NUM(value, key);
    // Measured: UIKit throws NSInvalidArgumentException for 0 and negative values
    if (step <= 0) {
      *error = [NSString stringWithFormat:@"stepValue must be greater than 0, got %@", value]
                   .UTF8String;
      return YES;
    }
    stepper.stepValue = step;
    return YES;
  }
  if ([key isEqualToString:@"isContinuous"]) {
    stepper.continuous = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"autorepeat"]) {
    stepper.autorepeat = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"wraps"]) { stepper.wraps = NACRE_BOOL(value, key); return YES; }
  return NO;
}

static BOOL WriteSegmentedProperty(id object, NSString* key, id value, std::string* error) {
  UISegmentedControl* seg = (UISegmentedControl*)object;
  if ([key isEqualToString:@"selectedSegmentIndex"]) {
    NSInteger index = NACRE_INT(value, key);
    // Measured: for an out-of-range index UIKit does nothing and reports nothing, and a negative
    // number like -2 is even stored as is
    NSInteger count = (NSInteger)seg.numberOfSegments;
    if (index < -1 || index >= count) {
      *error = count == 0
                   ? [NSString stringWithFormat:
                         @"selectedSegmentIndex %ld is out of range; there are no segments, "
                         @"so only -1 (none selected) is allowed", (long)index].UTF8String
                   : [NSString stringWithFormat:
                         @"selectedSegmentIndex %ld is out of range; expected 0 to %ld, "
                         @"or -1 for none selected", (long)index, (long)(count - 1)].UTF8String;
      return YES;
    }
    seg.selectedSegmentIndex = index;
    return YES;
  }
  if ([key isEqualToString:@"isMomentary"]) {
    seg.momentary = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"apportionsSegmentWidthsByContent"]) {
    seg.apportionsSegmentWidthsByContent = NACRE_BOOL(value, key);
    return YES;
  }
  return NO;
}

static BOOL WritePageControlProperty(id object, NSString* key, id value, std::string* error) {
  UIPageControl* pages = (UIPageControl*)object;
  if ([key isEqualToString:@"numberOfPages"]) {
    // Measured: UIKit treats negative numbers as 0. As with gesture counts, a negative count is
    // rejected outright
    NSInteger count = 0;
    if (CountValue(key, value, &count, error)) pages.numberOfPages = count;
    return YES;
  }
  // UIKit pins an out-of-range page number between 0 and the last page (behavior stated in the
  // header); not stopped
  if ([key isEqualToString:@"currentPage"]) {
    pages.currentPage = NACRE_INT(value, key);
    return YES;
  }
  if ([key isEqualToString:@"hidesForSinglePage"]) {
    pages.hidesForSinglePage = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"allowsContinuousInteraction"]) {
    pages.allowsContinuousInteraction = NACRE_BOOL(value, key);
    return YES;
  }
  if ([key isEqualToString:@"backgroundStyle"]) {
    UIPageControlBackgroundStyle style;
    if (!PageControlBackgroundStyleFromName(value, &style)) {
      *error = EnumError(key, value, NamesForPageControlBackgroundStyle());
      return YES;
    }
    pages.backgroundStyle = style;
    return YES;
  }
  if ([key isEqualToString:@"direction"]) {
    UIPageControlDirection direction;
    if (!PageControlDirectionFromName(value, &direction)) {
      *error = EnumError(key, value, NamesForPageControlDirection());
      return YES;
    }
    pages.direction = direction;
    return YES;
  }
  return NO;
}

static BOOL WriteDatePickerProperty(id object, NSString* key, id value, std::string* error) {
  UIDatePicker* picker = (UIDatePicker*)object;
  if ([key isEqualToString:@"date"]) {
    NSDate* date = nil;
    if (DateValue(key, value, &date, error)) picker.date = date;
    return YES;
  }
  if ([key isEqualToString:@"minimumDate"]) {
    NSDate* date = nil;
    if (value == nil) {
      picker.minimumDate = nil;
    } else if (DateValue(key, value, &date, error)) {
      picker.minimumDate = date;
    }
    return YES;
  }
  if ([key isEqualToString:@"maximumDate"]) {
    NSDate* date = nil;
    if (value == nil) {
      picker.maximumDate = nil;
    } else if (DateValue(key, value, &date, error)) {
      picker.maximumDate = date;
    }
    return YES;
  }
  // Countdown and year-month only have the wheels style. Measured: combined with compact or inline,
  // UIKit throws NSInternalInconsistencyException, whether the mode or the style is written first.
  // So each of the two properties stops half of it
  if ([key isEqualToString:@"datePickerMode"]) {
    UIDatePickerMode mode;
    if (!DatePickerModeFromName(value, &mode)) {
      *error = EnumError(key, value, NamesForDatePickerMode());
      return YES;
    }
    if (WheelsOnly(mode) && NotWheels(picker.preferredDatePickerStyle)) {
      *error = [NSString stringWithFormat:
                   @"datePickerMode \"%@\" only works with the wheels style, but "
                   @"preferredDatePickerStyle is \"%@\"; set it to \"wheels\" or "
                   @"\"automatic\" first", value,
                   NameForDatePickerStyle(picker.preferredDatePickerStyle)].UTF8String;
      return YES;
    }
    picker.datePickerMode = mode;
    return YES;
  }
  if ([key isEqualToString:@"preferredDatePickerStyle"]) {
    UIDatePickerStyle style;
    if (!DatePickerStyleFromName(value, &style)) {
      *error = EnumError(key, value, NamesForDatePickerStyle());
      return YES;
    }
    if (NotWheels(style) && WheelsOnly(picker.datePickerMode)) {
      *error = [NSString stringWithFormat:
                   @"preferredDatePickerStyle \"%@\" does not support datePickerMode \"%@\"; "
                   @"that mode only works with \"wheels\" or \"automatic\"", value,
                   NameForDatePickerMode(picker.datePickerMode)].UTF8String;
      return YES;
    }
    picker.preferredDatePickerStyle = style;
    return YES;
  }
  if ([key isEqualToString:@"countDownDuration"]) {
    double seconds = NACRE_NUM(value, key);
    // Measured: written in any other mode, UIKit simply discards it (writing 300 reads back 0, and
    // it is not recovered after switching to countdown mode)
    if (picker.datePickerMode != UIDatePickerModeCountDownTimer) {
      *error = [NSString stringWithFormat:
                   @"countDownDuration can only be set while datePickerMode is "
                   @"\"countDownTimer\"; it is \"%@\"",
                   NameForDatePickerMode(picker.datePickerMode)].UTF8String;
      return YES;
    }
    // Measured: when out of range UIKit reports no error and quietly turns it into 60. The upper
    // bound, 23:59, is from the header
    if (seconds < 0 || seconds > 86399) {
      *error = [NSString stringWithFormat:
                   @"countDownDuration must be between 0 and 86399 seconds, got %@", value]
                   .UTF8String;
      return YES;
    }
    picker.countDownDuration = seconds;
    return YES;
  }
  if ([key isEqualToString:@"minuteInterval"]) {
    NSInteger interval = NACRE_INT(value, key);
    // Measured: for an invalid interval UIKit does nothing and reports nothing. The rule is from
    // the header: it must divide 60 evenly, minimum 1, maximum 30
    if (interval < 1 || interval > 30 || 60 % interval != 0) {
      *error = [NSString stringWithFormat:
                   @"minuteInterval must divide 60 evenly and be between 1 and 30, got %ld",
                   (long)interval].UTF8String;
      return YES;
    }
    picker.minuteInterval = interval;
    return YES;
  }
  if ([key isEqualToString:@"roundsToMinuteInterval"]) {
    picker.roundsToMinuteInterval = NACRE_BOOL(value, key);
    return YES;
  }
  return NO;
}

static BOOL WriteValueControlsProperty(id object, NSString* key, id value, std::string* error) {
  if ([object isKindOfClass:UISwitch.class]) return WriteSwitchProperty(object, key, value, error);
  if ([object isKindOfClass:UISlider.class]) return WriteSliderProperty(object, key, value, error);
  if ([object isKindOfClass:UIStepper.class]) {
    return WriteStepperProperty(object, key, value, error);
  }
  if ([object isKindOfClass:UISegmentedControl.class]) {
    return WriteSegmentedProperty(object, key, value, error);
  }
  if ([object isKindOfClass:UIPageControl.class]) {
    return WritePageControlProperty(object, key, value, error);
  }
  if ([object isKindOfClass:UIDatePicker.class]) {
    return WriteDatePickerProperty(object, key, value, error);
  }
  return NO;
}

// ---- Object properties: colors and images ----
// Colors are strings on the JS side; what crosses the bridge is a UIColor object (the same path as
// UIView.backgroundColor). These properties are all nullable in ObjC: null means "use the system
// default"

static nacre::NativeObjectRef ReadValueControlsObjectProperty(id object,
                                                              const std::string& name) {
  if ([object isKindOfClass:UISwitch.class]) {
    UISwitch* sw = (UISwitch*)object;
    if (name == "onTintColor") return {NacreKeep(sw.onTintColor), "UIColor"};
    if (name == "thumbTintColor") return {NacreKeep(sw.thumbTintColor), "UIColor"};
  }
  if ([object isKindOfClass:UISlider.class]) {
    UISlider* slider = (UISlider*)object;
    if (name == "minimumTrackTintColor") {
      return {NacreKeep(slider.minimumTrackTintColor), "UIColor"};
    }
    if (name == "maximumTrackTintColor") {
      return {NacreKeep(slider.maximumTrackTintColor), "UIColor"};
    }
    if (name == "thumbTintColor") return {NacreKeep(slider.thumbTintColor), "UIColor"};
    if (name == "minimumValueImage") return {NacreKeep(slider.minimumValueImage), "UIImage"};
    if (name == "maximumValueImage") return {NacreKeep(slider.maximumValueImage), "UIImage"};
    if (name == "currentThumbImage") return {NacreKeep(slider.currentThumbImage), "UIImage"};
    if (name == "currentMinimumTrackImage") {
      return {NacreKeep(slider.currentMinimumTrackImage), "UIImage"};
    }
    if (name == "currentMaximumTrackImage") {
      return {NacreKeep(slider.currentMaximumTrackImage), "UIImage"};
    }
  }
  if ([object isKindOfClass:UISegmentedControl.class]) {
    UISegmentedControl* seg = (UISegmentedControl*)object;
    if (name == "selectedSegmentTintColor") {
      return {NacreKeep(seg.selectedSegmentTintColor), "UIColor"};
    }
  }
  if ([object isKindOfClass:UIPageControl.class]) {
    UIPageControl* pages = (UIPageControl*)object;
    if (name == "pageIndicatorTintColor") {
      return {NacreKeep(pages.pageIndicatorTintColor), "UIColor"};
    }
    if (name == "currentPageIndicatorTintColor") {
      return {NacreKeep(pages.currentPageIndicatorTintColor), "UIColor"};
    }
    if (name == "preferredIndicatorImage") {
      return {NacreKeep(pages.preferredIndicatorImage), "UIImage"};
    }
    if (name == "preferredCurrentPageIndicatorImage") {
      return {NacreKeep(pages.preferredCurrentPageIndicatorImage), "UIImage"};
    }
  }
  return {};
}

static bool WriteValueControlsObjectProperty(id object, const std::string& name, id value,
                                             std::string* error) {
  Class color = UIColor.class;
  Class image = UIImage.class;
  if ([object isKindOfClass:UISwitch.class]) {
    UISwitch* sw = (UISwitch*)object;
    if (name == "onTintColor") {
      if (ObjectOrNil(value, color, "UIColor", name, error)) sw.onTintColor = value;
      return true;
    }
    if (name == "thumbTintColor") {
      if (ObjectOrNil(value, color, "UIColor", name, error)) sw.thumbTintColor = value;
      return true;
    }
  }
  if ([object isKindOfClass:UISlider.class]) {
    UISlider* slider = (UISlider*)object;
    if (name == "minimumTrackTintColor") {
      if (ObjectOrNil(value, color, "UIColor", name, error)) slider.minimumTrackTintColor = value;
      return true;
    }
    if (name == "maximumTrackTintColor") {
      if (ObjectOrNil(value, color, "UIColor", name, error)) slider.maximumTrackTintColor = value;
      return true;
    }
    if (name == "thumbTintColor") {
      if (ObjectOrNil(value, color, "UIColor", name, error)) slider.thumbTintColor = value;
      return true;
    }
    if (name == "minimumValueImage") {
      if (ObjectOrNil(value, image, "UIImage", name, error)) slider.minimumValueImage = value;
      return true;
    }
    if (name == "maximumValueImage") {
      if (ObjectOrNil(value, image, "UIImage", name, error)) slider.maximumValueImage = value;
      return true;
    }
  }
  if ([object isKindOfClass:UISegmentedControl.class]) {
    UISegmentedControl* seg = (UISegmentedControl*)object;
    if (name == "selectedSegmentTintColor") {
      if (ObjectOrNil(value, color, "UIColor", name, error)) seg.selectedSegmentTintColor = value;
      return true;
    }
  }
  if ([object isKindOfClass:UIPageControl.class]) {
    UIPageControl* pages = (UIPageControl*)object;
    if (name == "pageIndicatorTintColor") {
      if (ObjectOrNil(value, color, "UIColor", name, error)) pages.pageIndicatorTintColor = value;
      return true;
    }
    if (name == "currentPageIndicatorTintColor") {
      if (ObjectOrNil(value, color, "UIColor", name, error)) {
        pages.currentPageIndicatorTintColor = value;
      }
      return true;
    }
    if (name == "preferredIndicatorImage") {
      if (ObjectOrNil(value, image, "UIImage", name, error)) pages.preferredIndicatorImage = value;
      return true;
    }
    if (name == "preferredCurrentPageIndicatorImage") {
      if (ObjectOrNil(value, image, "UIImage", name, error)) {
        pages.preferredCurrentPageIndicatorImage = value;
      }
      return true;
    }
  }
  return false;
}

// ---- Methods returning a scalar or nothing ----
// Every branch has braces: check-api.sh splits out branch bodies by the first pair of braces after
// the selector

static bool SwitchCallMethod(UISwitch* sw, NSString* sel, const NacreArgs& args,
                             std::string* out, std::string* error) {
  if ([sel isEqualToString:@"setOn:animated:"]) {
    BOOL on = NACRE_BOOL(args.value(0), @"setOn");
    BOOL animated = NACRE_BOOL(args.value(1), @"animated");
    [sw setOn:on animated:animated];
    *out = "null";
    return true;
  }
  return false;
}

static bool SliderCallMethod(UISlider* slider, NSString* sel, const NacreArgs& args,
                             std::string* out, std::string* error) {
  if ([sel isEqualToString:@"setValue:animated:"]) {
    float value = ToFloat(NACRE_NUM(args.value(0), @"setValue"));
    BOOL animated = NACRE_BOOL(args.value(1), @"animated");
    [slider setValue:value animated:animated];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"setThumbImage:forState:"]) {
    UIControlState state;
    UIImage* image = nil;
    if (StateValue(@"forState", args.value(1), &state, error) &&
        imageArg(args, 0, sel, &image, error)) {
      [slider setThumbImage:image forState:state];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"setMinimumTrackImage:forState:"]) {
    UIControlState state;
    UIImage* image = nil;
    if (StateValue(@"forState", args.value(1), &state, error) &&
        imageArg(args, 0, sel, &image, error)) {
      [slider setMinimumTrackImage:image forState:state];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"setMaximumTrackImage:forState:"]) {
    UIControlState state;
    UIImage* image = nil;
    if (StateValue(@"forState", args.value(1), &state, error) &&
        imageArg(args, 0, sel, &image, error)) {
      [slider setMaximumTrackImage:image forState:state];
    }
    *out = "null";
    return true;
  }
  // In ObjC these four are meant for subclasses to override (that would need overrides forwarded
  // to JS), but calling them directly is useful too: ask "where is the slider drawn now" to
  // line a bubble up with it
  if ([sel isEqualToString:@"trackRectForBounds:"]) {
    *out = EncodeJSON(RectToJSON([slider trackRectForBounds:JSONToRect(args.value(0))]));
    return true;
  }
  if ([sel isEqualToString:@"minimumValueImageRectForBounds:"]) {
    *out = EncodeJSON(
        RectToJSON([slider minimumValueImageRectForBounds:JSONToRect(args.value(0))]));
    return true;
  }
  if ([sel isEqualToString:@"maximumValueImageRectForBounds:"]) {
    *out = EncodeJSON(
        RectToJSON([slider maximumValueImageRectForBounds:JSONToRect(args.value(0))]));
    return true;
  }
  if ([sel isEqualToString:@"thumbRectForBounds:trackRect:value:"]) {
    float value = ToFloat(NACRE_NUM(args.value(2), @"value"));
    CGRect rect = [slider thumbRectForBounds:JSONToRect(args.value(0))
                                   trackRect:JSONToRect(args.value(1))
                                       value:value];
    *out = EncodeJSON(RectToJSON(rect));
    return true;
  }
  return false;
}

static bool SegmentedCallMethod(UISegmentedControl* seg, NSString* sel, const NacreArgs& args,
                                std::string* out, std::string* error) {
  NSInteger count = (NSInteger)seg.numberOfSegments;
  NSInteger index = 0;
  NSString* first = [sel componentsSeparatedByString:@":"].firstObject;

  // Insertion position: the header says a position beyond the segment count inserts at the end
  // (value pinned), so only negative numbers are stopped
  if ([sel isEqualToString:@"insertSegmentWithTitle:atIndex:animated:"]) {
    id title = args.value(0);
    BOOL animated = NACRE_BOOL(args.value(2), @"animated");
    if (CountValue(@"atIndex", args.value(1), &index, error)) {
      [seg insertSegmentWithTitle:[title isKindOfClass:NSString.class] ? title : nil
                          atIndex:(NSUInteger)index
                         animated:animated];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"insertSegmentWithImage:atIndex:animated:"]) {
    UIImage* image = nil;
    BOOL animated = NACRE_BOOL(args.value(2), @"animated");
    if (CountValue(@"atIndex", args.value(1), &index, error) &&
        imageArg(args, 0, sel, &image, error)) {
      [seg insertSegmentWithImage:image atIndex:(NSUInteger)index animated:animated];
    }
    *out = "null";
    return true;
  }
  // Measured: for an out-of-range index UIKit does nothing and reports nothing
  if ([sel isEqualToString:@"removeSegmentAtIndex:animated:"]) {
    BOOL animated = NACRE_BOOL(args.value(1), @"animated");
    if (IndexValue(first, @"segment", args.value(0), count, &index, error)) {
      [seg removeSegmentAtIndex:(NSUInteger)index animated:animated];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"removeAllSegments"]) {
    [seg removeAllSegments];
    *out = "null";
    return true;
  }

  // For the ten per-segment read/write methods below, measured, UIKit throws NSRangeException on an
  // out-of-range index (the header says "ignored"), so check first
  if ([sel isEqualToString:@"setTitle:forSegmentAtIndex:"]) {
    id title = args.value(0);
    if (IndexValue(first, @"segment", args.value(1), count, &index, error)) {
      [seg setTitle:[title isKindOfClass:NSString.class] ? title : nil
          forSegmentAtIndex:(NSUInteger)index];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"titleForSegmentAtIndex:"]) {
    *out = "null";
    if (IndexValue(first, @"segment", args.value(0), count, &index, error)) {
      *out = EncodeJSON([seg titleForSegmentAtIndex:(NSUInteger)index]);
    }
    return true;
  }
  if ([sel isEqualToString:@"setImage:forSegmentAtIndex:"]) {
    UIImage* image = nil;
    if (IndexValue(first, @"segment", args.value(1), count, &index, error) &&
        imageArg(args, 0, sel, &image, error)) {
      [seg setImage:image forSegmentAtIndex:(NSUInteger)index];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"setWidth:forSegmentAtIndex:"]) {
    double width = NACRE_NUM(args.value(0), @"setWidth");
    if (IndexValue(first, @"segment", args.value(1), count, &index, error)) {
      [seg setWidth:width forSegmentAtIndex:(NSUInteger)index];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"widthForSegmentAtIndex:"]) {
    *out = "null";
    if (IndexValue(first, @"segment", args.value(0), count, &index, error)) {
      *out = EncodeJSON(@([seg widthForSegmentAtIndex:(NSUInteger)index]));
    }
    return true;
  }
  if ([sel isEqualToString:@"setContentOffset:forSegmentAtIndex:"]) {
    if (IndexValue(first, @"segment", args.value(1), count, &index, error)) {
      [seg setContentOffset:JSONToSize(args.value(0)) forSegmentAtIndex:(NSUInteger)index];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"contentOffsetForSegmentAtIndex:"]) {
    *out = "null";
    if (IndexValue(first, @"segment", args.value(0), count, &index, error)) {
      *out = EncodeJSON(SizeToJSON([seg contentOffsetForSegmentAtIndex:(NSUInteger)index]));
    }
    return true;
  }
  if ([sel isEqualToString:@"setEnabled:forSegmentAtIndex:"]) {
    BOOL enabled = NACRE_BOOL(args.value(0), @"setEnabled");
    if (IndexValue(first, @"segment", args.value(1), count, &index, error)) {
      [seg setEnabled:enabled forSegmentAtIndex:(NSUInteger)index];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"isEnabledForSegmentAtIndex:"]) {
    *out = "null";
    if (IndexValue(first, @"segment", args.value(0), count, &index, error)) {
      *out = EncodeJSON(@([seg isEnabledForSegmentAtIndex:(NSUInteger)index]));
    }
    return true;
  }
  return false;
}

static bool PageControlCallMethod(UIPageControl* pages, NSString* sel, const NacreArgs& args,
                                  std::string* out, std::string* error) {
  NSInteger count = pages.numberOfPages;
  NSInteger page = 0;
  NSString* first = [sel componentsSeparatedByString:@":"].firstObject;

  // Measured: UIKit throws NSInternalInconsistencyException for an out-of-range page number. The
  // header gives the range as 0..numberOfPages, but the last valid one is actually numberOfPages -
  // 1
  if ([sel isEqualToString:@"setIndicatorImage:forPage:"]) {
    UIImage* image = nil;
    if (IndexValue(first, @"page", args.value(1), count, &page, error) &&
        imageArg(args, 0, sel, &image, error)) {
      [pages setIndicatorImage:image forPage:page];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"setCurrentPageIndicatorImage:forPage:"]) {
    UIImage* image = nil;
    if (IndexValue(first, @"page", args.value(1), count, &page, error) &&
        imageArg(args, 0, sel, &image, error)) {
      [pages setCurrentPageIndicatorImage:image forPage:page];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"sizeForNumberOfPages:"]) {
    // Measured: UIKit throws NSInvalidArgumentException for negative numbers
    NSInteger wanted = 0;
    *out = "null";
    if (CountValue(first, args.value(0), &wanted, error)) {
      *out = EncodeJSON(SizeToJSON([pages sizeForNumberOfPages:wanted]));
    }
    return true;
  }
  return false;
}

static bool DatePickerCallMethod(UIDatePicker* picker, NSString* sel, const NacreArgs& args,
                                 std::string* out, std::string* error) {
  if ([sel isEqualToString:@"setDate:animated:"]) {
    NSDate* date = nil;
    BOOL animated = NACRE_BOOL(args.value(1), @"animated");
    if (DateValue(@"setDate", args.value(0), &date, error)) {
      [picker setDate:date animated:animated];
    }
    *out = "null";
    return true;
  }
  return false;
}

static bool ValueControlsCallMethod(id object, NSString* sel, const NacreArgs& args,
                                    std::string* out, std::string* error) {
  if ([object isKindOfClass:UISwitch.class]) {
    return SwitchCallMethod((UISwitch*)object, sel, args, out, error);
  }
  if ([object isKindOfClass:UISlider.class]) {
    return SliderCallMethod((UISlider*)object, sel, args, out, error);
  }
  if ([object isKindOfClass:UISegmentedControl.class]) {
    return SegmentedCallMethod((UISegmentedControl*)object, sel, args, out, error);
  }
  if ([object isKindOfClass:UIPageControl.class]) {
    return PageControlCallMethod((UIPageControl*)object, sel, args, out, error);
  }
  if ([object isKindOfClass:UIDatePicker.class]) {
    return DatePickerCallMethod((UIDatePicker*)object, sel, args, out, error);
  }
  return false;
}

// ---- Methods returning native objects (all images) ----

static bool ValueControlsCallObjectMethod(id object, NSString* sel, const NacreArgs& args,
                                          nacre::NativeObjectRef* out, std::string* error) {
  NSString* first = [sel componentsSeparatedByString:@":"].firstObject;
  if ([object isKindOfClass:UISlider.class]) {
    UISlider* slider = (UISlider*)object;
    BOOL wants = [sel isEqualToString:@"thumbImageForState:"] ||
                 [sel isEqualToString:@"minimumTrackImageForState:"] ||
                 [sel isEqualToString:@"maximumTrackImageForState:"];
    if (wants) {
      UIControlState state;
      if (!StateValue(@"state", args.value(0), &state, error)) return true;
      UIImage* image = nil;
      if ([sel isEqualToString:@"thumbImageForState:"]) {
        image = [slider thumbImageForState:state];
      } else if ([sel isEqualToString:@"minimumTrackImageForState:"]) {
        image = [slider minimumTrackImageForState:state];
      } else {
        image = [slider maximumTrackImageForState:state];
      }
      *out = {NacreKeep(image), "UIImage"};
      return true;
    }
  }
  if ([object isKindOfClass:UISegmentedControl.class]) {
    UISegmentedControl* seg = (UISegmentedControl*)object;
    if ([sel isEqualToString:@"imageForSegmentAtIndex:"]) {
      NSInteger index = 0;
      if (IndexValue(first, @"segment", args.value(0), (NSInteger)seg.numberOfSegments, &index,
                     error)) {
        *out = {NacreKeep([seg imageForSegmentAtIndex:(NSUInteger)index]), "UIImage"};
      }
      return true;
    }
  }
  if ([object isKindOfClass:UIPageControl.class]) {
    UIPageControl* pages = (UIPageControl*)object;
    BOOL wants = [sel isEqualToString:@"indicatorImageForPage:"] ||
                 [sel isEqualToString:@"currentPageIndicatorImageForPage:"];
    if (wants) {
      NSInteger page = 0;
      if (!IndexValue(first, @"page", args.value(0), pages.numberOfPages, &page, error)) {
        return true;
      }
      UIImage* image = [sel isEqualToString:@"indicatorImageForPage:"]
                           ? [pages indicatorImageForPage:page]
                           : [pages currentPageIndicatorImageForPage:page];
      *out = {NacreKeep(image), "UIImage"};
      return true;
    }
  }
  return false;
}

// ---- Construction ----

static bool ValueControlsConstruct(const std::string& className, const NacreArgs& args,
                                   nacre::NativeObjectRef* out, std::string* error) {
  id made = nil;
  if (className == "UISwitch") {
    made = [[UISwitch alloc] init];
  } else if (className == "UISlider") {
    made = [[UISlider alloc] init];
  } else if (className == "UIStepper") {
    made = [[UIStepper alloc] init];
  } else if (className == "UIPageControl") {
    made = [[UIPageControl alloc] init];
  } else if (className == "UIDatePicker") {
    made = [[UIDatePicker alloc] init];
  } else if (className == "UISegmentedControl") {
    // Each item of initWithItems: is a string or an image. Measured: if something else is mixed in
    // (an NSNumber, for example), UIKit sends it length and throws unrecognized selector
    NSMutableArray* items = [NSMutableArray array];
    for (NSUInteger i = 0; i < args.values.count; i++) {
      id image = args.object(i);
      id text = args.value(i);
      if ([image isKindOfClass:UIImage.class]) {
        [items addObject:image];
      } else if (image == nil && [text isKindOfClass:NSString.class]) {
        [items addObject:text];
      } else {
        *error = [NSString stringWithFormat:
                     @"new UISegmentedControl: items[%lu] must be a string or a UIImage",
                     (unsigned long)i].UTF8String;
        return true;
      }
    }
    made = [[UISegmentedControl alloc] initWithItems:items];
  }
  if (made == nil) return false;
  *out = {NacreKeep(made), className};
  return true;
}

}  // namespace nacre_bridge

// ---- Registration ----
@interface NacreValueControlsDomain : NSObject
@end
@implementation NacreValueControlsDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "value-controls";
  d.classes = {UISwitch.class, UISlider.class, UIStepper.class,
               UISegmentedControl.class, UIPageControl.class, UIDatePicker.class};
  d.read = nacre_bridge::ReadValueControlsProperty;
  d.write = nacre_bridge::WriteValueControlsProperty;
  d.readObject = nacre_bridge::ReadValueControlsObjectProperty;
  d.writeObject = nacre_bridge::WriteValueControlsObjectProperty;
  d.call = nacre_bridge::ValueControlsCallMethod;
  d.callObject = nacre_bridge::ValueControlsCallObjectMethod;
  d.construct = nacre_bridge::ValueControlsConstruct;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
