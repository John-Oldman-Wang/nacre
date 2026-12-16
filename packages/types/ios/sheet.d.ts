// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Sheet presentation: UISheetPresentationController, UISheetPresentationControllerDetent,
// UISheetPresentationControllerDetentResolutionContext, and sheetPresentationController on
// UIViewController.

/** Events dispatched by `UISheetPresentationController`. */
type UISheetPresentationControllerEventType = 'detentchange';

/** The event object for each event name on a sheet presentation controller. */
interface UISheetPresentationControllerEventMap {
  /** The user interactively dragged the sheet to a different detent. */
  'detentchange': Event;
}

/**
 * Context passed to a custom detent's resolver and to `detent.resolvedValueInContext(context)`.
 * Created by UIKit; **there is no public constructor**.
 */
declare class UISheetPresentationControllerDetentResolutionContext extends NSObject {
  private constructor();
  /** The trait collection of the sheet's container view. */
  readonly containerTraitCollection: UITraitCollection;
  /** The maximum height value a detent can resolve to, in points. */
  readonly maximumDetentValue: number;
}

/**
 * A height stop ("detent") at which a sheet presentation controller can rest.
 *
 * Get one with `mediumDetent()`, `largeDetent()`, or `customDetent(...)`.
 */
declare class UISheetPresentationControllerDetent extends NSObject {
  private constructor();

  /** System detent at roughly half the screen height (inactive in compact height). */
  static mediumDetent(): UISheetPresentationControllerDetent;
  /** System detent at full sheet height. */
  static largeDetent(): UISheetPresentationControllerDetent;
  /**
   * Custom detent with either a fixed height or a dynamic resolver callback.
   *
   * - `{ height, identifier? }`: fixed height in points within the sheet's safe area (`> 0`).
   * - `{ resolver, identifier? }`: synchronous callback receiving a resolution context and
   *   returning a height in points (`> 0`), or `null` / `undefined` when the detent should be
   *   inactive in that context.
   *
   * Requires iOS 16+.
   */
  static customDetent(
    options:
      | { identifier?: string | null; height: number }
      | {
          identifier?: string | null;
          resolver: (
            context: UISheetPresentationControllerDetentResolutionContext,
          ) => number | null | undefined;
        },
  ): UISheetPresentationControllerDetent;

  /** The detent's identifier (system identifier or the identifier passed to `customDetent`). */
  readonly identifier: string;
  /** Background visual effect applied when the sheet rests at this detent. Requires iOS 26.1+. */
  backgroundEffect: UIVisualEffect | null;

  /**
   * Resolve this detent's height in the given context, in points, or `null` if inactive.
   * Requires iOS 16+.
   */
  resolvedValueInContext(
    context: UISheetPresentationControllerDetentResolutionContext,
  ): number | null;
}

/**
 * Configuration for presenting a page as a resizable bottom sheet (`pageSheet` / `formSheet`).
 *
 * Created by UIKit; **there is no constructor**. Read it from a view controller's
 * `sheetPresentationController`.
 */
declare class UISheetPresentationController extends UIPresentationController {
  private constructor();

  /** View the sheet visually centers over, when applicable. Defaults to `null`. */
  sourceView: UIView | null;
  /** Whether the sheet sizes for readable content width (`true`) or `preferredContentSize` (`false`). */
  prefersPageSizing: boolean;
  /** Whether the sheet lays out edge-attached in compact height instead of full screen. */
  prefersEdgeAttachedInCompactHeight: boolean;
  /** Whether edge-attached sheet width follows `preferredContentSize`. */
  widthFollowsPreferredContentSizeWhenEdgeAttached: boolean;
  /** Whether to show the drag grabber at the top of the sheet. Defaults to `false`. */
  prefersGrabberVisible: boolean;
  /** Preferred corner radius in points, or `null` for UIKit's automatic dimension. */
  preferredCornerRadius: number | null;
  /** Ordered stops from smallest to largest height. Must be non-empty. */
  get detents(): UISheetPresentationControllerDetent[];
  set detents(value: readonly UISheetPresentationControllerDetent[]);
  /** Identifier of the currently selected detent, or `null` (the smallest detent). */
  selectedDetentIdentifier: string | null;
  /** Largest detent identifier that does not dim the background behind the sheet, or `null`. */
  largestUndimmedDetentIdentifier: string | null;
  /** Whether scrolling a descendant scroll view expands the sheet when scrolled to the top edge. */
  prefersScrollingExpandsWhenScrolledToEdge: boolean;

  /** Notify the sheet to re-evaluate custom detents on the next layout pass. Requires iOS 16+. */
  invalidateDetents(): void;
  /** Apply sheet property changes synchronously with a transition animation. */
  animateChanges(changes: () => void): void;

  addEventListener<K extends keyof UISheetPresentationControllerEventMap>(
    type: K,
    callback: ((event: UISheetPresentationControllerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof UISheetPresentationControllerEventMap>(
    type: K,
    callback: ((event: UISheetPresentationControllerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface UIViewController {
  /**
   * Sheet presentation configuration for this page (`modalPresentationStyle` is `'automatic'`,
   * `'pageSheet'`, or `'formSheet'`); `null` for other styles such as `'fullScreen'` or `'popover'`.
   */
  readonly sheetPresentationController: UISheetPresentationController | null;
}
