// The layer's shadowPath: the shadow is drawn in the shape of this path.

interface CALayer {
  /**
   * The shape of the shadow. Defaults to `null`: the system computes the shadow's shape from the
   * layer's content on every frame. Giving a path the same size as the layer skips that step;
   * the difference is most visible in a scrolling list with many shadowed cards.
   *
   * Reads back the object you wrote. A copy is stored: changing that path after writing it does
   * not change the shadow; assign it again. Writing a value that is not a `UIBezierPath` throws
   * `TypeError`.
   */
  shadowPath: UIBezierPath | null;
}
