export interface IApiPagination<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type PaginationWithLoading<T> = IApiPagination<T> & {
  isLoading: boolean;
};
