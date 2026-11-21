// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// iOS enums. Always strings, named after the ObjC constant without its type prefix, with the
// first letter lowercased.
// An invalid value is handled by position: in a property it logs a warning and the value stays
// unchanged; in a method argument, options or a constructor argument it throws TypeError. Both
// messages list the valid values. Type checking reports both.

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
//
// For how invalid values are handled, see the top of the file. The mapping from names to values
// lives in the native layer because the values are not stable: NSTextAlignment's values change
// with the ABI (Center is 1 on iOS and 2 on macOS), so mapping by index in JS would be wrong on
// another platform.

type NSTextAlignment = 'left' | 'center' | 'right' | 'justified' | 'natural';

type NSLineBreakMode =
  | 'byWordWrapping'
  | 'byCharWrapping'
  | 'byClipping'
  | 'byTruncatingHead'
  | 'byTruncatingTail'
  | 'byTruncatingMiddle';

type UIViewContentMode =
  | 'scaleToFill'
  | 'scaleAspectFit'
  | 'scaleAspectFill'
  | 'redraw'
  | 'center'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'topLeft'
  | 'topRight'
  | 'bottomLeft'
  | 'bottomRight';

type UIBaselineAdjustment = 'alignBaselines' | 'alignCenters' | 'none';

/**
 * The image's orientation flag. Cameras often store images sideways and rely on this to turn them
 * upright, so size already reflects the orientation.
 */
type UIImageOrientation =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'upMirrored'
  | 'downMirrored'
  | 'leftMirrored'
  | 'rightMirrored';

/**
 * alwaysTemplate: ignores the image's own colors and tints the whole image with tintColor. SF
 * Symbols do this by default.
 */
type UIImageRenderingMode = 'automatic' | 'alwaysOriginal' | 'alwaysTemplate';

/** How the middle of a nine-slice image is filled. */
type UIImageResizingMode = 'tile' | 'stretch';

/** The curve of rounded corners. continuous is the superellipse corner Apple itself uses. */
type CALayerCornerCurve = 'circular' | 'continuous';

/**
 * Which corners. A bitmask, so an array of strings.
 * UIKit's y axis points down, so minY is the top edge: minXMinY is the top-left corner.
 */
type CACornerMask = 'minXMinY' | 'maxXMinY' | 'minXMaxY' | 'maxXMaxY';

/**
 * The direction of a gradient. `axial` is a gradient along a straight line, `radial` goes
 * outward from the center, `conic` sweeps around the center. `startPoint` / `endPoint` mean
 * different things in each of the three.
 */
type CAGradientLayerType = 'axial' | 'radial' | 'conic';

/**
 * Fill rule. `nonZero` (the default) adds and subtracts by winding direction and fills where the
 * result is nonzero; `evenOdd` counts crossings and fills only where the count is odd. They differ
 * only when a path intersects itself or is nested.
 */
type CAShapeLayerFillRule = 'nonZero' | 'evenOdd';

/**
 * Line caps. `butt` (the default) cuts off flush, `round` adds a semicircle, `square` adds half
 * a square: the latter two make the line extend half a line width beyond the path.
 */
type CAShapeLayerLineCap = 'butt' | 'round' | 'square';

/**
 * Line joins. `miter` (the default) is a sharp corner, beveled per `miterLimit` when too sharp;
 * `round` is rounded; `bevel` is cut flat.
 */
type CAShapeLayerLineJoin = 'miter' | 'round' | 'bevel';

/**
 * Which corners of a rounded rectangle to round. A bitmask, so an array of strings.
 *
 * **There is no `allCorners`**: its value in ObjC is `~0`, which is not the same number as the
 * four bits ORed together, so it would not round-trip. To round all four corners, list all four
 * names.
 */
type UIRectCorner = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';

/**
 * What an animated property shows outside the animation's active interval.
 *
 * `removed` (the default) removes the animation as soon as it ends and the property snaps back
 * to the model value; `forwards` stays at the end value; `backwards` holds the start value before
 * it begins; `both` holds at both ends.
 */
type CAMediaTimingFillMode = 'removed' | 'forwards' | 'backwards' | 'both';

/**
 * The five built-in timing functions.
 *
 * `default` and `easeInEaseOut` **are not the same**: `default`'s control points are
 * (0.25, 0.1) (0.25, 1), `easeInEaseOut`'s are (0.42, 0) (0.58, 1).
 */
type CAMediaTimingFunctionName =
  | 'linear' | 'easeIn' | 'easeOut' | 'easeInEaseOut' | 'default';

/** The animation's own two events, from `CAAnimationDelegate`. */
type CAAnimationEventType = 'start' | 'stop';

/**
 * How to interpolate between keyframes.
 *
 * `paced` and `cubicPaced` **ignore `keyTimes` and `timingFunctions`** and distribute evenly
 * by distance themselves: use them to move along a path at constant speed. `discrete` does not
 * interpolate and jumps at each key time.
 */
type CAAnimationCalculationMode =
  | 'linear' | 'discrete' | 'paced' | 'cubic' | 'cubicPaced';

