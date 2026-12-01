import { Page, test } from '@playwright/test';

import { CHAPTERS } from '../components/Home/chapters';
import {
  atRest,
  BED,
  collage,
  expect,
  RADIUS,
  SIZES,
  tilesOf,
  turnTo,
} from './mediaGrid';

// A post's images as the page shows them: one still block, rounded only at
// its outer corners, that no hover resizes, and that still comes in tile by
// tile, melting or, with no GPU, sliding. (Where the tiles go is
// collageLayout.test.ts; this is what the styles do with it.) Against a built
// site: `npx playwright test`.

for (const { name, width, height } of SIZES)
  test.describe(name, () => {
    test.use({ viewport: { width, height } });

    test('rounds only the outer corners', async ({ page }) => {
      await atRest(page);
      const corners = (await tilesOf(page)).flatMap((tile) => tile.corners);
      expect(corners.filter(([, isOuter]) => isOuter)).toHaveLength(4);
      for (const [radius, isOuter] of corners)
        expect(radius).toBe(isOuter ? RADIUS : '0px');
    });

    test('holds still at rest', async ({ page }) => {
      await atRest(page);
      const first = (await tilesOf(page)).map((tile) => tile.box);
      // Longer than a beat would need to show: any bounce moves them.
      for (let k = 0; k < 10; k++) {
        await page.waitForTimeout(200);
        expect((await tilesOf(page)).map((tile) => tile.box)).toEqual(first);
      }
    });
  });

// A phone that loads slowly is already in (data-page-in) when the footer's
// scroll arrow comes, and the footer used to fade its text out first, shrinking
// only after the images had come to rest: they then jumped bigger and lower.
// The site's scripts held back make the load slow; with reduced motion the
// images only fade in, so they rest well inside the old fade. Where they are
// is read every frame from the page's first, not from when a wait here first
// sees them at rest: they also came to rest a frame or two before the tiles
// took their box's new size as the footer shrank, and a wait that looked
// after that jump missed it.
test.describe('a phone loading slowly', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });

  test('its images hold still once at rest', async ({ page }) => {
    await page.addInitScript((k) => {
      // Smart Bed's first four tiles' boxes, each frame they are at rest (as
      // atRest has it).
      const seen: string[] = [];
      Object.assign(window, { seen });
      const step = () => {
        const tiles = [
          ...(document
            .querySelectorAll('[data-post]')
            [k]?.querySelectorAll<HTMLElement>('.collage-tile') ?? []),
        ].slice(0, 4);
        if (
          tiles.length === 4 &&
          tiles.every(
            (tile) =>
              tile.closest('[data-shown]') &&
              tile.getAnimations().length === 0 &&
              getComputedStyle(tile).visibility === 'visible' &&
              getComputedStyle(tile).opacity === '1' &&
              getComputedStyle(tile).transform === 'none',
          )
        )
          seen.push(
            JSON.stringify(
              tiles.map((tile) => {
                const { left, top, width, height } =
                  tile.getBoundingClientRect();
                return [left, top, width, height];
              }),
            ),
          );
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, BED);
    await page.route('**/_next/static/chunks/**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });
    await atRest(page);
    await page.waitForTimeout(2000);
    const seen = await page.evaluate(
      () => (window as unknown as { seen: string[] }).seen,
    );
    expect(seen.length).toBeGreaterThan(1);
    expect(new Set(seen).size).toBe(1);
  });
});

// Coming back to the story at a post from the menu, the footer's arrow fading
// in put off its shrinking until the images had come to rest (as on a slow
// load, above).
test.describe('a phone coming back to a page', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });

  test('its images hold still once at rest', async ({ page }) => {
    await atRest(page);
    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    await menu.click();
    await page.locator('.mobile-menu a', { hasText: 'Contact' }).click();
    await expect(page).toHaveURL(/contact/);
    await menu.click();
    await page.locator('.mobile-menu button', { hasText: 'Portfolio' }).click();
    await page.locator('.mobile-menu a', { hasText: 'Smart Bed' }).click();
    await page.waitForURL('**/#smart-bed');
    await atRest(page, false);
    const first = (await tilesOf(page)).map((tile) => tile.box);
    for (let k = 0; k < 10; k++) {
      await page.waitForTimeout(200);
      expect((await tilesOf(page)).map((tile) => tile.box)).toEqual(first);
    }
  });
});

test.describe('at rest', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  // The canvas lying over a resting tile hid the bend, froze a loop and covered
  // a video.
  test('nothing lies over the tiles', async ({ page }) => {
    await atRest(page);
    await expect(page.locator('canvas.fixed')).toBeHidden();
  });
});

test.describe('under a mouse', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('a tile keeps its size and the picture bends', async ({ page }) => {
    await atRest(page);
    const before = (await tilesOf(page)).map((tile) => tile.box);
    const [x, y, w, h] = before[0]!;
    await page.mouse.move(x! + w! / 4, y! + h! / 2);
    await page.mouse.move(x! + w! / 2, y! + h! / 2, { steps: 8 });
    // Laid over the picture once the trail reaches it; it hides again as the
    // trail fades, and a software-drawn runner can be seconds behind.
    await expect(page.locator('[data-media-bend]').first()).toBeAttached({
      timeout: 30_000,
    });
    await page.waitForTimeout(500);
    const after = await tilesOf(page);
    expect(after.map((tile) => tile.box)).toEqual(before);
    for (const { scale } of after) expect(scale).toBe('none');
  });
});

