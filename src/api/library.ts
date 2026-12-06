
import { apiRequest } from './client';
import type { LibraryEntry } from '../types/library';

export function getLibraryEntries(): Promise<LibraryEntry[]> {
  return apiRequest<LibraryEntry[]>('/api/library');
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
