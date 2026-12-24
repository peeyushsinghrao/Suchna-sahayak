/** A small hand-drawn niche (jharokha) holding a stack of papers; strokes draw in once. */
export function EmptyIllustration() {
  return (
    <svg className="empty-art" viewBox="0 0 160 120" aria-hidden="true">
      <path className="empty-art__line" d="M30 112V58c0-14 8-24 18-29 4-9 13-16 22-17 4-4 7-6 10-6s6 2 10 6c9 1 18 8 22 17 10 5 18 15 18 29v54" />
      <path className="empty-art__line empty-art__line--2" d="M52 104h56M56 96l44-6 6 12-44 6z M58 84l40-8 6 10-40 8z" />
      <path className="empty-art__line empty-art__line--3" d="M70 70h20M70 76h14" />
      <circle className="empty-art__dot" cx="80" cy="42" r="4" />
    </svg>
  );
}
