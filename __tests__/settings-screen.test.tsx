import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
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

  test('updates and displays the saved username', async () => {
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

    render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByLabelText('Username').props.value
      ).toBe('old-user');
    });

    expect(
      getUserProfile
    ).toHaveBeenCalledTimes(1);

    const usernameInput =
      screen.getByLabelText('Username');

    await fireEvent.changeText(
      usernameInput,
      'new-user'
    );

    expect(
      screen.getByLabelText('Username').props.value
    ).toBe('new-user');

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Save Profile',
      })
    );

    await waitFor(() => {
      expect(
        updateUserProfile
      ).toHaveBeenCalledWith({
        username: 'new-user',
      });
    });

    expect(
      screen.getByLabelText('Username').props.value
    ).toBe('new-user');
  });

  test('does not show admin settings for a regular user', async () => {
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

    render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByText('Settings')
      ).toBeTruthy();
    });

    expect(
      screen.queryByText('Admin Settings')
    ).toBeNull();

    expect(
      getAdminUsers
    ).not.toHaveBeenCalled();
  });

  test('shows admin settings and loads users for an admin', async () => {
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

    render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await waitFor(() => {
      expect(
        getAdminUsers
      ).toHaveBeenCalledTimes(1);
    });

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
  });

  test('does not allow the current admin to revoke themselves', async () => {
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

    render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByText('Current account')
      ).toBeTruthy();
    });

    expect(
      screen.queryByRole('button', {
        name: 'Revoke admin from admin-user',
      })
    ).toBeNull();

    expect(
      updateAdminUserRole
    ).not.toHaveBeenCalled();
  });

  test('cancels granting admin access', async () => {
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

    render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'Grant admin to regular-user',
        })
      ).toBeTruthy();
    });

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Grant admin to regular-user',
      })
    );

    expect(
      screen.getByText('Grant Admin Access')
    ).toBeTruthy();

    expect(
      screen.getByText(
        'Grant administrator access to regular-user?'
      )
    ).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Cancel',
      })
    );

    expect(
      screen.queryByText('Grant Admin Access')
    ).toBeNull();

    expect(
      updateAdminUserRole
    ).not.toHaveBeenCalled();
  });

  test('confirms granting admin access', async () => {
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

    render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'Grant admin to regular-user',
        })
      ).toBeTruthy();
    });

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Grant admin to regular-user',
      })
    );

    expect(
      screen.getByText('Grant Admin Access')
    ).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Confirm grant admin to regular-user',
      })
    );

    await waitFor(() => {
      expect(
        updateAdminUserRole
      ).toHaveBeenCalledWith(
        'user-2',
        {
          role: 'ADMIN',
        }
      );
    });

    expect(
      screen.queryByText('Grant Admin Access')
    ).toBeNull();

    expect(
      screen.getByRole('button', {
        name: 'Revoke admin from regular-user',
      })
    ).toBeTruthy();
  });

  test('cancels revoking admin access', async () => {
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

    render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'Revoke admin from other-admin',
        })
      ).toBeTruthy();
    });

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Revoke admin from other-admin',
      })
    );

    expect(
      screen.getByText('Revoke Admin Access')
    ).toBeTruthy();

    expect(
      screen.getByText(
        'Revoke administrator access from other-admin?'
      )
    ).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Cancel',
      })
    );

    expect(
      screen.queryByText('Revoke Admin Access')
    ).toBeNull();

    expect(
      updateAdminUserRole
    ).not.toHaveBeenCalled();
  });

  test('confirms revoking admin access', async () => {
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

    render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'Revoke admin from other-admin',
        })
      ).toBeTruthy();
    });

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Revoke admin from other-admin',
      })
    );

    expect(
      screen.getByText('Revoke Admin Access')
    ).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Confirm revoke admin from other-admin',
      })
    );

    await waitFor(() => {
      expect(
        updateAdminUserRole
      ).toHaveBeenCalledWith(
        'admin-2',
        {
          role: 'USER',
        }
      );
    });

    expect(
      screen.queryByText('Revoke Admin Access')
    ).toBeNull();

    expect(
      screen.getByRole('button', {
        name: 'Grant admin to other-admin',
      })
    ).toBeTruthy();
  });

  test('cancels logging out', async () => {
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

    render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'Log Out',
        })
      ).toBeTruthy();
    });

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Log Out',
      })
    );

    expect(
      screen.getByText(
        'Are you sure you want to log out?'
      )
    ).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Cancel',
      })
    );

    expect(
      screen.queryByText(
        'Are you sure you want to log out?'
      )
    ).toBeNull();

    expect(
      mockSignedOut
    ).not.toHaveBeenCalled();
  });

  test('confirms logging out', async () => {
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

    render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'Log Out',
        })
      ).toBeTruthy();
    });

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Log Out',
      })
    );

    expect(
      screen.getByText(
        'Are you sure you want to log out?'
      )
    ).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Confirm log out',
      })
    );

    expect(
      mockSignedOut
    ).toHaveBeenCalledTimes(1);
  });

  test('cancels deleting the account', async () => {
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

    render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'Delete Account',
        })
      ).toBeTruthy();
    });

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Delete Account',
      })
    );

    expect(
      screen.getByText(
        'Are you sure you want to permanently delete your account and library data?'
      )
    ).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Cancel',
      })
    );

    expect(
      screen.queryByText(
        'Are you sure you want to permanently delete your account and library data?'
      )
    ).toBeNull();

    expect(
      deleteUserAccount
    ).not.toHaveBeenCalled();

    expect(
      mockSignedOut
    ).not.toHaveBeenCalled();
  });

  test('confirms deleting the account', async () => {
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

    render(
      <SettingsScreen
        onBack={mockBack}
        onSignedOut={mockSignedOut}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'Delete Account',
        })
      ).toBeTruthy();
    });

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Delete Account',
      })
    );

    expect(
      screen.getByText(
        'Are you sure you want to permanently delete your account and library data?'
      )
    ).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Confirm delete account',
      })
    );

    await waitFor(() => {
      expect(
        deleteUserAccount
      ).toHaveBeenCalledTimes(1);
    });

    expect(
      mockSignedOut
    ).toHaveBeenCalledTimes(1);
  });
});