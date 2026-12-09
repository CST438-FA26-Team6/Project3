
import { apiRequest } from '../src/api/client';
import {
  addLibraryEntry,
  deleteLibraryEntry,
  getLibraryEntries,
  updateLibraryEntry,
} from '../src/api/library';

// Replace the real API client with a mock during tests.
jest.mock('../src/api/client', () => ({
  apiRequest: jest.fn(),
}));

const mockApiRequest = apiRequest as jest.Mock;

describe('Library Entry Update API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('loads the signed-in users library', async () => {
    const entries = [
      {
        id: 9,
        title: 'Cowboy Bebop',
        mediaType: 'ANIME',
        status: 'WATCHING',
        progress: 0,
        total: 26,
        rating: null,
      },
    ];
    const response = {
      content: entries,
      page: 0,
      size: 5,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    };
    mockApiRequest.mockResolvedValue(response);

    await expect(getLibraryEntries()).resolves.toEqual(response);

    expect(mockApiRequest).toHaveBeenCalledWith(
      '/api/library?page=0&size=5'
    );
  });

  test('supports the previous non-paginated response during deployment', async () => {
    const entries = [
      {
        id: 9,
        title: 'Cowboy Bebop',
        mediaType: 'ANIME',
        status: 'WATCHING',
        progress: 0,
        total: 26,
        rating: null,
      },
    ];
    mockApiRequest.mockResolvedValue(entries);

    await expect(getLibraryEntries()).resolves.toEqual({
      content: entries,
      page: 0,
      size: 1,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });
  });

  test('removes an entry from the signed-in users library', async () => {
    mockApiRequest.mockResolvedValue(undefined);

    await expect(deleteLibraryEntry(9)).resolves.toBeUndefined();

    expect(mockApiRequest).toHaveBeenCalledWith('/api/library/9', {
      method: 'DELETE',
    });
  });

  test('adds a title with the selected tracking status', async () => {
    const savedEntry = {
      id: 9,
      titleId: 5,
      title: 'Cowboy Bebop',
      mediaType: 'ANIME',
      status: 'WATCHING',
      progress: 0,
      total: 26,
      rating: null,
    };

    mockApiRequest.mockResolvedValue(savedEntry);

    await expect(
      addLibraryEntry({ titleId: 5, status: 'WATCHING' })
    ).resolves.toEqual(savedEntry);

    expect(mockApiRequest).toHaveBeenCalledWith('/api/library', {
      method: 'POST',
      body: JSON.stringify({
        titleId: 5,
        status: 'WATCHING',
      }),
    });
  });

  test('sends status, progress, and rating changes', async () => {
    const savedEntry = {
      id: 1,
      title: 'Sample Anime',
      mediaType: 'ANIME',
      status: 'COMPLETED',
      progress: 12,
      total: 12,
      rating: 9,
    };

    mockApiRequest.mockResolvedValue(savedEntry);

    const result = await updateLibraryEntry(1, {
      status: 'COMPLETED',
      progress: 12,
      rating: 9,
    });

    // Check that the API receives the correct update request.
    expect(mockApiRequest).toHaveBeenCalledWith(
      '/api/library/1',
      {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'COMPLETED',
          progress: 12,
          rating: 9,
        }),
      }
    );

    // The saved information must come from the backend response.
    expect(result).toEqual(savedEntry);
  });

  test('reports an error when the backend rejects the update', async () => {
    mockApiRequest.mockRejectedValue(
      new Error('API request failed with status 400')
    );

    // A failed request must not be treated as a successful save.
    await expect(
      updateLibraryEntry(1, {
        status: 'WATCHING',
        progress: 13,
        rating: 8,
      })
    ).rejects.toThrow('API request failed with status 400');
  });
});
