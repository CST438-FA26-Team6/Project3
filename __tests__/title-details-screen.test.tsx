import React from 'react';
import {
  render,
  screen,
  userEvent,
  waitFor,
} from '@testing-library/react-native';

import TitleDetailsScreen from '../src/screens/TitleDetailsScreen';
import type { TitleSearchResult } from '../src/types/title';

const anime: TitleSearchResult = {
  id: 5,
  title: 'Cowboy Bebop',
  mediaType: 'ANIME',
  total: 26,
};

const manga: TitleSearchResult = {
  id: 6,
  title: 'Berserk',
  mediaType: 'MANGA',
  total: 42,
};

describe('Title Details Screen', () => {
  const mockBack = jest.fn();
  const mockAdd = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockAdd.mockResolvedValue(undefined);
  });

  test('displays anime details and anime tracking statuses', async () => {
    await render(
      <TitleDetailsScreen
        title={anime}
        onBack={mockBack}
        onAdd={mockAdd}
      />
    );

    expect(screen.getByText('Cowboy Bebop')).toBeTruthy();
    expect(screen.getByText('Anime')).toBeTruthy();
    expect(screen.getByText('26 episodes')).toBeTruthy();
    expect(
      screen.getByRole('radio', { name: 'Set status to Watching' })
        .props.accessibilityState.checked
    ).toBe(true);
    expect(
      screen.queryByRole('radio', { name: 'Set status to Reading' })
    ).toBeNull();
  });

  test('displays manga details and manga tracking statuses', async () => {
    await render(
      <TitleDetailsScreen
        title={manga}
        onBack={mockBack}
        onAdd={mockAdd}
      />
    );

    expect(screen.getByText('Berserk')).toBeTruthy();
    expect(screen.getByText('Manga')).toBeTruthy();
    expect(screen.getByText('42 chapters')).toBeTruthy();
    expect(
      screen.getByRole('radio', { name: 'Set status to Reading' })
        .props.accessibilityState.checked
    ).toBe(true);
  });

  test('adds the title with the selected status', async () => {
    await render(
      <TitleDetailsScreen
        title={anime}
        onBack={mockBack}
        onAdd={mockAdd}
      />
    );
    const user = userEvent.setup();

    await user.press(
      screen.getByRole('radio', {
        name: 'Set status to Plan to Watch',
      })
    );
    await user.press(
      screen.getByRole('button', { name: 'Add to My Library' })
    );

    await waitFor(() => {
      expect(mockAdd).toHaveBeenCalledWith('PLAN_TO_WATCH');
    });
  });

  test('shows a useful duplicate-title error', async () => {
    mockAdd.mockRejectedValue(
      new Error('API request failed with status 409')
    );

    await render(
      <TitleDetailsScreen
        title={anime}
        onBack={mockBack}
        onAdd={mockAdd}
      />
    );
    const user = userEvent.setup();

    await user.press(
      screen.getByRole('button', { name: 'Add to My Library' })
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'This title is already in your library.'
      );
    });
  });
});
