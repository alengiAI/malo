import { createContext, use, useState, type ReactNode } from 'react';

import { defaultFilters } from '@/data/filter-listings';
import type { Filters } from '@/data/types';

type FiltersState = { filters: Filters; setFilters: (filters: Filters) => void };

const FiltersContext = createContext<FiltersState>({
  filters: defaultFilters,
  setFilters: () => {},
});

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState(defaultFilters);
  return <FiltersContext value={{ filters, setFilters }}>{children}</FiltersContext>;
}

export const useFilters = () => use(FiltersContext);
