/** One page of a list for the admin menu: which items to show and how many pages there are. */
export function pageSlice<T>(list: readonly T[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(Math.max(0, Math.floor(page) || 0), pages - 1);
  return { items: list.slice(current * size, current * size + size), page: current, pages };
}