test.describe('every kind of media', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  // One test each: together, two page turns and three bends ran a
  // software-drawn WebKit to the edge of its 90 seconds.
  const KINDS = [
    ['YouTube thumbnail', 'button'],
    ['silent loop', 'video'],
    ['photo', 'img'],
  ] as const;
  KINDS.forEach(([kind, element], k) =>
    test(`a ${kind} bends`, async ({ page }) => {
      await atRest(page);
      // Two posts on, to Buoyancy Sorting Robot's.
      for (const post of [1, 2]) await turnTo(page, BED + post);
      const tiles = collage(page, BED + 2).locator('.collage-tile');
      await expect(tiles).toHaveCount(3);
      const tile = tiles.nth(k);
      await expect(tile.locator(element).first()).toBeVisible();
      const box = (await tile.boundingBox())!;
      await page.mouse.move(box.x + 20, box.y + 20);
      await page.mouse.move(box.x + box.width / 2, box.y + 30, { steps: 6 });
      await expect(tile.locator('[data-media-bend]')).toBeAttached({
        timeout: 30_000,
      });
    }),
  );

  // Zach, Nov 3: everything behind a video blurs only while a post's video
  // plays opened over its post (data-behind-blur, styles/globals.css). A
  // silent loop always plays, in its tile: nothing behind it blurs.
  test('a silent loop playing blurs nothing behind it', async ({ page }) => {
    await atRest(page);
    for (const post of [1, 2]) await turnTo(page, BED + post);
    const loop = collage(page, BED + 2)
      .locator('video')
      .first();
    await expect
      .poll(() => loop.evaluate((video: HTMLVideoElement) => !video.paused))
      .toBe(true);
    await expect(page.locator('[data-behind-blur]')).toHaveCSS(
      'visibility',
      'hidden',
    );
    for (const part of await page.locator('[data-site-chrome]').all())
      await expect(part).toHaveCSS('filter', 'none');
  });
});

test.describe('More and Less', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('the images melt away and back', async ({ page, browserName }) => {
    // One flow of a page load, More, a melt and Less: a software-drawn
    // WebKit can take longer than 90 seconds over it.
    test.slow(browserName === 'webkit');
    // A crop worked out from a tile already gone comes out NaN, and draws one
    // flat colour.
    await page.addInitScript(() => {
      const uniform = WebGLRenderingContext.prototype.uniform4f;
      Object.assign(window, { badCrops: 0 });
      WebGLRenderingContext.prototype.uniform4f = function (at, ...values) {
        if (values.some(Number.isNaN))
          Object.assign(window, {
            badCrops: (window as never as { badCrops: number }).badCrops + 1,
          });
        return uniform.call(this, at, ...values);
      };
    });
    await page.goto('/#smart-bed');
    const post = page.locator('[data-post]').nth(BED);
    const box = collage(page, BED);
    await expect(box.locator('.collage-tile').first()).toHaveCSS(
      'opacity',
      '1',
    );
    const melts = await page.evaluate(() =>
      document.documentElement.hasAttribute('data-melts'),
    );
    test.skip(!melts, 'no GPU here: they slide instead');
    await expect(box).toHaveAttribute('data-whole', '');
    // Watched, not polled: a busy runner can look only once it has gone.
    const melted = page.evaluate(
      () =>
        new Promise<boolean>((resolve) => {
          const canvas = document.querySelector<HTMLElement>('canvas.fixed')!;
          new MutationObserver(() => {
            if (!canvas.hidden) resolve(true);
          }).observe(canvas, { attributes: true });
        }),
    );
    await post.getByRole('button', { name: 'More' }).click();
    expect(await melted).toBe(true);
    await expect(post.getByRole('button', { name: 'Less' })).toBeVisible();
    await expect(box.locator('.collage-tile')).toHaveCount(0);
    await expect(page.locator('canvas.fixed')).toBeHidden();
    expect(await page.evaluate('badCrops')).toBe(0);
    await post.getByRole('button', { name: 'Less' }).click();
    await expect(box).toHaveAttribute('data-whole', '');
    await expect(box.locator('.collage-tile').first()).toHaveCSS(
      'opacity',
      '1',
    );
    await expect(page.locator('canvas.fixed')).toBeHidden();
  });
});

