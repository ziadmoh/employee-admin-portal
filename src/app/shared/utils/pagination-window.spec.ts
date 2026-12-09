import { buildPaginationWindow } from './pagination-window';

describe('buildPaginationWindow', () => {
  it('returns an empty list when there are no pages', () => {
    expect(buildPaginationWindow(0, 1)).toEqual([]);
    expect(buildPaginationWindow(-2, 1)).toEqual([]);
  });

  it('shows every page when there are 7 or fewer', () => {
    expect(buildPaginationWindow(1, 1)).toEqual([{ kind: 'page', page: 1 }]);
    expect(
      buildPaginationWindow(5, 3).map((item) => (item.kind === 'page' ? item.page : '…')),
    ).toEqual([1, 2, 3, 4, 5]);
    expect(
      buildPaginationWindow(7, 7).map((item) => (item.kind === 'page' ? item.page : '…')),
    ).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('windows pages above 7 around the current page with ellipses for gaps', () => {
    expect(
      buildPaginationWindow(10, 1).map((item) =>
        item.kind === 'page' ? item.page : `…${item.id}`,
      ),
    ).toEqual([1, 2, '…end', 10]);

    expect(
      buildPaginationWindow(10, 5).map((item) =>
        item.kind === 'page' ? item.page : `…${item.id}`,
      ),
    ).toEqual([1, '…start', 4, 5, 6, '…end', 10]);

    expect(
      buildPaginationWindow(10, 10).map((item) =>
        item.kind === 'page' ? item.page : `…${item.id}`,
      ),
    ).toEqual([1, '…start', 9, 10]);

    // A one-page gap is filled instead of an ellipsis (1 … 3 → 1 2 3).
    expect(
      buildPaginationWindow(10, 3).map((item) =>
        item.kind === 'page' ? item.page : `…${item.id}`,
      ),
    ).toEqual([1, 2, 3, 4, '…end', 10]);
  });

  it('clamps the current page into range', () => {
    expect(
      buildPaginationWindow(10, 0).map((item) =>
        item.kind === 'page' ? item.page : `…${item.id}`,
      ),
    ).toEqual([1, 2, '…end', 10]);
    expect(
      buildPaginationWindow(10, 99).map((item) =>
        item.kind === 'page' ? item.page : `…${item.id}`,
      ),
    ).toEqual([1, '…start', 9, 10]);
  });
});