/**
 * Whether to rotate along the tangent when moving along a path. `autoReverse` is the tangent
 * direction rotated a further 180°.
 *
 * **Only meaningful when `path` is set**: in the header's own words, setting it to non-`null`
 * without a `path` has undefined effects.
 */
type CAAnimationRotationMode = 'auto' | 'autoReverse';

/**
 * Run loop modes, for `CADisplayLink.addToRunLoop`.
 *
 * **`'default'` pauses during scrolling**, `'common'` does not: this is the most common
 * display link pitfall. `'tracking'` runs only during scrolling.
 */
type NSRunLoopMode = 'default' | 'common' | 'tracking';

/**
 * The properties that can be animated. Any other name throws immediately.
 *
 * **No `frame`**: in Core Animation it is derived from `position` / `bounds`, and Apple says
 * explicitly not to animate it; animate `position` or `bounds`.
 * **No `isHidden`**: animating a boolean is meaningless.
 * The two arrays `locations` / `colors` are not done yet.
 */
type CAAnimationKeyPath =
  | 'backgroundColor' | 'borderColor' | 'borderWidth' | 'bounds' | 'contents'
  | 'cornerRadius' | 'endPoint' | 'fillColor' | 'lineDashPhase' | 'lineWidth' | 'miterLimit'
  | 'opacity' | 'path' | 'position' | 'shadowColor' | 'shadowOffset'
  | 'shadowOpacity' | 'shadowRadius' | 'startPoint' | 'strokeColor'
  | 'strokeEnd' | 'strokeStart' | 'zPosition'
  | 'transform' | 'sublayerTransform'
  | 'transform.rotation' | 'transform.rotation.x' | 'transform.rotation.y' | 'transform.rotation.z'
  | 'transform.scale' | 'transform.scale.x' | 'transform.scale.y' | 'transform.scale.z'
  | 'transform.translation' | 'transform.translation.x' | 'transform.translation.y'
  | 'transform.translation.z';

type NSLayoutRelation = 'lessThanOrEqual' | 'equal' | 'greaterThanOrEqual';

type UILayoutConstraintAxis = 'horizontal' | 'vertical';

type NSLayoutAttribute =
  | 'left' | 'right' | 'top' | 'bottom'
  | 'leading' | 'trailing'
  | 'width' | 'height'
  | 'centerX' | 'centerY'
  | 'lastBaseline' | 'firstBaseline'
  | 'leftMargin' | 'rightMargin' | 'topMargin' | 'bottomMargin'
  | 'leadingMargin' | 'trailingMargin'
  | 'centerXWithinMargins' | 'centerYWithinMargins'
  | 'notAnAttribute';

/**
 * Seven named values. The values in between (749 and the like) have no names, so numbers are also
 * accepted when writing.
 */
/**
 * How a modal page is presented. Defaults to `'automatic'`, which becomes `'pageSheet'` on iPhone.
 */
type UIModalPresentationStyle =
  | 'automatic' | 'fullScreen' | 'pageSheet' | 'formSheet'
  | 'currentContext' | 'overFullScreen' | 'overCurrentContext'
  | 'popover' | 'custom' | 'none';

/** The animation for a modal page coming and going. */
type UIModalTransitionStyle =
  | 'coverVertical' | 'flipHorizontal' | 'crossDissolve' | 'partialCurl';

/** The three notifications when a modal page is dismissed. */
type UIPresentationEventType = 'beforedismiss' | 'dismiss' | 'dismissattempt';

/** System-preset navigation bar buttons. */
type UIBarButtonSystemItem =
  | 'done' | 'cancel' | 'edit' | 'save' | 'add'
  | 'flexibleSpace' | 'fixedSpace' | 'compose' | 'reply' | 'action'
  | 'organize' | 'bookmarks' | 'search' | 'refresh' | 'stop'
  | 'camera' | 'trash' | 'play' | 'pause' | 'rewind' | 'fastForward'
  | 'undo' | 'redo' | 'pageCurl' | 'close' | 'writingTools';

/**
 * The style of a navigation bar button.
 *
 * `'done'` and `'prominent'` are **the same value** (in the iOS 26 header,
 * `UIBarButtonItemStyleDone = UIBarButtonItemStyleProminent`). Both names can be written, but
 * **it always reads back as `'prominent'`**. Same situation as `top`/`leading` in
 * `UIStackViewAlignment`.
 */
type UIBarButtonItemStyle = 'plain' | 'prominent' | 'done';

/** The events that can be listened for on a navigation bar button. Reuses UIButton's name. */
type UIBarButtonItemEventType = 'click';

/** The events that can be listened for on a navigation controller. */
type UINavigationControllerEventType = 'beforeshow' | 'show';

/**
 * Dark or light. `'unspecified'` only appears where nothing is specified, such as an
 * `overrideUserInterfaceStyle` that was never forced.
 */
type UIUserInterfaceStyle = 'unspecified' | 'light' | 'dark';

