// Header for the bindgen cases: self-contained, imports no system framework, parsed by clang in an
// instant. Written like the SDK headers: NS_ENUM / NS_OPTIONS expand to what these two macros look
// like.
#define NS_ENUM(_type, _name) enum __attribute__((enum_extensibility(open))) _name : _type _name; enum _name : _type
#define NS_OPTIONS(_type, _name) enum __attribute__((flag_enum, enum_extensibility(open))) _name : _type _name; enum _name : _type
#define NS_TYPED_ENUM __attribute__((swift_newtype(enum)))
#define API_DEPRECATED(...) __attribute__((deprecated(__VA_ARGS__)))
#define API_AVAILABLE(...)
#define NS_UNAVAILABLE __attribute__((unavailable))
#define NS_DESIGNATED_INITIALIZER __attribute__((objc_designated_initializer))

typedef signed char BOOL;
typedef long NSInteger;
typedef unsigned long NSUInteger;
typedef double CGFloat;

struct CGPoint { CGFloat x; CGFloat y; };
typedef struct CGPoint CGPoint;
// A struct with no corresponding class on the JS side
struct SampleRange { NSInteger location; NSInteger length; };
typedef struct SampleRange SampleRange;

__attribute__((objc_root_class))
@interface NSObject
- (instancetype _Nonnull)init;
@end

@interface NSString : NSObject
@end

typedef NSString *SampleStyleName NS_TYPED_ENUM;
extern SampleStyleName _Nonnull const SampleStyleNamePlain;
extern SampleStyleName _Nonnull const SampleStyleNameFancy;

typedef NS_ENUM(NSInteger, SampleMode) {
    SampleModeAutomatic = 0,
    SampleModeURLOnly,
    SampleModeDefault = SampleModeAutomatic,
};

typedef NS_OPTIONS(NSUInteger, SampleEdge) {
    SampleEdgeNone = 0,
    SampleEdgeTop = 1 << 0,
    SampleEdgeLeft = 1 << 1,
    SampleEdgeAll = SampleEdgeTop | SampleEdgeLeft,
};

// A bitmask the hand-written side already converts itself (like UIControlState: normal is 0, but it
// is a name)
typedef NS_OPTIONS(NSUInteger, SampleState) {
    SampleStateNormal = 0,
    SampleStateHighlighted = 1 << 0,
    SampleStateDisabled = 1 << 1,
};

// Value prefix is not the type name (the SDK has these, e.g. the values of NSLineBreakMode are
// NSLineBreakBy…)
typedef NS_ENUM(NSInteger, SampleBreakMode) {
    SampleBreakByWord = 0,
    SampleBreakByChar,
};

// A single value marked deprecated: the annotation itself contains commas
typedef NS_ENUM(NSInteger, SampleKind) {
    SampleKindNew = 0,
    SampleKindOld API_DEPRECATED("use SampleKindNew, please") = 1,
    SampleKindLast,
    // A value unavailable on this platform (UITextViewBorderStyleRoundedRect is one on iOS):
    // referencing it does not compile
    SampleKindGone NS_UNAVAILABLE,
};

@protocol SampleDelegate;
@class SampleItem;

@interface SampleView : NSObject
- (instancetype _Nonnull)initWithFrame:(CGPoint)origin NS_DESIGNATED_INITIALIZER;
+ (instancetype _Nonnull)viewWithName:(NSString * _Nonnull)name;

@property (nonatomic, getter=isOn) BOOL on;
@property (nonatomic, readonly) SampleMode mode;
@property (nonatomic) SampleEdge edges;
@property (nonatomic, copy, nullable) NSString *title;
@property (nonatomic, weak, nullable) id<SampleDelegate> delegate;
@property (nonatomic, strong, nonnull) SampleItem *item;
@property (class, nonatomic, readonly, nonnull) SampleView *sharedView;
@property (nonatomic) CGPoint origin;
@property (nonatomic) CGFloat legacyValue API_DEPRECATED("use origin");

- (void)setOn:(BOOL)on animated:(BOOL)animated;
- (void)insertItem:(SampleItem * _Nonnull)item atIndex:(NSInteger)index;
- (void)insertItem:(SampleItem * _Nonnull)item aboveItem:(SampleItem * _Nonnull)sibling;
- (nullable SampleItem *)itemAtIndex:(NSInteger)index;
- (void)loadWithCompletionHandler:(void (^ _Nonnull)(BOOL finished))completionHandler;
- (void)oldMethod API_DEPRECATED("gone");
- (void)forbidden NS_UNAVAILABLE;
+ (NSInteger)instanceCount;
- (void)addMarker:(SampleItem * _Nonnull)marker;
- (void)removeMarker:(SampleItem * _Nonnull)marker;
- (NSInteger)markerCountWithScale:(CGFloat)scale;
@end

// Members a class implements but the header only declares on the protocol (like UITextInputTraits:
// keyboard settings)
@protocol SampleTraits
@optional
@property (nonatomic) BOOL secure;
@property (nonatomic) SampleMode traitMode;
@end

@interface SampleView (SampleGeometry)
@property (nonatomic, readonly) CGFloat width;
- (void)sizeToFit;
@end

