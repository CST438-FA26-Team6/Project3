import { apiRequest } from './client';

export type UserRole = 'USER' | 'ADMIN';

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  role: UserRole;
}

export interface UpdateUserProfileRequest {username: string;}

export async function getUserProfile(): Promise<UserProfile> {
  return apiRequest<UserProfile>('/api/users/me');
}

export async function updateUserProfile(
  request: UpdateUserProfileRequest
): Promise<UserProfile> {
  return apiRequest<UserProfile>(
    '/api/users/me',
    {method: 'PATCH',body: JSON.stringify(request),}
  );
}

export async function deleteUserAccount(): Promise<void> {
  await apiRequest<void>('/api/users/me',{method: 'DELETE',});
}