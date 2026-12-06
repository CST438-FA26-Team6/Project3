import React from 'react';
import {
  fireEvent,
  render,
  screen,
} from '@testing-library/react-native';

import SettingsScreen from '../src/screens/SettingsScreen';
import {
  deleteUserAccount,
  getAdminUsers,
  getUserProfile,
  updateAdminUserRole,
  updateUserProfile,
} from '../src/api/users';

jest.mock('../src/api/users', () => ({
  getUserProfile: jest.fn(),
  updateUserProfile: jest.fn(),
  deleteUserAccount: jest.fn(),
  getAdminUsers: jest.fn(),
  updateAdminUserRole: jest.fn(),
}));

describe('Settings Screen', () => {
  const mockBack = jest.fn();
  const mockSignedOut = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('updates the user profile', async () => {
    (
      getUserProfile as jest.MockedFunction<
        typeof getUserProfile
      >
    ).mockResolvedValue({
      id: 'user-1',
      username: 'old-user',
      email: 'user@example.com',
      role: 'USER',
    });

    (
      updateUserProfile as jest.MockedFunction<
        typeof updateUserProfile
      >
    ).mockResolvedValue({
      id: 'user-1',
      username: 'new-user',
      email: 'user@example.com',
      role: 'USER',
    });

    await render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    const usernameInput =
      screen.getByLabelText('Username');

    expect(
      usernameInput.props.value
    ).toBe('old-user');

    await fireEvent.changeText(
      usernameInput,
      'new-user'
    );

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Save Profile',
      })
    );

    expect(
      updateUserProfile
    ).toHaveBeenCalledWith({
      username: 'new-user',
    });
  });

  test('does not show admin settings for a regular user', async () => {
    const mockManageTitles = jest.fn();

    (
      getUserProfile as jest.MockedFunction<
        typeof getUserProfile
      >
    ).mockResolvedValue({
      id: 'user-1',
      username: 'regular-user',
      email: 'user@example.com',
      role: 'USER',
    });

    await render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
        onManageTitles={mockManageTitles}
      />
    );

    expect(
      screen.queryByText('Admin Settings')
    ).toBeNull();

    expect(
      screen.queryByRole('button', {
        name: 'Manage title records',
      })
    ).toBeNull();

    expect(
      getAdminUsers
    ).not.toHaveBeenCalled();
  });

  test('shows admin settings for an admin', async () => {
    const mockManageTitles = jest.fn();

    (
      getUserProfile as jest.MockedFunction<
        typeof getUserProfile
      >
    ).mockResolvedValue({
      id: 'admin-1',
      username: 'admin-user',
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    (
      getAdminUsers as jest.MockedFunction<
        typeof getAdminUsers
      >
    ).mockResolvedValue([
      {
        id: 'admin-1',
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
    ]);

    await render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
        onManageTitles={mockManageTitles}
      />
    );

    expect(
      screen.getByText('Admin Settings')
    ).toBeTruthy();

    expect(
      screen.getByText('regular-user')
    ).toBeTruthy();

    expect(
      screen.getByRole('button', {
        name: 'Grant admin to regular-user',
      })
    ).toBeTruthy();

    fireEvent.press(
      screen.getByRole('button', {
        name: 'Manage title records',
      })
    );

    expect(mockManageTitles).toHaveBeenCalledTimes(1);
  });

  test('does not allow an admin to revoke their own role', async () => {
    (
      getUserProfile as jest.MockedFunction<
        typeof getUserProfile
      >
    ).mockResolvedValue({
      id: 'admin-1',
      username: 'admin-user',
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    (
      getAdminUsers as jest.MockedFunction<
        typeof getAdminUsers
      >
    ).mockResolvedValue([
      {
        id: 'admin-1',
        username: 'admin-user',
        email: 'admin@example.com',
        role: 'ADMIN',
      },
    ]);

    await render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    expect(
      screen.getByText('Current account')
    ).toBeTruthy();

    expect(
      screen.queryByRole('button', {
        name: 'Revoke admin from admin-user',
      })
    ).toBeNull();
  });

  test('allows an admin to grant another user admin access', async () => {
    (
      getUserProfile as jest.MockedFunction<
        typeof getUserProfile
      >
    ).mockResolvedValue({
      id: 'admin-1',
      username: 'admin-user',
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    (
      getAdminUsers as jest.MockedFunction<
        typeof getAdminUsers
      >
    ).mockResolvedValue([
      {
        id: 'user-2',
        username: 'regular-user',
        email: 'user@example.com',
        role: 'USER',
      },
    ]);

    (
      updateAdminUserRole as jest.MockedFunction<
        typeof updateAdminUserRole
      >
    ).mockResolvedValue({
      id: 'user-2',
      username: 'regular-user',
      email: 'user@example.com',
      role: 'ADMIN',
    });

    await render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Grant admin to regular-user',
      })
    );

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Confirm grant admin to regular-user',
      })
    );

    expect(
      updateAdminUserRole
    ).toHaveBeenCalledWith(
      'user-2',
      {
        role: 'ADMIN',
      }
    );
  });

  test('allows an admin to revoke another admin', async () => {
    (
      getUserProfile as jest.MockedFunction<
        typeof getUserProfile
      >
    ).mockResolvedValue({
      id: 'admin-1',
      username: 'admin-user',
      email: 'admin@example.com',
      role: 'ADMIN',
    });

    (
      getAdminUsers as jest.MockedFunction<
        typeof getAdminUsers
      >
    ).mockResolvedValue([
      {
        id: 'admin-2',
        username: 'other-admin',
        email: 'other@example.com',
        role: 'ADMIN',
      },
    ]);

    (
      updateAdminUserRole as jest.MockedFunction<
        typeof updateAdminUserRole
      >
    ).mockResolvedValue({
      id: 'admin-2',
      username: 'other-admin',
      email: 'other@example.com',
      role: 'USER',
    });

    await render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Revoke admin from other-admin',
      })
    );

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Confirm revoke admin from other-admin',
      })
    );

    expect(
      updateAdminUserRole
    ).toHaveBeenCalledWith(
      'admin-2',
      {
        role: 'USER',
      }
    );
  });

  test('deletes the user account', async () => {
    (
      getUserProfile as jest.MockedFunction<
        typeof getUserProfile
      >
    ).mockResolvedValue({
      id: 'user-1',
      username: 'regular-user',
      email: 'user@example.com',
      role: 'USER',
    });

    (
      deleteUserAccount as jest.MockedFunction<
        typeof deleteUserAccount
      >
    ).mockResolvedValue(undefined);

    await render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Delete Account',
      })
    );

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Confirm delete account',
      })
    );

    expect(
      deleteUserAccount
    ).toHaveBeenCalledTimes(1);

    expect(
      mockSignedOut
    ).toHaveBeenCalledTimes(1);
  });
});
