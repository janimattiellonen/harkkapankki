import { useEffect, useState, useRef, useCallback } from 'react';
import { useSearchParams, useSubmit } from 'react-router';
import type { ExerciseTypeOption } from '~/types';
import {
  getBranchIds,
  getBranchSelection,
  toggleBranch,
  type BranchSelection,
} from '~/utils/exerciseTypeTree';

export type FilterState = {
  searchTerm: string;
  selectedTypeIds: string[];
};

type UseExerciseFiltersProps = {
  exerciseTypes: ExerciseTypeOption[];
};

export function useExerciseFilters({ exerciseTypes }: UseExerciseFiltersProps) {
  const [searchParams] = useSearchParams();
  const submit = useSubmit();
  const [isDebouncing, setIsDebouncing] = useState(false);
  const isInitialMount = useRef(true);

  // Initialize from URL params only once
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('q') || '');
  const [selectedTypeIds, setSelectedTypeIds] = useState<string[]>(
    () => searchParams.get('types')?.split(',').filter(Boolean) || []
  );

  // Sync filters to URL
  const syncToURL = useCallback(
    (search: string, typeIds: string[]) => {
      const params = new URLSearchParams();

      if (search.length >= 3) {
        params.set('q', search);
      }

      if (typeIds.length > 0) {
        params.set('types', typeIds.join(','));
      }

      submit(params, { method: 'get', replace: true, preventScrollReset: true });
    },
    [submit]
  );

  // Debounce search term and sync to URL
  useEffect(() => {
    // Skip on initial mount
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    if (searchTerm.length > 0 && searchTerm.length < 3) {
      // Don't trigger search for < 3 characters
      setIsDebouncing(false);
      return;
    }

    setIsDebouncing(true);
    const timer = setTimeout(() => {
      // Only navigate after user stops typing
      syncToURL(searchTerm, selectedTypeIds);
      setIsDebouncing(false);
    }, 500);

    return () => {
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  // Sync selected types to URL immediately
  useEffect(() => {
    if (isInitialMount.current) {
      return;
    }
    syncToURL(searchTerm, selectedTypeIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTypeIds]);

  // A category stands for its whole branch: ticking it selects the category
  // and every category under it, at any depth.
  const getTypeSelection = (typeId: string): BranchSelection =>
    getBranchSelection(selectedTypeIds, getBranchIds(exerciseTypes, typeId));

  const toggleExerciseType = (typeId: string) => {
    const branchIds = getBranchIds(exerciseTypes, typeId);
    setSelectedTypeIds(prev => toggleBranch(prev, branchIds));
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedTypeIds([]);
    submit(new URLSearchParams(), { method: 'get', replace: true, preventScrollReset: true });
  };

  const hasActiveFilters = searchTerm.length >= 3 || selectedTypeIds.length > 0;

  return {
    searchTerm,
    setSearchTerm,
    selectedTypeIds,
    toggleExerciseType,
    clearFilters,
    isLoading: isDebouncing,
    hasActiveFilters,
    getTypeSelection,
  };
}
