import React from 'react';
import {
  render,
  screen,
  userEvent,
  waitFor,
} from '@testing-library/react-native';

import SearchScreen from '../src/screens/SearchScreen';

const mockSearchTitles = jest.fn();

jest.mock('../src/api/titles', () => ({
  searchTitles: (...args: unknown[]) => mockSearchTitles(...args),
}));

describe('Search Screen title selection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSearchTitles.mockResolvedValue([
      {
        id: 5,
        title: 'Cowboy Bebop',
        mediaType: 'ANIME',
        total: 26,
      },
    ]);
  });

  test('opens details for a selected search result', async () => {
    const onSelectTitle = jest.fn();

    await render(<SearchScreen onSelectTitle={onSelectTitle} />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Title search'), 'Cowboy');
    await user.press(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'View details for Cowboy Bebop',
        })
      ).toBeTruthy();
    });

    await user.press(
      screen.getByRole('button', {
        name: 'View details for Cowboy Bebop',
      })
    );

    expect(onSelectTitle).toHaveBeenCalledWith({
      id: 5,
      title: 'Cowboy Bebop',
      mediaType: 'ANIME',
      total: 26,
    });
  });
});
