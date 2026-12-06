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

describe('useLibraryEntries', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('loads the signed-in users real library', async () => {
    (getLibraryEntries as jest.Mock).mockResolvedValue([cowboyBebop]);
    const { result } = await renderHook(() => useLibraryEntries());

    await act(async () => {
      await result.current.loadLibrary();
    });

    expect(result.current.entries).toEqual([cowboyBebop]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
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
    (getLibraryEntries as jest.Mock).mockResolvedValue([cowboyBebop]);
    (updateLibraryEntry as jest.Mock).mockResolvedValue(updatedEntry);
    const { result } = await renderHook(() => useLibraryEntries());

    await act(async () => {
      await result.current.loadLibrary();
      await result.current.saveLibraryEntry(updatedEntry);
    });

    expect(result.current.entries).toEqual([updatedEntry]);
  });

  test('removes an entry after the backend confirms deletion', async () => {
    (getLibraryEntries as jest.Mock).mockResolvedValue([cowboyBebop]);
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
      .mockResolvedValueOnce([cowboyBebop])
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
