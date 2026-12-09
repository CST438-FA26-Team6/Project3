import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('signed-in user adds a title to My Library', async ({ page }) => {
  await page.route('**/auth/login', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      status: 200,
      body: JSON.stringify({
        token: 'playwright-app-jwt',
        user: {
          id: '00000000-0000-0000-0000-000000000001',
          username: 'demo',
          email: 'demo@example.com',
          role: 'USER',
        },
      }),
    });
  });

  await page.route('**/api/titles?**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      status: 200,
      body: JSON.stringify([
        {
          id: 5,
          title: 'Cowboy Bebop',
          mediaType: 'ANIME',
          total: 26,
        },
      ]),
    });
  });

  const addedEntry = {
    id: 99,
    titleId: 5,
    title: 'Cowboy Bebop',
    mediaType: 'ANIME',
    status: 'PLAN_TO_WATCH',
    progress: 0,
    total: 26,
    rating: null,
  };
  let libraryEntries: typeof addedEntry[] = [];

  await page.route('**/api/library**', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        contentType: 'application/json',
        status: 200,
        body: JSON.stringify({
          content: libraryEntries,
          page: 0,
          size: 5,
          totalElements: libraryEntries.length,
          totalPages: libraryEntries.length === 0 ? 0 : 1,
          first: true,
          last: true,
        }),
      });
      return;
    }

    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({
      titleId: 5,
      status: 'PLAN_TO_WATCH',
    });

    libraryEntries = [addedEntry];

    await route.fulfill({
      contentType: 'application/json',
      status: 201,
      body: JSON.stringify(addedEntry),
    });
  });

  await page.goto('/');

  await page.getByLabel('Username', { exact: true }).fill('demo');
  await page.getByLabel('Password', { exact: true }).fill('demo-password');
  await page
    .getByRole('button', { name: 'Sign in with username and password' })
    .click();

  await expect(page.getByRole('heading', { name: 'My Library' })).toBeVisible();
  await page.getByRole('button', { name: 'Search Titles' }).click();

  await page.getByLabel('Title search').fill('Cowboy');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page
    .getByRole('button', { name: 'View details for Cowboy Bebop' })
    .click();

  await expect(page.getByText('26 episodes')).toBeVisible();
  await page
    .getByRole('radio', { name: 'Set status to Plan to Watch' })
    .click();

  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);

  await page.getByRole('button', { name: 'Add to My Library' }).click();

  await expect(page.getByRole('heading', { name: 'My Library' })).toBeVisible();
  const addedTitleCard = page
    .getByRole('button', { name: 'Edit Cowboy Bebop' })
    .locator('..');

  await expect(addedTitleCard.getByText('Cowboy Bebop')).toBeVisible();
  await expect(addedTitleCard.getByText('Plan to Watch')).toBeVisible();
});
