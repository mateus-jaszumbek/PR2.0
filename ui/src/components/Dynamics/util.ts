type SortableDynamic = { is_active?: boolean; position: number };

export function sortDynamic<T extends SortableDynamic[]>(arr: T): T {
  return arr
    .filter(({ is_active }) =>
      typeof is_active === 'undefined' ? true : is_active,
    )
    .sort((a, b) => a.position - b.position) as T;
}
