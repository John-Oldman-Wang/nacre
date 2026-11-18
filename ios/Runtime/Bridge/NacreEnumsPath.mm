// Enums of the path domain. Only one for now: which corners of a rounded rectangle to round.
//
// The string <-> number mapping can only live in the native layer, for the same reason as the other
// enum files.
#import "NacreBridge.h"

namespace nacre_bridge {

// Which corners to round. Names are the ObjC constants with the UIRectCorner prefix removed and the
// first letter lowercased.
//
// top / bottom here are the **visual** top and bottom, the same thing CACornerMask's minY / maxY
// refer to: UIKit's y axis points down, so minY is top. The two sets of names differ because Apple
// itself named them two ways; we follow each header rather than unifying them.
//
// allCorners is not accepted: its value is ~0, not "the four bits ORed together", so it would not
// round-trip. To round all four corners, list all four names.
NACRE_MASK_MAP(RectCorner, UIRectCorner,
               @"topLeft": @(UIRectCornerTopLeft),
               @"topRight": @(UIRectCornerTopRight),
               @"bottomLeft": @(UIRectCornerBottomLeft),
               @"bottomRight": @(UIRectCornerBottomRight))

}  // namespace nacre_bridge
