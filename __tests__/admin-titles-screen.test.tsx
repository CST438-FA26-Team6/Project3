import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

import AdminTitlesScreen from '../src/screens/AdminTitlesScreen';
import {
  deleteTitle,
  searchTitles,
  updateTitle,
} from '../src/api/titles';
import { getUserProfile } from '../src/api/users';

jest.mock('../src/api/titles', () => ({
  searchTitles: jest.fn(),
  updateTitle: jest.fn(),
  deleteTitle: jest.fn(),
}));

jest.mock('../src/api/users', () => ({
  getUserProfile: jest.fn(),
}));

const cowboyBebop = {
  id: 5,
  title: 'Cowboy Bebop',
  mediaType: 'ANIME' as const,
  total: 26,
};

describe('Admin Title Management Screen', () => {
  const mockBack = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (getUserProfile as jest.Mock).mockResolvedValue({
      id: 'admin-1',
      username: 'admin-user',
      email: 'admin@example.com',
      role: 'ADMIN',
    });
    (searchTitles as jest.Mock).mockResolvedValue([cowboyBebop]);
  });

  async function searchForCowboy() {
    await render(<AdminTitlesScreen onBack={mockBack} />);

    await waitFor(() => {
      expect(screen.getByText('Admin Title Management')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByLabelText('Admin title search'),
      'Cowboy'
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Search' })
    );

    await waitFor(() => {
      expect(screen.getByText('Cowboy Bebop')).toBeTruthy();
    });
  }

  test('does not expose title management to a regular user', async () => {
    (getUserProfile as jest.Mock).mockResolvedValue({
      id: 'user-1',
      username: 'regular-user',
      email: 'user@example.com',
      role: 'USER',
    });

    await render(<AdminTitlesScreen onBack={mockBack} />);

    await waitFor(() => {
      expect(screen.getByText('Admin access required')).toBeTruthy();
    });

    expect(screen.queryByLabelText('Admin title search')).toBeNull();
    expect(searchTitles).not.toHaveBeenCalled();
  });

  test('searches for titles available for management', async () => {
    await searchForCowboy();

    expect(searchTitles).toHaveBeenCalledWith('Cowboy', 'ALL');
    expect(
      screen.getByRole('button', { name: 'Edit Cowboy Bebop' })
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Delete Cowboy Bebop' })
    ).toBeTruthy();
  });

  test('updates a title and refreshes the displayed record', async () => {
    (updateTitle as jest.Mock).mockResolvedValue({
      ...cowboyBebop,
      title: 'Cowboy Bebop Remastered',
    });
    await searchForCowboy();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Edit Cowboy Bebop' })
    );
    await fireEvent.changeText(
      screen.getByLabelText('Title name'),
      'Cowboy Bebop Remastered'
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Save title' })
    );

    await waitFor(() => {
      expect(updateTitle).toHaveBeenCalledWith(5, {
        title: 'Cowboy Bebop Remastered',
        mediaType: 'ANIME',
        total: 26,
      });
    });
    expect(screen.getByText('Cowboy Bebop Remastered')).toBeTruthy();
  });

  test('deletes a title only after confirmation', async () => {
    (deleteTitle as jest.Mock).mockResolvedValue(undefined);
    await searchForCowboy();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Delete Cowboy Bebop' })
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Confirm delete Cowboy Bebop' })
    );

    await waitFor(() => {
      expect(deleteTitle).toHaveBeenCalledWith(5);
    });
    expect(screen.queryByText('Cowboy Bebop')).toBeNull();
  });

  test('shows a 403 error without changing the displayed title', async () => {
    (updateTitle as jest.Mock).mockRejectedValue(
      new Error('API request failed with status 403')
    );
    await searchForCowboy();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Edit Cowboy Bebop' })
    );
    await fireEvent.changeText(
      screen.getByLabelText('Title name'),
      'Unauthorized change'
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Save title' })
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'You do not have permission to manage titles.'
      );
    });
    expect(screen.getByText('Cowboy Bebop')).toBeTruthy();
  });
});
