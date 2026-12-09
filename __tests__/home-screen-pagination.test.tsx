import React from 'react';
import {
  fireEvent,
  render,
  screen,
} from '@testing-library/react-native';

import HomeScreen from '../src/screens/HomeScreen';

const entry = {
  id: 9,
  title: 'Cowboy Bebop',
  mediaType: 'ANIME' as const,
  status: 'WATCHING' as const,
  progress: 0,
  total: 26,
  rating: null,
};

describe('Home Screen pagination', () => {
  test('shows page information and loads the next page', async () => {
    const onPreviousPage = jest.fn();
    const onNextPage = jest.fn();

    await render(
      <HomeScreen
        entries={[entry]}
        page={0}
        totalPages={2}
        totalEntries={6}
        hasPreviousPage={false}
        hasNextPage={true}
        onPreviousPage={onPreviousPage}
        onNextPage={onNextPage}
      />
    );

    expect(screen.getByText('6 titles')).toBeTruthy();
    expect(screen.getByText('Page 1 of 2')).toBeTruthy();
    expect(
      screen.getByRole('button', {
        name: 'Previous library page',
      }).props.accessibilityState.disabled
    ).toBe(true);

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Next library page',
      })
    );

    expect(onNextPage).toHaveBeenCalledTimes(1);
    expect(onPreviousPage).not.toHaveBeenCalled();
  });
});
