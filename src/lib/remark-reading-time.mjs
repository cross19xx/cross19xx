import { toString } from 'mdast-util-to-string';

const WORDS_PER_MINUTE = 200;

/**
 * Computes `readingTime` (whole minutes, min 1) from the rendered word count
 * and injects it into every markdown/MDX page's frontmatter. Pages read it via
 * `remarkPluginFrontmatter` after `render()` — never hand-maintained.
 */
export function remarkReadingTime() {
  return (tree, { data }) => {
    const words = toString(tree).split(/\s+/).filter(Boolean).length;
    data.astro.frontmatter.readingTime = Math.max(1, Math.round(words / WORDS_PER_MINUTE));
  };
}
