// Animated images: GIF, APNG, animated WebP.
//
// UIKit itself doesn't understand animated images: +imageWithData: gives only the first frame of a
// multi-frame file (measured: images is empty and duration is 0). This adds three things:
//
//   1. When the image is loaded, ImageIO reads the frames, per-frame durations and loop count,
//      which are **attached to that UIImage**. The image itself is still the one UIKit gives (the
//      first frame), so it works as usual anywhere a UIImage is accepted; it just doesn't move.
//   2. When such an image is given to a UIImageView, a keyframe animation on contents is attached
//      to its layer. Playback is done by the render server, not the main thread, so it doesn't
//      stop however busy JS is.
//   3. prepareForDisplay decodes all frames in the background.
//
// Why not +animatedImageWithImages:duration:: it has only one total duration (every frame equally
// long) and no loop count. Measured, the way UIImageView plays it is exactly a CAKeyframeAnimation
// on the layer (keyPath = contents, discrete, empty keyTimes); we attach the same thing, only with
// keyTimes and repeatCount filled in from the file.
#import "NacreBridge.h"

#import <ImageIO/ImageIO.h>
#import <objc/runtime.h>

@implementation NacreImageFrames
@end

namespace nacre_bridge {

// The most memory one animated image may take once decoded. Beyond it, only the first frame is
// given, with a warning.
//
// Every frame has to be decoded into a bitmap kept in memory (width × height × 4 × frames): a
// 600×600 GIF with 300 frames is 412 MB while the file may be only a few MB, and what comes from
// the network isn't up to the app. Unchecked, the result is the system killing the process,
// without any error.
static const size_t kFrameBudgetBytes = 64 * 1024 * 1024;

NSString* const NacreImageFramesAnimationKey = @"nacreImageFrames";

static char kFramesAssociationKey;

NacreImageFrames* NacreFramesOfImage(UIImage* image) {
  if (image == nil) return nil;
  return objc_getAssociatedObject(image, &kFramesAssociationKey);
}

// Per-frame durations are in each format's own dictionary, under different key names. Only the
// three measured formats are accepted.
//
// DelayTime is used rather than UnclampedDelayTime: measured, for a frame the file says is 0.01
// seconds, DelayTime gives 0.1. The system raises too-short durations to 0.1 seconds, as browsers
// do (such files are made assuming "the browser will raise it", and playing the raw value would be
// absurdly fast).
static BOOL FrameTiming(CFStringRef type, CFStringRef* dictKey, CFStringRef* delayKey,
                        CFStringRef* loopKey) {
  if (type == NULL) return NO;
  if (CFEqual(type, CFSTR("com.compuserve.gif"))) {
    *dictKey = kCGImagePropertyGIFDictionary;
    *delayKey = kCGImagePropertyGIFDelayTime;
    *loopKey = kCGImagePropertyGIFLoopCount;
    return YES;
  }
  if (CFEqual(type, CFSTR("public.png"))) {
    *dictKey = kCGImagePropertyPNGDictionary;
    *delayKey = kCGImagePropertyAPNGDelayTime;
    *loopKey = kCGImagePropertyAPNGLoopCount;
    return YES;
  }
  if (CFEqual(type, CFSTR("org.webmproject.webp"))) {
    *dictKey = kCGImagePropertyWebPDictionary;
    *delayKey = kCGImagePropertyWebPDelayTime;
    *loopKey = kCGImagePropertyWebPLoopCount;
    return YES;
  }
  return NO;
}

static NSDictionary* ThumbnailOptions(CGFloat maxPixelSize) {
  return @{
    (__bridge NSString*)kCGImageSourceCreateThumbnailFromImageAlways: @YES,
    (__bridge NSString*)kCGImageSourceCreateThumbnailWithTransform: @YES,
    (__bridge NSString*)kCGImageSourceShouldCacheImmediately: @NO,
    (__bridge NSString*)kCGImageSourceThumbnailMaxPixelSize: @(maxPixelSize),
  };
}

// Reads frames (full resolution when thumbOpts is nil, or downsampled via thumbOpts), checks the
// decoded byte budget before decoding all frames, and attaches NacreImageFrames to target.
static void AttachSourceFrames(UIImage* target, CGImageSourceRef source,
                               NSDictionary* _Nullable thumbOpts, size_t count,
                               CGImageRef _Nullable predecodedFirst, CFStringRef dictKey,
                               CFStringRef delayKey, CFStringRef loopKey, CGFloat scale,
                               UIImageOrientation orientation) {
  NSMutableArray<UIImage*>* images = [NSMutableArray arrayWithCapacity:count];
  NSMutableArray<NSNumber*>* durations = [NSMutableArray arrayWithCapacity:count];
  NSTimeInterval total = 0;
  for (size_t i = 0; i < count; i++) {
    // Undecoded CGImage / thumbnail handles: pixels are decoded only on first display (or
    // prepareForDisplay / prepareThumbnail), so the budget check below happens before memory is
    // allocated.
    CGImageRef frame = NULL;
    if (i == 0 && predecodedFirst != NULL) {
      frame = CGImageRetain(predecodedFirst);
    } else if (thumbOpts != nil) {
      frame = CGImageSourceCreateThumbnailAtIndex(source, i, (__bridge CFDictionaryRef)thumbOpts);
    } else {
      frame = CGImageSourceCreateImageAtIndex(source, i, NULL);
    }
    if (frame == NULL) continue;
    if (images.count == 0) {
      size_t bytes = CGImageGetWidth(frame) * CGImageGetHeight(frame) * 4 * count;
      if (bytes > kFrameBudgetBytes) {
        WriteRuntimeLog([NSString
            stringWithFormat:@"animated image not played: %zu frames of %zux%zu need "
                             @"%.0f MB decoded, over the %.0f MB budget; showing the "
                             @"first frame only",
                             count, CGImageGetWidth(frame), CGImageGetHeight(frame),
                             bytes / 1048576.0, kFrameBudgetBytes / 1048576.0]);
        CGImageRelease(frame);
        return;
      }
    }
    NSDictionary* props =
        (__bridge_transfer NSDictionary*)CGImageSourceCopyPropertiesAtIndex(source, i, NULL);
    NSDictionary* timing = props[(__bridge NSString*)dictKey];
    NSNumber* delay = [timing isKindOfClass:NSDictionary.class]
                          ? timing[(__bridge NSString*)delayKey]
                          : nil;
    // Frames whose duration can't be read count as 0.1 seconds, the same number the system uses for
    // too-short durations
    NSTimeInterval seconds =
        [delay isKindOfClass:NSNumber.class] && delay.doubleValue > 0 ? delay.doubleValue
                                                                      : 0.1;
    [images addObject:[UIImage imageWithCGImage:frame scale:scale orientation:orientation]];
    [durations addObject:@(seconds)];
    total += seconds;
    CGImageRelease(frame);
  }
  if (images.count < 2) return;

  NSDictionary* top = (__bridge_transfer NSDictionary*)CGImageSourceCopyProperties(source, NULL);
  NSDictionary* timing = top[(__bridge NSString*)dictKey];
  NSNumber* loop =
      [timing isKindOfClass:NSDictionary.class] ? timing[(__bridge NSString*)loopKey] : nil;

  NacreImageFrames* frames = [[NacreImageFrames alloc] init];
  frames.images = images;
  frames.durations = durations;
  frames.duration = total;
  // Measured, ImageIO already gives "how many times to play in total", with 0 meaning forever: a GIF
  // saying "repeat 3 more times" reads as 4, and a GIF with no loop information reads as 1. When it
  // can't be read, play forever
  frames.loopCount = [loop isKindOfClass:NSNumber.class] ? MAX(0, loop.integerValue) : 0;
  objc_setAssociatedObject(target, &kFramesAssociationKey, frames,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
}

UIImage* NacreAttachFrames(UIImage* image, NSData* data) {
  if (image == nil || data.length == 0) return image;
  // imageNamed caches, giving the same object for the same name: once attached, don't decode again
  if (NacreFramesOfImage(image) != nil) return image;

  CGImageSourceRef source = CGImageSourceCreateWithData((__bridge CFDataRef)data, NULL);
  if (source == NULL) return image;
  size_t count = CGImageSourceGetCount(source);
  CFStringRef dictKey = NULL, delayKey = NULL, loopKey = NULL;
  // Multiple frames doesn't mean animated: multi-page TIFF and HEIC with auxiliary images are
  // multi-frame too. Go by format, not frame count
  if (count >= 2 && FrameTiming(CGImageSourceGetType(source), &dictKey, &delayKey, &loopKey)) {
    AttachSourceFrames(image, source, nil, count, NULL, dictKey, delayKey, loopKey, image.scale,
                       image.imageOrientation);
  }
  CFRelease(source);
  return image;
}

UIImage* NacreImageFromData(NSData* data, CGFloat scale, CGFloat maxPixelSize) {
  if (data.length == 0) return nil;
  CGFloat effectiveScale = scale > 0 ? scale : 1.0;
  if (maxPixelSize <= 0) {
    UIImage* image = [UIImage imageWithData:data scale:effectiveScale];
    return NacreAttachFrames(image, data);
  }
  CGImageSourceRef source = CGImageSourceCreateWithData((__bridge CFDataRef)data, NULL);
  if (source == NULL) return nil;
  size_t count = CGImageSourceGetCount(source);
  if (count == 0) {
    CFRelease(source);
    return nil;
  }
  NSDictionary* thumbOpts = ThumbnailOptions(maxPixelSize);
  CGImageRef firstCG =
      CGImageSourceCreateThumbnailAtIndex(source, 0, (__bridge CFDictionaryRef)thumbOpts);
  if (firstCG == NULL) {
    CFRelease(source);
    return nil;
  }
  // kCGImageSourceCreateThumbnailWithTransform already applies EXIF orientation to the pixels.
  UIImage* result = [UIImage imageWithCGImage:firstCG
                                        scale:effectiveScale
                                  orientation:UIImageOrientationUp];
  CFStringRef dictKey = NULL, delayKey = NULL, loopKey = NULL;
  if (count >= 2 && FrameTiming(CGImageSourceGetType(source), &dictKey, &delayKey, &loopKey)) {
    AttachSourceFrames(result, source, thumbOpts, count, firstCG, dictKey, delayKey, loopKey,
                       effectiveScale, UIImageOrientationUp);
  }
  CGImageRelease(firstCG);
  CFRelease(source);
  return result;
}

static CGFloat FileScaleFromPath(NSString* path) {
  NSString* stem = [path stringByDeletingPathExtension];
  if ([stem hasSuffix:@"@3x"]) return 3.0;
  if ([stem hasSuffix:@"@2x"]) return 2.0;
  return 1.0;
}

UIImage* NacreImageFromFile(NSString* path, CGFloat maxPixelSize) {
  if (path.length == 0) return nil;
  if (maxPixelSize <= 0) {
    UIImage* image = [UIImage imageWithContentsOfFile:path];
    if (image != nil) {
      image = NacreAttachFrames(
          image, [NSData dataWithContentsOfFile:path options:NSDataReadingMappedIfSafe error:nil]);
    }
    return image;
  }
  // Match UIImage.imageWithContentsOfFile:'s @2x/@3x lookup when a bare name is passed.
  NSString* ext = path.pathExtension;
  NSString* stem = ext.length > 0 ? [path stringByDeletingPathExtension] : path;
  CGFloat scale = FileScaleFromPath(path);
  NSString* resolvedPath = path;
  NSData* data = [NSData dataWithContentsOfFile:path options:NSDataReadingMappedIfSafe error:nil];
  if (data == nil && scale == 1.0) {
    for (NSNumber* factor in @[ @3, @2 ]) {
      NSString* suffix = [NSString stringWithFormat:@"@%ldx", (long)factor.integerValue];
      NSString* candidate = ext.length > 0
                                ? [[stem stringByAppendingString:suffix] stringByAppendingPathExtension:ext]
                                : [stem stringByAppendingString:suffix];
      data = [NSData dataWithContentsOfFile:candidate options:NSDataReadingMappedIfSafe error:nil];
      if (data != nil) {
        resolvedPath = candidate;
        scale = factor.doubleValue;
        break;
      }
    }
  }
  (void)resolvedPath;
  return NacreImageFromData(data, scale, maxPixelSize);
}

// imageNamed doesn't tell us which file it ended up using, so search again by its rules: the name
// may contain a subdirectory; without an extension it is .png; @2x / @3x follows that image's scale
// (the system already picked for us). Images in an Asset Catalog have no file, can't be found and
// are left alone.
NSData* NacreDataForNamedImage(NSString* name, UIImage* image) {
  if (name.length == 0 || image == nil) return nil;
  NSString* ext = name.pathExtension.length > 0 ? name.pathExtension : @"png";
  NSString* stem = name.pathExtension.length > 0 ? name.stringByDeletingPathExtension : name;
  NSString* root = NSBundle.mainBundle.resourcePath;
  NSMutableArray<NSString*>* candidates = [NSMutableArray array];
  NSInteger scale = (NSInteger)llround(image.scale);
  if (scale > 1 && ![stem hasSuffix:[NSString stringWithFormat:@"@%ldx", (long)scale]]) {
    [candidates addObject:[NSString stringWithFormat:@"%@@%ldx.%@", stem, (long)scale, ext]];
  }
  [candidates addObject:[stem stringByAppendingPathExtension:ext]];
  for (NSString* relative in candidates) {
    NSString* path = [root stringByAppendingPathComponent:relative];
    if ([NSFileManager.defaultManager fileExistsAtPath:path]) {
      // Mapped rather than read in: frames are decoded on demand, so the file's bytes must stay around
      return [NSData dataWithContentsOfFile:path options:NSDataReadingMappedIfSafe error:nil];
    }
  }
  return nil;
}

// Whether the image the image view should show right now has frames: if so, attach the animation;
// if not, remove it.
// Called after every write to image / highlightedImage / isHighlighted.
void NacreSyncFrameAnimation(UIImageView* view) {
  CALayer* layer = view.layer;
  [layer removeAnimationForKey:NacreImageFramesAnimationKey];
  UIImage* shown =
      view.isHighlighted && view.highlightedImage != nil ? view.highlightedImage : view.image;
  NacreImageFrames* frames = NacreFramesOfImage(shown);
  if (frames == nil || frames.duration <= 0) return;

  NSMutableArray* values = [NSMutableArray arrayWithCapacity:frames.images.count];
  // In discrete mode keyTimes has one more entry than values: value i shows from keyTimes[i] to
  // keyTimes[i+1], and the first and last must be 0 and 1 (the header's requirement)
  NSMutableArray<NSNumber*>* keyTimes =
      [NSMutableArray arrayWithCapacity:frames.images.count + 1];
  NSTimeInterval elapsed = 0;
  for (NSUInteger i = 0; i < frames.images.count; i++) {
    CGImageRef cg = frames.images[i].CGImage;
    if (cg == NULL) return;
    [values addObject:(__bridge id)cg];
    [keyTimes addObject:@(elapsed / frames.duration)];
    elapsed += frames.durations[i].doubleValue;
  }
  [keyTimes addObject:@1];

  CAKeyframeAnimation* anim = [CAKeyframeAnimation animationWithKeyPath:@"contents"];
  anim.values = values;
  anim.keyTimes = keyTimes;
  anim.calculationMode = kCAAnimationDiscrete;
  anim.duration = frames.duration;
  anim.repeatCount = frames.loopCount == 0 ? HUGE_VALF : (float)frames.loopCount;
  // The default is YES, and the system removes such an animation when the view leaves the window:
  // measured, it was gone 0.3 seconds after removal from the superview and didn't come back when
  // re-added. With NO, it survives removal and re-adding, being covered by a full-screen modal, and
  // going to the background and back
  anim.removedOnCompletion = NO;
  // After a finite number of plays, stop on the last frame rather than jumping back to the first,
  // as browsers do
  anim.fillMode = kCAFillModeForwards;
  [layer addAnimation:anim forKey:NacreImageFramesAnimationKey];
}

// Runs transform on every frame in the background, then wraps the first result in a new UIImage
// carrying the transformed frame list. If any frame transforms to nil when requireAll is YES, calls
// done(nil).
static void TransformFrames(UIImage* image, BOOL requireAll,
                            UIImage* _Nullable (^transform)(UIImage* frame),
                            void (^done)(UIImage* ready)) {
  NacreImageFrames* frames = NacreFramesOfImage(image);
  dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
    NSMutableArray<UIImage*>* decoded = [NSMutableArray arrayWithCapacity:frames.images.count];
    for (UIImage* frame in frames.images) {
      UIImage* next = transform(frame);
      if (next == nil) {
        if (requireAll) {
          done(nil);
          return;
        }
        next = frame;
      }
      [decoded addObject:next];
    }
    UIImage* first = decoded.firstObject;
    // Each frame is itself also handed to JS as a member of images, so frame information can't be
    // attached to it (or images[0].images would be another full set). So the first frame is wrapped in
    // a separate UIImage
    UIImage* ready = first.CGImage != NULL
                         ? [UIImage imageWithCGImage:first.CGImage
                                               scale:first.scale
                                         orientation:first.imageOrientation]
                         : nil;
    if (ready != nil) {
      NacreImageFrames* copy = [[NacreImageFrames alloc] init];
      copy.images = decoded;
      copy.durations = frames.durations;
      copy.duration = frames.duration;
      copy.loopCount = frames.loopCount;
      objc_setAssociatedObject(ready, &kFramesAssociationKey, copy,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    done(ready);
  });
}

// Decodes all frames in the background. On completion, done is called on a background thread with
// a new image: the decoded first frame, carrying all the decoded frames.
void NacrePrepareFramesForDisplay(UIImage* image, void (^done)(UIImage* ready)) {
  TransformFrames(
      image, NO,
      ^UIImage*(UIImage* frame) { return [frame imageByPreparingForDisplay] ?: frame; }, done);
}

// Downsamples and decodes all frames to size in the background while keeping timing and loop count.
void NacrePrepareFramesThumbnail(UIImage* image, CGSize size, void (^done)(UIImage* ready)) {
  if (!isfinite(size.width) || !isfinite(size.height) || size.width <= 0 || size.height <= 0) {
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
      done(nil);
    });
    return;
  }
  TransformFrames(
      image, YES,
      ^UIImage*(UIImage* frame) { return [frame imageByPreparingThumbnailOfSize:size]; }, done);
}

}  // namespace nacre_bridge
