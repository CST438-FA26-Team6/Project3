
import { apiRequest } from './client';
import type { LibraryEntry } from '../types/library';

export interface PaginatedLibraryResponse {
  content: LibraryEntry[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

type LibraryResponse = PaginatedLibraryResponse | LibraryEntry[];

export async function getLibraryEntries(
  page = 0,
  size = 5
): Promise<PaginatedLibraryResponse> {
  const response = await apiRequest<LibraryResponse>(
    `/api/library?page=${page}&size=${size}`
  );

  // Accept the paginated response and the previous array response so the
  // frontend remains usable while the backend deployment is rolling out.
  if (Array.isArray(response)) {
    return {
      content: response,
      page: 0,
      size: response.length,
      totalElements: response.length,
      totalPages: response.length === 0 ? 0 : 1,
      first: true,
      last: true,
    };
  }

  return response;
}

export type CreateLibraryEntryRequest = Pick<
  LibraryEntry,
  'status'
> & {
  titleId: number;
};

export function addLibraryEntry(
  request: CreateLibraryEntryRequest
): Promise<LibraryEntry> {
  return apiRequest<LibraryEntry>('/api/library', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

export function deleteLibraryEntry(entryId: number): Promise<void> {
  return apiRequest<void>(`/api/library/${entryId}`, {
    method: 'DELETE',
  });
}

// These are the fields a user can change on the Edit Library Screen.
export type UpdateLibraryEntryRequest = Pick<
  LibraryEntry,
  'status' | 'progress' | 'rating'
>;

// Send the edited information to the backend.
// The updated entry is returned only when the request succeeds.
export async function updateLibraryEntry(
  entryId: number,
  changes: UpdateLibraryEntryRequest
): Promise<LibraryEntry> {
  return apiRequest<LibraryEntry>(`/api/library/${entryId}`, {
    method: 'PATCH',
    body: JSON.stringify(changes),
  });
}
