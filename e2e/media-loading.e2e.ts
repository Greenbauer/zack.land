import { expect as expectNow, Page, test } from '@playwright/test';

import { CHAPTERS } from '../components/Home/chapters';

// What the story downloads, opened at a portfolio post by its link
// (/#smart-bed), and when: under the dark screen no post's pictures, then
// each at its tile's size; a silent loop only once its post is shown
// (components/Media.tsx, PostCollage.tsx). Against a built site:
// `npx playwright test`.

// Smart Bed's post, the first of Miscellaneous's (the opening is post 0).
const BED = CHAPTERS.findIndex(({ id }) => id === 'smart-bed') + 1;
const collage = (page: Page, k: number) =>
  page.locator('[data-post]').nth(k).locator('.collage');

// A software-drawn runner can take many seconds over a frame.
const expect = expectNow.configure({ timeout: 30_000 });

// The page's pictures and loops, each with when it was asked for and
// whether the page was in yet (data-page-in) then, both read in the page.
async function openWatched(page: Page, route: string) {
  await page.addInitScript(() => {
    new MutationObserver(() => {
      const html = document.documentElement;
      if (html?.hasAttribute('data-page-in'))
        (window as { pageInAt?: number }).pageInAt ??= performance.now();
    }).observe(document, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-page-in'],
    });
  });
  await page.goto(route);
  await page.waitForFunction(
    () => document.documentElement.hasAttribute('data-page-in'),
    null,
    { timeout: 60_000 },
  );
  return () =>
    page.evaluate(() => {
      const pageInAt = (window as { pageInAt?: number }).pageInAt!;
      return performance
        .getEntriesByType('resource')
        .map(({ name, startTime }) => ({
          url: name,
          afterPageIn: startTime >= pageInAt,
        }));
    });
}

// Waits until the post opened's tiles have come in and the pager takes a
// turn (it lets the page's first card arriving count as one).
async function firstAtRest(page: Page) {
  await page.waitForFunction((k) => {
    const tiles = [
      ...document
        .querySelectorAll('[data-post]')
        [k]!.querySelector('.collage')!
        .querySelectorAll('.collage-tile'),
    ];
    return (
      tiles.length > 0 &&
      tiles.every(
        (tile) =>
          tile.closest('[data-shown]') && tile.getAnimations().length === 0,
      )
    );
  }, BED);
  await page.waitForTimeout(1500);
}

// Turns the page one post down and waits for post `k`'s tiles to come in.
async function turnTo(page: Page, k: number) {
  await page.evaluate(() =>
    dispatchEvent(new CustomEvent('page-glide', { detail: 1 })),
  );
  await expect(collage(page, k)).toHaveAttribute('data-shown', '');
  await page.waitForTimeout(1500);
}

test.describe("a post's pictures and loops", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });

  // The post a link opens the story at loads its pictures at once and
  // first; every other post draws its own only once the page is in, so they
  // don't download under the dark screen alongside the scene's files.
  test('under the dark screen, only the post opened loads its pictures', async ({
    page,
  }) => {
    const requests = await openWatched(page, '/#smart-bed');
    // The rest follow once the page is in, before they are paged to.
    await expect
      .poll(async () =>
        (await requests()).filter(({ url }) => url.includes('shofar')),
      )
      .not.toHaveLength(0);
    const early = (await requests()).filter(
      ({ url, afterPageIn }) => url.includes('/_next/image') && !afterPageIn,
    );
    expect(early.length).toBeGreaterThan(0);
    for (const { url } of early) expect(url).toContain('bed-');
  });

  test("each picture is fetched at its tile's size", async ({ page }) => {
    await openWatched(page, '/#smart-bed');
    await firstAtRest(page);
    const pictures = collage(page, BED).locator('img');
    await expect(pictures).toHaveCount(4);
    for (const picture of await pictures.all()) {
      const { sizes, shown, fetched } = await picture.evaluate(
        (img: HTMLImageElement) => ({
          sizes: img.sizes,
          shown: img.closest('.collage-tile')!.getBoundingClientRect().width,
          fetched: Number(new URL(img.currentSrc).searchParams.get('w')),
        }),
      );
      // The widest the tile has been: its first layout can be a passing,
      // wider one (Media's useSizes).
      expect(parseFloat(sizes)).toBeGreaterThanOrEqual(Math.round(shown));
      // At 2x: a copy at least twice the tile's width, never the widest.
      expect(fetched).toBeGreaterThanOrEqual(shown * 2);
      expect(fetched).toBeLessThan(1920);
    }
  });

  test('a silent loop loads only its poster until its post is shown', async ({
    page,
  }) => {
    // Every request for the loop, counted as it is sent: the browser adds a
    // streamed video to its resource timing only once the download ends, so
    // a slow runner could see it playing with no entry yet. (Only the check
    // after the post shows uses it: WebKit asks for a little of the video
    // early, whatever preload says, though no download completes.)
    const sent: string[] = [];
    page.on('request', (request) => {
      if (request.url().endsWith('/gears.mp4')) sent.push(request.url());
    });
    const requests = await openWatched(page, '/#smart-bed');
    const loop = page.locator('video[src$="gears.mp4"]');
    await expect(loop).toHaveAttribute('preload', 'none');
    await expect(loop).toHaveAttribute('poster', '/miscellaneous/gears.jpg');
    expect(
      await loop.evaluate((video: HTMLVideoElement) => video.autoplay),
    ).toBe(false);
    await firstAtRest(page);
    const loads = async () =>
      (await requests()).filter(({ url }) => url.endsWith('/gears.mp4'));
    expect(await loads()).toHaveLength(0);
    expect(await loop.evaluate((video: HTMLVideoElement) => video.paused)).toBe(
      true,
    );

    // Two posts on, to Buoyancy Sorting Robot's.
    await turnTo(page, BED + 1);
    await turnTo(page, BED + 2);
    await expect
      .poll(() => loop.evaluate((video: HTMLVideoElement) => !video.paused))
      .toBe(true);
    expect(sent.length).toBeGreaterThan(0);

    // It holds still once its post has gone.
    await turnTo(page, BED + 3);
    await expect
      .poll(() => loop.evaluate((video: HTMLVideoElement) => video.paused))
      .toBe(true);
  });

  // The dark screen lets the pointer through as the camera starts out of
  // the mouth (data-intro), seconds before the page is in: a post turned to
  // then has no pictures drawn yet, and must still come in once they are.
  test('a post turned to before the page is in still comes in', async ({
    page,
  }) => {
    await page.goto('/#smart-bed');
    await page.waitForFunction(
      () => document.documentElement.hasAttribute('data-intro'),
      null,
      { timeout: 60_000, polling: 50 },
    );
    const flies = await page.evaluate(
      () => !document.documentElement.hasAttribute('data-page-in'),
    );
    // Where the scene is drawn in software the intro doesn't fly: the page
    // is in as the dark screen fades, and there is no such moment.
    test.skip(!flies, 'the intro did not fly');
    await page.evaluate(() =>
      dispatchEvent(new CustomEvent('page-glide', { detail: 1 })),
    );
    const post = collage(page, BED + 1);
    await expect(post).toHaveAttribute('data-shown', '');
    for (const tile of await post.locator('.collage-tile').all()) {
      await expect(tile.locator('img')).toHaveCount(1);
      await expect(tile).toHaveCSS('opacity', '1');
    }
  });
});
