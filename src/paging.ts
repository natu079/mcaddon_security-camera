/** Number of pages needed to show all items (always at least one page). */
export function getPageCount(totalItems: number, pageSize: number): number {
  const size = Math.max(1, Math.floor(Number.isFinite(pageSize) ? pageSize : 1));
  const total = Math.max(0, Math.floor(Number.isFinite(totalItems) ? totalItems : 0));
  return Math.max(1, Math.ceil(total / size));
}

/** Clamp a zero-based page index into the valid range. */
export function clampPage(page: number, pageCount: number): number {
  const pages = Math.max(1, Math.floor(Number.isFinite(pageCount) ? pageCount : 1));
  if (!Number.isFinite(page)) return 0;
  return Math.min(Math.max(0, Math.floor(page)), pages - 1);
}
