import { useCallback, useRef, useState } from 'react';

import {
  addLibraryEntry,
  deleteLibraryEntry,
  getLibraryEntries,
  updateLibraryEntry,
} from '../api/library';
import type { LibraryEntry } from '../types/library';

export function useLibraryEntries() {
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadRequestId = useRef(0);

  const loadLibrary = useCallback(async (): Promise<void> => {
    const requestId = ++loadRequestId.current;

    try {
      setLoading(true);
      setError(null);
      const loadedEntries = await getLibraryEntries();

      if (requestId === loadRequestId.current) {
        setEntries(loadedEntries);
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
  }, []);

  const createLibraryEntry = useCallback(
    async (
      titleId: number,
      status: LibraryEntry['status']
    ): Promise<void> => {
      const savedEntry = await addLibraryEntry({ titleId, status });

      setEntries((currentEntries) => [
        savedEntry,
        ...currentEntries.filter((entry) => entry.id !== savedEntry.id),
      ]);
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
    },
    []
  );

  const clearLibrary = useCallback(() => {
    loadRequestId.current += 1;
    setEntries([]);
    setLoading(false);
    setError(null);
  }, []);

  return {
    entries,
    loading,
    error,
    loadLibrary,
    createLibraryEntry,
    saveLibraryEntry,
    removeLibraryEntry,
    clearLibrary,
  };
}
