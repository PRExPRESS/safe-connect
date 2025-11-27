/**
 * Custom hook for debounced search functionality
 */

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Hook for debouncing a value
 * @param value Value to debounce
 * @param delay Delay in milliseconds (default: 500)
 * @returns Debounced value
 */
export function useDebounce<T>(value: T, delay: number = 500): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Hook for debounced callback function
 * @param callback Function to debounce
 * @param delay Delay in milliseconds (default: 500)
 * @returns Debounced callback function
 */
export function useDebounceCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number = 500
): (...args: Parameters<T>) => void {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const debouncedCallback = useCallback(
    (...args: Parameters<T>) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        callback(...args);
      }, delay);
    },
    [callback, delay]
  );

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return debouncedCallback;
}

/**
 * Hook for search functionality with loading states
 * @param searchFunction Async search function
 * @param delay Debounce delay in milliseconds
 * @returns Search state and functions
 */
export function useSearchWithDebounce<T, R>(
  searchFunction: (query: T) => Promise<R>,
  delay: number = 500
) {
  const [query, setQuery] = useState<T | null>(null);
  const [results, setResults] = useState<R | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const debouncedQuery = useDebounce(query, delay);

  useEffect(() => {
    if (!debouncedQuery) {
      setResults(null);
      setError(null);
      return;
    }

    const performSearch = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const searchResults = await searchFunction(debouncedQuery);
        setResults(searchResults);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed');
        setResults(null);
      } finally {
        setIsLoading(false);
      }
    };

    performSearch();
  }, [debouncedQuery, searchFunction]);

  const search = useCallback((newQuery: T) => {
    setQuery(newQuery);
  }, []);

  const clearSearch = useCallback(() => {
    setQuery(null);
    setResults(null);
    setError(null);
    setIsLoading(false);
  }, []);

  return {
    search,
    clearSearch,
    results,
    isLoading,
    error,
    query: debouncedQuery,
  };
}