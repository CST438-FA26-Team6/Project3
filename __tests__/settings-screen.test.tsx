import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import SettingsScreen from '../src/screens/SettingsScreen';
import {
  getUserProfile,
  updateUserProfile,
} from '../src/api/users';

jest.mock('../src/api/users', () => ({
  getUserProfile: jest.fn(),
  updateUserProfile: jest.fn(),
  deleteUserAccount: jest.fn(),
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
        screen.getByText('Settings')
      ).toBeTruthy();

      expect(
        screen.getByLabelText('Username').props.value
      ).toBe('old-user');

      expect(
        getUserProfile
      ).toHaveBeenCalledTimes(1);
    });

    const usernameInput =
      screen.getByLabelText('Username');

    fireEvent.changeText(
      usernameInput,
      'new-user'
    );

    await waitFor(() => {
      expect(
        screen.getByLabelText('Username').props.value
      ).toBe('new-user');
    });

    fireEvent.press(
      screen.getByRole('button', {
        name: 'Save Profile',
      })
    );

    await waitFor(() => {
      expect(
        updateUserProfile
      ).toHaveBeenCalledTimes(1);

      expect(
        updateUserProfile
      ).toHaveBeenCalledWith({
        username: 'new-user',
      });

      expect(
        screen.getByLabelText('Username').props.value
      ).toBe('new-user');
    });
  });
});