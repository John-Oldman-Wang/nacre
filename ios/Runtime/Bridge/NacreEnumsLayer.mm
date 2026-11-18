// CALayer: corner masks and curves, gradient types, CAShapeLayer's three enums
//
// String <-> number mappings.
//
// The name <-> number mapping can only live in the native layer: the numbers change with the ABI
// (NSTextAlignment's Center is 1 on iOS and 2 on macOS), so mapping by index in JS breaks on
// another platform.
// The macros are in NacreBridge.h, so each capability domain can be its own file.
#import "NacreBridge.h"

namespace nacre_bridge {

// Which corners to round. Names are the ObjC constants with the kCALayer prefix and Corner suffix
// removed.
// UIKit's y axis points down, so MinY is the top edge: minXMinY is the top-left corner.
NACRE_MASK_MAP(CornerMask, CACornerMask,
               @"minXMinY": @(kCALayerMinXMinYCorner),
               @"maxXMinY": @(kCALayerMaxXMinYCorner),
               @"minXMaxY": @(kCALayerMinXMaxYCorner),
               @"maxXMaxY": @(kCALayerMaxXMaxYCorner))

// The corner curve. continuous is the "squircle" corner Apple itself uses, with a smoother
// transition than a circular arc; icons and cards use it.
NACRE_STRING_ENUM_MAP(CornerCurve,
                      @[ @"circular", kCACornerCurveCircular ],
                      @[ @"continuous", kCACornerCurveContinuous ])

// Gradient types. Also NSString constants (kCAGradientLayerAxial...), so they go through
// NACRE_STRING_ENUM_MAP: NACRE_ENUM_MAP's values must be numbers.
//
// axial is a gradient along a straight line (the most common kind), radial goes outward from the
// center, conic sweeps once around the center. startPoint / endPoint mean different things in the
// three; see docs/api/ca-layer.md.
NACRE_STRING_ENUM_MAP(GradientType,
                      @[ @"axial", kCAGradientLayerAxial ],
                      @[ @"radial", kCAGradientLayerRadial ],
                      @[ @"conic", kCAGradientLayerConic ])

// ---- CAShapeLayer ----
// All three are NSString constants and go through NACRE_STRING_ENUM_MAP.
// Names follow the established rule (type prefix removed, first letter lowercased) and **do not
// copy the constants' values**: kCAFillRuleNonZero's value is actually @"non-zero", which is a
// bridge implementation detail.

// Fill rule. nonZero is the default: a ray crossing the path adds or subtracts by winding
// direction, and the area is filled if the total is nonzero. evenOdd counts crossings and fills on
// odd counts; the two differ only when the path intersects itself or is nested
NACRE_STRING_ENUM_MAP(FillRule,
                      @[ @"nonZero", kCAFillRuleNonZero ],
                      @[ @"evenOdd", kCAFillRuleEvenOdd ])

// Line caps. butt cuts off flush (default), round adds a semicircle, square adds half a square; the
// last two make the line half a line width longer than the path
NACRE_STRING_ENUM_MAP(LineCap,
                      @[ @"butt", kCALineCapButt ],
                      @[ @"round", kCALineCapRound ],
                      @[ @"square", kCALineCapSquare ])

// Line joins. miter is a sharp corner (default; when too sharp it is cut to bevel according to
// miterLimit), round is rounded, bevel cuts it off flat
NACRE_STRING_ENUM_MAP(LineJoin,
                      @[ @"miter", kCALineJoinMiter ],
                      @[ @"round", kCALineJoinRound ],
                      @[ @"bevel", kCALineJoinBevel ])

}  // namespace nacre_bridge
