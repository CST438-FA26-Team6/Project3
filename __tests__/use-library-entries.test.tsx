import { act, renderHook } from '@testing-library/react-native';

import {
  addLibraryEntry,
  deleteLibraryEntry,
  getLibraryEntries,
  updateLibraryEntry,
} from '../src/api/library';
import { useLibraryEntries } from '../src/hooks/useLibraryEntries';

jest.mock('../src/api/library', () => ({
  addLibraryEntry: jest.fn(),
  deleteLibraryEntry: jest.fn(),
  getLibraryEntries: jest.fn(),
  updateLibraryEntry: jest.fn(),
}));

const cowboyBebop = {
  id: 9,
  title: 'Cowboy Bebop',
  mediaType: 'ANIME' as const,
  status: 'WATCHING' as const,
  progress: 0,
  total: 26,
  rating: null,
};

function libraryPage(
  content: typeof cowboyBebop[],
  page = 0,
  totalPages = content.length === 0 ? 0 : 1,
  totalElements = content.length
) {
  return {
    content,
    page,
    size: 5,
    totalElements,
    totalPages,
    first: page === 0,
    last: page + 1 >= totalPages,
  };
}

describe('useLibraryEntries', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('loads the signed-in users real library', async () => {
    (getLibraryEntries as jest.Mock).mockResolvedValue(
      libraryPage([cowboyBebop])
    );
    const { result } = await renderHook(() => useLibraryEntries());

    await act(async () => {
      await result.current.loadLibrary();
    });

    expect(result.current.entries).toEqual([cowboyBebop]);
    expect(result.current.page).toBe(0);
    expect(result.current.totalEntries).toBe(1);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(getLibraryEntries).toHaveBeenCalledWith(0, 5);
  });

  test('loads the next page of library entries', async () => {
    const deathNote = {
      ...cowboyBebop,
      id: 10,
      title: 'Death Note',
    };
    (getLibraryEntries as jest.Mock)
      .mockResolvedValueOnce(libraryPage([cowboyBebop], 0, 2, 6))
      .mockResolvedValueOnce(libraryPage([deathNote], 1, 2, 6));
    const { result } = await renderHook(() => useLibraryEntries());

    await act(async () => {
      await result.current.loadLibrary();
    });
    await act(async () => {
      await result.current.loadNextPage();
    });

    expect(getLibraryEntries).toHaveBeenNthCalledWith(1, 0, 5);
    expect(getLibraryEntries).toHaveBeenNthCalledWith(2, 1, 5);
    expect(result.current.entries).toEqual([deathNote]);
    expect(result.current.page).toBe(1);
    expect(result.current.hasPreviousPage).toBe(true);
    expect(result.current.hasNextPage).toBe(false);
  });

  test('shows a newly added entry without an id collision', async () => {
    (addLibraryEntry as jest.Mock).mockResolvedValue(cowboyBebop);
    const { result } = await renderHook(() => useLibraryEntries());

    await act(async () => {
      await result.current.createLibraryEntry(5, 'WATCHING');
    });

    expect(addLibraryEntry).toHaveBeenCalledWith({
      titleId: 5,
      status: 'WATCHING',
    });
    expect(result.current.entries).toEqual([cowboyBebop]);
  });

  test('replaces an entry after the backend saves an edit', async () => {
    const updatedEntry = {
      ...cowboyBebop,
      status: 'COMPLETED' as const,
      progress: 26,
      rating: 9,
    };
    (getLibraryEntries as jest.Mock).mockResolvedValue(
      libraryPage([cowboyBebop])
    );
    (updateLibraryEntry as jest.Mock).mockResolvedValue(updatedEntry);
    const { result } = await renderHook(() => useLibraryEntries());

    await act(async () => {
      await result.current.loadLibrary();
      await result.current.saveLibraryEntry(updatedEntry);
    });

    expect(result.current.entries).toEqual([updatedEntry]);
  });

  test('removes an entry after the backend confirms deletion', async () => {
    (getLibraryEntries as jest.Mock).mockResolvedValue(
      libraryPage([cowboyBebop])
    );
    (deleteLibraryEntry as jest.Mock).mockResolvedValue(undefined);
    const { result } = await renderHook(() => useLibraryEntries());

    await act(async () => {
      await result.current.loadLibrary();
      await result.current.removeLibraryEntry(cowboyBebop.id);
    });

    expect(deleteLibraryEntry).toHaveBeenCalledWith(cowboyBebop.id);
    expect(result.current.entries).toEqual([]);
  });

  test('clears stale entries when loading fails', async () => {
    (getLibraryEntries as jest.Mock)
      .mockResolvedValueOnce(libraryPage([cowboyBebop]))
      .mockRejectedValueOnce(new Error('API request failed with status 500'));
    const { result } = await renderHook(() => useLibraryEntries());

    await act(async () => {
      await result.current.loadLibrary();
    });
    await act(async () => {
      await result.current.loadLibrary();
    });

    expect(result.current.entries).toEqual([]);
    expect(result.current.error).toBe('Please try again.');
  });
});
