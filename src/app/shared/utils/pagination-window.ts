/** A numbered page button in the pagination window. */
export interface PaginationPageItem {
  kind: 'page';
  page: number;
}

/** A visual gap marker between page clusters (not focusable). */
export interface PaginationEllipsisItem {
  kind: 'ellipsis';
  /** Stable id for `@for` tracking when multiple ellipses appear. */
  id: 'start' | 'end';
}

export type PaginationWindowItem = PaginationPageItem | PaginationEllipsisItem;

/**
 * Builds a compact pagination window for the given page count.
 *
 * - 7 or fewer pages: every page (desktop Reference stays identical with current data).
 * - More than 7: first, last, and current ±1, with ellipsis items for gaps.
 */
export function buildPaginationWindow(
  totalPages: number,
  currentPage: number,
): PaginationWindowItem[] {
  if (totalPages <= 0) {
    return [];
  }

  const current = Math.min(Math.max(currentPage, 1), totalPages);

  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => ({
      kind: 'page' as const,
      page: index + 1,
    }));
  }

  const pageSet = new Set<number>([1, totalPages, current - 1, current, current + 1]);
  const pages = [...pageSet]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);

  const items: PaginationWindowItem[] = [];
  for (let index = 0; index < pages.length; index += 1) {
    const page = pages[index]!;
    const previous = pages[index - 1];
    if (previous !== undefined) {
      const gap = page - previous;
      if (gap === 2) {
        items.push({ kind: 'page', page: previous + 1 });
      } else if (gap > 2) {
        items.push({ kind: 'ellipsis', id: previous === 1 ? 'start' : 'end' });
      }
    }
    items.push({ kind: 'page', page });
  }

  return items;
}
