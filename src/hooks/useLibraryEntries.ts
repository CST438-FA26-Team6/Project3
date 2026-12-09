import { useCallback, useRef, useState } from 'react';

import {
  addLibraryEntry,
  deleteLibraryEntry,
  getLibraryEntries,
  updateLibraryEntry,
} from '../api/library';
import type { LibraryEntry } from '../types/library';

const LIBRARY_PAGE_SIZE = 5;

export function useLibraryEntries() {
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalEntries, setTotalEntries] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadRequestId = useRef(0);

  const loadLibrary = useCallback(async (
    requestedPage = page
  ): Promise<void> => {
    const requestId = ++loadRequestId.current;

    try {
      setLoading(true);
      setError(null);
      const response = await getLibraryEntries(
        requestedPage,
        LIBRARY_PAGE_SIZE
      );

      if (requestId === loadRequestId.current) {
        setEntries(response.content);
        setPage(response.page);
        setTotalPages(response.totalPages);
        setTotalEntries(response.totalElements);
      }
    } catch {
      if (requestId === loadRequestId.current) {
        setEntries([]);
        setError('Please try again.');
      }
    } finally {
      if (requestId === loadRequestId.current) {
        setLoading(false);
      }
    }
  }, [page]);

  const loadPreviousPage = useCallback(async (): Promise<void> => {
    if (page > 0) {
      await loadLibrary(page - 1);
    }
  }, [loadLibrary, page]);

  const loadNextPage = useCallback(async (): Promise<void> => {
    if (page + 1 < totalPages) {
      await loadLibrary(page + 1);
    }
  }, [loadLibrary, page, totalPages]);

  const createLibraryEntry = useCallback(
    async (
      titleId: number,
      status: LibraryEntry['status']
    ): Promise<void> => {
      const savedEntry = await addLibraryEntry({ titleId, status });

      setEntries((currentEntries) => [
        savedEntry,
        ...currentEntries.filter((entry) => entry.id !== savedEntry.id),
      ].slice(0, LIBRARY_PAGE_SIZE));
      setPage(0);
      setTotalEntries((currentTotal) => {
        const nextTotal = currentTotal + 1;
        setTotalPages(Math.ceil(nextTotal / LIBRARY_PAGE_SIZE));
        return nextTotal;
      });
    },
    []
  );

  const saveLibraryEntry = useCallback(
    async (updatedEntry: LibraryEntry): Promise<void> => {
      const savedEntry = await updateLibraryEntry(updatedEntry.id, {
        status: updatedEntry.status,
        progress: updatedEntry.progress,
        rating: updatedEntry.rating,
      });

      setEntries((currentEntries) =>
        currentEntries.map((entry) =>
          entry.id === savedEntry.id ? savedEntry : entry
        )
      );
    },
    []
  );

  const removeLibraryEntry = useCallback(
    async (entryId: number): Promise<void> => {
      await deleteLibraryEntry(entryId);
      setEntries((currentEntries) =>
        currentEntries.filter((entry) => entry.id !== entryId)
      );
      setTotalEntries((currentTotal) => {
        const nextTotal = Math.max(0, currentTotal - 1);
        setTotalPages(Math.ceil(nextTotal / LIBRARY_PAGE_SIZE));
        return nextTotal;
      });
    },
    []
  );

  const clearLibrary = useCallback(() => {
    loadRequestId.current += 1;
    setEntries([]);
    setPage(0);
    setTotalPages(0);
    setTotalEntries(0);
    setLoading(false);
    setError(null);
  }, []);

  return {
    entries,
    page,
    totalPages,
    totalEntries,
    hasPreviousPage: page > 0,
    hasNextPage: page + 1 < totalPages,
    loading,
    error,
    loadLibrary,
    loadPreviousPage,
    loadNextPage,
    createLibraryEntry,
    saveLibraryEntry,
    removeLibraryEntry,
    clearLibrary,
  };
}
