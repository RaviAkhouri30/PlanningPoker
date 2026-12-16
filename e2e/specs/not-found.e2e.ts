import { expect, test } from '../fixtures/test';
import { NotFoundPage } from '../pages/not-found.page';

/** An unknown address says so, instead of showing the home page under a wrong link. */
test.describe('Not found', () => {
  test('should say the page was not found, mark it noindex and lead home', async ({
    page,
    axe,
  }) => {
    const notFound = new NotFoundPage(page);

    await notFound.open();

    await expect(notFound.heading).toBeVisible();
    await expect(page).toHaveTitle('PlanningPoker — Page not found');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    expect((await axe().analyze()).violations).toEqual([]);
    await notFound.homeLink.click();
    await expect(page).toHaveURL(/\/$/);
  });
});
