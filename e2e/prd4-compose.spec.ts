import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const API_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080';

const TOKEN_KEY = 'app_jwt';

type AuthResponse = {
  token: string;
  user: {
    id: string;
    username: string;
    email: string;
    role: 'USER' | 'ADMIN';
  };
};

test('user adds a title through the real API and database', async ({
  page,
  request,
}) => {
  const tokenResponse = await request.post(
    `${API_URL}/test/token`,
    {
      params: {
        email: 'demo@example.com',
      },
    }
  );

  expect(tokenResponse.status()).toBe(200);

  const auth =
    (await tokenResponse.json()) as AuthResponse;

  await page.addInitScript(
    ({ key, token }) => {
      window.localStorage.setItem(key, token);
    },
    {
      key: TOKEN_KEY,
      token: auth.token,
    }
  );

  await page.goto('/');

  await expect(
    page.getByRole('heading', {
      name: 'My Library',
    })
  ).toBeVisible();

  await page
    .getByRole('button', {
      name: 'Search Titles',
    })
    .click();

  await page
    .getByLabel('Title search')
    .fill('Cowboy');

  await page
    .getByRole('button', {
      name: 'Search',
      exact: true,
    })
    .click();

  await page
    .getByRole('button', {
      name: 'View details for Cowboy Bebop',
    })
    .click();

  await expect(
    page.getByText('26 episodes', { exact: true })
  ).toBeVisible();

  await page
    .getByRole('radio', {
      name: 'Set status to Plan to Watch',
    })
    .click();

  const accessibility = await new AxeBuilder({ page })
    .withTags([
      'wcag2a',
      'wcag2aa',
      'wcag21a',
      'wcag21aa',
    ])
    .analyze();

  const seriousViolations =
    accessibility.violations.filter(
      (violation) =>
        violation.impact === 'serious' ||
        violation.impact === 'critical'
    );

  expect(seriousViolations).toEqual([]);

  await page
    .getByRole('button', {
      name: 'Add to My Library',
    })
    .click();

  await expect(
    page.getByRole('heading', {
      name: 'My Library',
    })
  ).toBeVisible();

  const addedTitleCard = page
    .getByRole('button', {
      name: 'Edit Cowboy Bebop',
    })
    .locator('..');

  await expect(
    addedTitleCard.getByText('Cowboy Bebop')
  ).toBeVisible();

  await expect(
    addedTitleCard.getByText('Plan to Watch')
  ).toBeVisible();
});
