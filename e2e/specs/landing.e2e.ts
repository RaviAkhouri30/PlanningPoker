import { expect, test } from '../fixtures/test';

/** The landing page's demo videos and the join-by-code form. */
test.describe('Landing', () => {
  test('should show the demo videos as posters, with no accessibility violations', async ({
    landing,
    page,
    axe,
  }) => {
    const hosts = new Set<string>();
    page.on('request', (request) => hosts.add(new URL(request.url()).hostname));
    await landing.open();

    await landing.watchSection.scrollIntoViewIfNeeded();

    await expect(landing.playTour).toBeVisible();
    await expect(landing.watchSection.locator('iframe')).toHaveCount(0);
    expect([...hosts]).toEqual(['localhost']);
    expect((await axe().include('#watch').analyze()).violations).toEqual([]);
  });

  test('should play the tour in the page when play is pressed', async ({ landing, page }) => {
    // The player itself is YouTube's: the test checks the frame, not the network.
    await page.route('https://www.youtube-nocookie.com/**', (route) => route.abort());
    await landing.open();

    await landing.playTour.click();

    await expect(landing.watchSection.locator('iframe')).toHaveAttribute(
      'src',
      /youtube-nocookie\.com\/embed\/BEigPMPvfuw/,
    );
  });

  test('should say no room has a code that no room could have', async ({ landing, page }) => {
    await landing.open();
    await landing.codeField.fill('ZZZZ-0000');
    await page
      .getByRole('checkbox', { name: /accept the Terms/ })
      .first()
      .check();

    await landing.joinButton.click();

    await expect(landing.codeError).toHaveText('No room has that code. Check it and try again.');
  });
});
