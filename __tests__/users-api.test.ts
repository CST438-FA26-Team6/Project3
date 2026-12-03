import { apiRequest } from '../src/api/client';
import {
  deleteUserAccount,
  getAdminUsers,
  getUserProfile,
  updateAdminUserRole,
  updateUserProfile,
} from '../src/api/users';

// Replace the real API client with a mock during tests.
jest.mock('../src/api/client', () => ({
  apiRequest: jest.fn(),
}));

const mockApiRequest = apiRequest as jest.Mock;

describe('User Profile API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('gets the signed-in user profile', async () => {
    const profile = {
      id: 'user-1',
      username: 'user',
      email: 'user@example.com',
      role: 'USER',
    };

    mockApiRequest.mockResolvedValue(profile);

    const result = await getUserProfile();

    expect(mockApiRequest).toHaveBeenCalledWith(
      '/api/users/me'
    );

    expect(result).toEqual(profile);
  });

  test('updates the signed-in user profile', async () => {
    const updatedProfile = {
      id: 'user-1',
      username: 'new-user',
      email: 'user@example.com',
      role: 'USER',
    };

    mockApiRequest.mockResolvedValue(updatedProfile);

    const result = await updateUserProfile({
      username: 'new-user',
    });

    expect(mockApiRequest).toHaveBeenCalledWith(
      '/api/users/me',
      {
        method: 'PATCH',
        body: JSON.stringify({
          username: 'new-user',
        }),
      }
    );

    expect(result).toEqual(updatedProfile);
  });

  test('deletes the signed-in user account', async () => {
    mockApiRequest.mockResolvedValue(undefined);

    await deleteUserAccount();

    expect(mockApiRequest).toHaveBeenCalledWith(
      '/api/users/me',
      {
        method: 'DELETE',
      }
    );
  });
});

describe('Admin User API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('gets all users for an administrator', async () => {
    const users = [
      {
        id: 'user-1',
        username: 'admin-user',
        email: 'admin@example.com',
        role: 'ADMIN',
      },
      {
        id: 'user-2',
        username: 'regular-user',
        email: 'user@example.com',
        role: 'USER',
      },
    ];

    mockApiRequest.mockResolvedValue(users);

    const result = await getAdminUsers();

    expect(mockApiRequest).toHaveBeenCalledWith(
      '/api/admin/users'
    );

    expect(result).toEqual(users);
  });

  test('updates a user role', async () => {
    const updatedUser = {
      id: 'user-2',
      username: 'regular-user',
      email: 'user@example.com',
      role: 'ADMIN',
    };

    mockApiRequest.mockResolvedValue(updatedUser);

    const result = await updateAdminUserRole(
      'user-2',
      {
        role: 'ADMIN',
      }
    );

    expect(mockApiRequest).toHaveBeenCalledWith(
      '/api/admin/users/user-2/role',
      {
        method: 'PATCH',
        body: JSON.stringify({
          role: 'ADMIN',
        }),
      }
    );

    expect(result).toEqual(updatedUser);
  });
});