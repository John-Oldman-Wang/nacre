// Type definitions for the comparison cases: how SampleView looks when written by hand. A few
// deliberate differences from the mechanical rules.
type SampleMode = 'automatic' | 'urlOnly';
type SampleEdge = 'top' | 'left' | 'bottom';

declare class SampleView extends NSObject {
  constructor(options?: { frame?: CGPoint });
  static readonly sharedView: SampleView;

  isOn: boolean;
  readonly mode: SampleMode;
  edges: SampleEdge[];
  get title(): string | null;
  set title(value: string | null);
  /** Made read-only by hand; writable in the header */
  readonly origin: CGPoint;
  readonly width: number;

  setOn(on: boolean, options?: { animated?: boolean }): void;
  insertItem(item: SampleItem, options?: { atIndex?: number; aboveItem?: SampleItem }): void;
  /** The mechanical rules name it itemAtIndex; the hand-written side renamed it */
  item(index: number): SampleItem | null;
  load(): Promise<boolean>;
  sizeToFit(): void;

  /** Added by us; not in the header */
  addEventListener(type: 'change', listener: () => void): void;
}
