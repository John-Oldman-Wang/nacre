// The input method's composition range: markedTextRange on UITextField / UITextView.

interface UITextField {
  /**
   * The range the input method is composing (for example, the pinyin in the field while typing
   * Chinese before a character is chosen), in UTF-16 code units from the start of the text.
   * `null` when not composing. Read-only. Each composition step dispatches `input` as usual.
   */
  readonly markedTextRange: NSRange | null;
}

interface UITextView {
  /**
   * The range the input method is composing (for example, the pinyin in the field while typing
   * Chinese before a character is chosen), in UTF-16 code units from the start of the text.
   * `null` when not composing. Read-only. Each composition step dispatches `input` as usual.
   */
  readonly markedTextRange: NSRange | null;
}