@interface SampleItem : NSObject
@end

// Class used by the generator cases: one property of each of the five simple types, plus a few
// kinds not generated now
@class UIColor;
@interface SampleWell : SampleItem
@property (nonatomic, getter=isEnabled) BOOL enabled;
@property (nonatomic) CGFloat radius;
@property (nonatomic) float ratio;
@property (nonatomic) NSInteger count;
@property (nonatomic, copy, nullable) NSString *title;
@property (nonatomic, copy, nonnull) NSString *name;
@property (nonatomic) SampleMode mode;
@property (nonatomic, readonly) SampleKind kind;
@property (nonatomic, strong, nullable) UIColor *tint;
@property (nonatomic) SampleEdge edges;
@property (nonatomic) CGPoint origin;
@property (nonatomic, strong, nullable) SampleItem *item;
// Object properties: ownership as written in the header
@property (nonatomic, weak, nullable) SampleItem *owner;
@property (nonatomic, readonly, nonnull) SampleItem *currentItem;
@property (nonatomic, copy, nonnull) SampleItem *templateItem;
@property (nonatomic, strong, nullable) SampleView *panel;
@property (nonatomic) CGFloat futureValue API_AVAILABLE(ios(99.0));
@property (nonatomic) CGFloat oldValue API_DEPRECATED("gone");

// Methods: generated when parameters and return value are all simple types
- (void)reset;
- (void)setEnabled:(BOOL)enabled animated:(BOOL)animated;
- (void)setRadius:(CGFloat)radius forSegmentAtIndex:(NSUInteger)index;
- (CGFloat)radiusForSegmentAtIndex:(NSUInteger)index;
- (BOOL)isEnabledForSegmentAtIndex:(NSUInteger)index;
- (nullable NSString *)titleForSegmentAtIndex:(NSUInteger)index;
- (void)setTitle:(nullable NSString *)title forSegmentAtIndex:(NSUInteger)index;
- (SampleMode)modeForKind:(SampleKind)kind;
- (float)ratioForCount:(NSInteger)count;
// Bitmask: an array of names in JS
@property (nonatomic, readonly) SampleState state;
@property (nonatomic) SampleRange range;
@property (nonatomic, readonly) CGPoint anchor;
- (void)applyRadius:(CGFloat)radius toEdges:(SampleEdge)edges;
- (SampleEdge)edgesForCount:(NSInteger)count;
- (void)setLabel:(nullable NSString *)label forState:(SampleState)state;
// Object-taking methods: ownership classified by the verb in the method name
- (void)setIcon:(nullable SampleItem *)icon forState:(SampleState)state;
- (nullable SampleItem *)iconForState:(SampleState)state;
- (void)setBadge:(nullable SampleItem *)badge forSegmentAtIndex:(NSUInteger)index;
- (nullable SampleItem *)badgeForSegmentAtIndex:(NSUInteger)index;
- (void)addChild:(SampleItem * _Nonnull)child;
- (void)removeChild:(SampleItem * _Nonnull)child;
- (BOOL)containsChild:(SampleItem * _Nonnull)child;
- (void)removeOrphan:(SampleItem * _Nonnull)orphan;
- (nullable SampleItem *)childAtIndex:(NSUInteger)index;
- (void)insertPart:(SampleItem * _Nonnull)part atIndex:(NSUInteger)index;
// Struct: a class like CGPoint in JS; writes also accept a plain object with the same fields
- (void)moveTo:(CGPoint)point;
- (CGPoint)pointForCount:(NSInteger)count;
- (CGPoint)convertPoint:(CGPoint)point withScale:(CGFloat)scale;
// These are not generated now
- (void)attachItem:(SampleItem * _Nonnull)item;
- (void)insertExtra:(SampleItem * _Nonnull)extra atIndex:(NSUInteger)index;
- (nullable SampleView *)panelAtIndex:(NSUInteger)index;
- (void)fillWithColor:(UIColor * _Nonnull)color;
- (void)loadWithCompletionHandler:(void (^ _Nonnull)(BOOL finished))completionHandler;
- (void)insertTitle:(NSString * _Nonnull)title atIndex:(NSUInteger)index;
- (void)insertTitle:(NSString * _Nonnull)title aboveIndex:(NSUInteger)index;
- (void)radius:(CGFloat)value;
+ (NSInteger)wellCount;
- (void)oldReset API_DEPRECATED("gone");
- (void)futureReset API_AVAILABLE(ios(99.0));
// For subclasses to override: the system calls them, not other code. Native classes are not
// subclassed in JS, so these are useless
- (void)didMoveToParent;
- (void)willRemoveChild;
- (void)titleDidChange;
- (void)drawContentInRect:(CGPoint)origin;
@end

// A category on another framework's class: goes under "categories", not merged into the class
@interface NSString (SampleAdditions)
- (NSInteger)sampleLength;
@end

@protocol SampleDelegate
- (void)sampleViewDidChange:(SampleView * _Nonnull)view;
@optional
- (BOOL)sampleViewShouldClose:(SampleView * _Nonnull)view;
@end

extern CGPoint SamplePointMake(CGFloat x, CGFloat y);