/**
 * Whether there is ample room in this direction. On an iPhone in portrait, horizontal is
 * `'compact'` and vertical is `'regular'`.
 */
type UIUserInterfaceSizeClass = 'unspecified' | 'compact' | 'regular';

/** Whether the user turned on "Increase Contrast" in system Settings. */
type UIAccessibilityContrast = 'unspecified' | 'normal' | 'high';

/** Whether text is written left to right or right to left. */
type UITraitEnvironmentLayoutDirection = 'unspecified' | 'leftToRight' | 'rightToLeft';

/** The text size the user chose in system Settings, from small to large. Defaults to `'large'`. */
type UIContentSizeCategory =
  | 'unspecified'
  | 'extraSmall' | 'small' | 'medium' | 'large'
  | 'extraLarge' | 'extraExtraLarge' | 'extraExtraExtraLarge'
  | 'accessibilityMedium' | 'accessibilityLarge' | 'accessibilityExtraLarge'
  | 'accessibilityExtraExtraLarge' | 'accessibilityExtraExtraExtraLarge';

/** The one event that can be listened for on views, pages and scenes. */
type UITraitChangeEventType = 'traitchange';

/** The events that can be listened for on a tab controller. */
type UITabBarControllerEventType = 'tabselect';

/**
 * Whether the tab bar shrinks to a small bar when content scrolls.
 *
 * - `'automatic'`: the system decides
 * - `'never'`: always shown in full
 * - `'onScrollDown'`: shrinks when scrolling down, restores when scrolling up
 * - `'onScrollUp'`: shrinks when scrolling up, restores when scrolling down
 */
type UITabBarMinimizeBehavior = 'automatic' | 'never' | 'onScrollDown' | 'onScrollUp';

/** The look of the scroll indicators. `'default'` switches automatically between light and dark. */
type UIScrollViewIndicatorStyle = 'default' | 'black' | 'white';

/** Whether `contentInset` takes the safe area into account. */
type UIScrollViewContentInsetAdjustmentBehavior =
  | 'automatic'
  | 'scrollableAxes'
  | 'never'
  | 'always';

/**
 * How quickly scrolling decelerates: a number, or one of two named values. `'normal'` is 0.998,
 * `'fast'` is 0.99.
 */
type UIScrollViewDecelerationRate = number | 'normal' | 'fast';

/** Scroll events. All lowercase, consistent with scene / window events. */
type UIScrollViewEventType =
  | 'scroll'
  | 'dragbegin'
  | 'beforedragend'
  | 'dragend'
  | 'deceleratebegin'
  | 'decelerateend'
  | 'scrollanimationend'
  | 'scrolltotop'
  | 'adjustedcontentinsetchange';

/** How UIStackView distributes along its axis. */
type UIStackViewDistribution =
  | 'fill'
  | 'fillEqually'
  | 'fillProportionally'
  | 'equalSpacing'
  | 'equalCentering';

/**
 * How UIStackView aligns perpendicular to its axis.
 *
 * `'top'` and `'leading'` are **the same value**, and so are `'bottom'` and `'trailing'`: UIKit
 * itself defines them that way (`UIStackViewAlignmentTop = ...Leading`). Both names can be
 * written, but **they always read back as `'leading'` / `'trailing'`**.
 */
type UIStackViewAlignment =
  | 'fill'
  | 'leading'
  | 'top'
  | 'firstBaseline'
  | 'center'
  | 'trailing'
  | 'bottom'
  | 'lastBaseline';

/** Spacing: a number, or `'system'` for the system's standard spacing. */
type UIStackViewSpacing = number | 'system';

/**
 * Custom spacing has one more value than spacing, `'default'`, which withdraws it and goes back to
 * spacing.
 */
type UIStackViewCustomSpacing = UIStackViewSpacing | 'default';

type UILayoutPriorityName =
  | 'required'                   // 1000
  | 'defaultHigh'                // 750
  | 'dragThatCanResizeScene'     // 510
  | 'sceneSizeStayPut'           // 500
  | 'dragThatCannotResizeScene'  // 490
  | 'defaultLow'                 // 250
  | 'fittingSizeLevel';          // 50

/** Writes accept a name or a number; reads always return a number. */
type UILayoutPriorityLike = UILayoutPriorityName | number;

/**
 * In ObjC these are CGFloat constants, not an enum; on the JS side they are strings all the same.
 */
type UIFontWeight =
  | 'ultraLight'
  | 'thin'
  | 'light'
  | 'regular'
  | 'medium'
  | 'semibold'
  | 'bold'
  | 'heavy'
  | 'black';

/** NSString constants in ObjC. Ordered by font size, largest first. */
type UIFontTextStyle =
  | 'largeTitle'
  | 'title1'
  | 'title2'
  | 'title3'
  | 'headline'
  | 'subheadline'
  | 'body'
  | 'callout'
  | 'footnote'
  | 'caption1'
  | 'caption2';

type UISceneActivationState =
  | 'unattached'
  | 'foregroundActive'
  | 'foregroundInactive'
  | 'background'
  | 'unknown';
