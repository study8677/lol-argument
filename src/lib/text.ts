const graphemeSegmenter =
  typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

/**
 * Count user-perceived characters (grapheme clusters).
 *
 * `Intl.Segmenter` is available in all current browsers and Node.js releases.
 * Older engines fall back to counting Unicode code points, which still counts
 * a supplementary character such as "𠮷" as one instead of two UTF-16 units.
 */
export function countGraphemes(text: string): number {
  if (!text) return 0;
  if (graphemeSegmenter) {
    return Array.from(graphemeSegmenter.segment(text)).length;
  }
  return Array.from(text).length;
}
