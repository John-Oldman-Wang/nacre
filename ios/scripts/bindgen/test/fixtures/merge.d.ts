// Comparison case: a class's members can be declared in two places, the class itself and
// declaration merging in another file
declare class MergedView extends NSObject {
  title: string;
  reset(): void;
}

// This is how "adding members to an existing class" looks in the types (the rich-text group adds
// attributedText to UILabel this way)
interface MergedView {
  attributedTitle: NSObject | null;
  readonly isMerged: boolean;
  get tint(): string | null;
  set tint(value: string | null);
  setAttributedTitle(title: NSObject | null, options: { forState: string[] }): void;
}

// An interface with no class of the same name is not declaration merging, it is the shape of
// options
interface MergedOptions {
  animated?: boolean;
}