test.describe('a turn taken straight back', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  // Two pushes in the same moment, at an end of the story: the first sets
  // the post's card off (and the next one's toward the page), and the second
  // goes nowhere, so nothing else would bring them back (SnapPager.tsx's
  // turn with nowhere to go). Neither end of the story, nor the post beside
  // it, has pictures, so the cards are what show it.
  const pushBothWays = (page: Page, first: number) =>
    page.evaluate((detail) => {
      const push = (d: number) =>
        dispatchEvent(new CustomEvent('page-glide', { detail: d }));
      push(detail);
      push(-detail);
    }, first);

  const card = (page: Page, k: number) =>
    page.locator('[data-post]').nth(k).locator('section');
  const top = (page: Page) =>
    page.evaluate(() => document.getElementById('page')!.scrollTop);

  test('leaves the opening as it was', async ({ page }) => {
    await page.goto('/');
    await page
      .locator('html[data-page-in]')
      .waitFor({ state: 'attached', timeout: 30_000 });
    await page.waitForTimeout(1500);
    await pushBothWays(page, 1);
    await page.waitForTimeout(2500);
    expect(await top(page)).toBe(0);
    await expect(page.locator('h1')).toBeInViewport();
    await expect(card(page, 1)).toBeHidden();
    await expect(page.locator('canvas.fixed')).toBeHidden();
  });

  test('leaves the last post whole', async ({ page }) => {
    const last = CHAPTERS.length;
    await page.goto(`/#${CHAPTERS.at(-1)!.id}`);
    await expect(card(page, last)).toBeVisible();
    await page.waitForTimeout(1500);
    const at = await top(page);
    await pushBothWays(page, -1);
    await page.waitForTimeout(2500);
    expect(await top(page)).toBe(at);
    await expect(card(page, last)).toBeVisible();
    await expect(card(page, last - 1)).toBeHidden();
    await expect(page.locator('canvas.fixed')).toBeHidden();
  });
});

test.describe('tiles made anew', () => {
  test('come back after a window too short for images', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await atRest(page);
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(collage(page, BED)).toBeHidden();
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(collage(page, BED).locator('.collage-tile').first()).toHaveCSS(
      'opacity',
      '1',
    );
  });

  for (const ms of [200, 700])
    test(`come back from Less ${ms}ms after More`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await atRest(page);
      const post = page.locator('[data-post]').nth(BED);
      await post.getByRole('button', { name: 'More' }).click();
      await page.waitForTimeout(ms);
      // Pressed as it arrives, not by Playwright's click: while the opening
      // card still covers it, the click retries by scrolling it into view,
      // and the page takes that scroll as a turn to the next post.
      await post.getByRole('button', { name: 'Less' }).dispatchEvent('click');
      const tile = collage(page, BED).locator('.collage-tile');
      await expect(tile).toHaveCount(4);
      for (let k = 0; k < 4; k++) {
        await expect(tile.nth(k)).toBeVisible();
        await expect(tile.nth(k)).toHaveCSS('opacity', '1');
      }
    });
});

test.describe('paging', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('the next post comes in from the right, each tile on its own wait', async ({
    page,
  }) => {
    await atRest(page);
    // They wait wholly off the window's right side, so that is where they come
    // from. (Read now: a slow browser may first look once they have landed.)
    const next = BED + 1;
    const waiting = await page.evaluate(
      (k) =>
        [
          ...document
            .querySelectorAll('[data-post]')
            [k]!.querySelectorAll('.collage-tile'),
        ].map((tile) => new DOMMatrix(getComputedStyle(tile).transform).m41),
      next,
    );
    const melts = await page.evaluate(() =>
      document.documentElement.hasAttribute('data-melts'),
    );
    // As a scroll arrow turns, at once: a key is let go while the page's first
    // card is still arriving.
    await page.evaluate(() =>
      dispatchEvent(new CustomEvent('page-glide', { detail: 1 })),
    );
    if (melts) {
      // Drawn on the canvas while they melt: the tiles leaving hide, and the
      // tiles arriving show once they are whole.
      await page.waitForFunction((k) => {
        const posts = document.querySelectorAll('[data-post]');
        const leaving = posts[k - 1]!.querySelector('.collage')!;
        const next = posts[k]!.querySelector('.collage')!;
        const tile = next.querySelector('.collage-tile')!;
        return (
          !leaving.hasAttribute('data-whole') &&
          next.hasAttribute('data-shown') &&
          next.hasAttribute('data-whole') &&
          getComputedStyle(tile).opacity === '1'
        );
      }, next);
      return;
    }
    for (const x of waiting) expect(x).toBeGreaterThan(1000);
    const start = await page.waitForFunction((k) => {
      const next = document
        .querySelectorAll('[data-post]')
        [k]!.querySelector('.collage')!;
      if (!next.hasAttribute('data-shown')) return false;
      return [...next.querySelectorAll<HTMLElement>('.collage-tile')].map(
        (tile) => getComputedStyle(tile).transitionDelay,
      );
    }, next);
    const delays = await start.jsonValue();
    if (!delays) throw new Error('the next post never showed');
    expect(delays.length).toBeGreaterThan(1);
    expect(new Set(delays).size).toBe(delays.length);
    await page.waitForFunction(
      (k) =>
        [
          ...document
            .querySelectorAll('[data-post]')
            [k]!.querySelectorAll('.collage-tile'),
        ].every((tile) => getComputedStyle(tile).transform === 'none'),
      next,
    );
  });
});
