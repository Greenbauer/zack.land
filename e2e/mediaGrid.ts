import { expect as expectNow, Page } from '@playwright/test';

import { CHAPTERS } from '../components/Home/chapters';

// What media-grid.e2e.ts reads its posts' images with: Smart Bed's collage on
// the story, waits for it to come to rest, turns, and its tiles.
// A software-drawn runner can take many seconds over a frame.
export const expect = expectNow.configure({ timeout: 30_000 });

export const SIZES = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844 },
];
export const RADIUS = '16px';

// Miscellaneous's posts on the story, from Smart Bed's (the opening is post
// 0), each opened by its link (/#smart-bed) or a turn from there; and the
// post's images.
export const BED = CHAPTERS.findIndex(({ id }) => id === 'smart-bed') + 1;
export const collage = (page: Page, k: number) =>
  page.locator('[data-post]').nth(k).locator('.collage');

// Smart Bed's tiles once they have come in and the page has settled (opening
// the story there by its link first, unless `opens` is false).
export async function atRest(page: Page, opens = true) {
  if (opens) await page.goto('/#smart-bed');
  await page.waitForFunction((k) => {
    const tiles = [
      ...document
        .querySelectorAll('[data-post]')
        [k]!.querySelectorAll('.collage-tile'),
    ].slice(0, 4);
    return (
      tiles.length === 4 &&
      tiles.every(
        (tile) =>
          tile.closest('[data-shown]') &&
          tile.getAnimations().length === 0 &&
          getComputedStyle(tile).visibility === 'visible' &&
          getComputedStyle(tile).opacity === '1' &&
          getComputedStyle(tile).transform === 'none',
      )
    );
  }, BED);
}

// Turns the page one post down, to post `k`, and waits until it is there:
// its images have come in, and the pager takes another push the same way
// (HOLD_MS, components/PageScroller/paging.ts). A fixed wait let a slow
// browser's second push go while the first turn was still arriving, and the
// page stopped a post short.
export async function turnTo(page: Page, k: number) {
  await page.evaluate(() =>
    dispatchEvent(new CustomEvent('page-glide', { detail: 1 })),
  );
  const post = collage(page, k);
  await Promise.all([
    (async () => {
      await expect(post).toHaveAttribute('data-shown', '');
      await expect(post.locator('.collage-tile').first()).toHaveCSS(
        'opacity',
        '1',
      );
    })(),
    page.waitForTimeout(1500),
  ]);
}

// Each of Smart Bed's tiles: where it is on the page, and each corner's
// radius and whether that corner is on the block's outline.
export const tilesOf = (page: Page) =>
  page.evaluate((k) => {
    const tiles = [
      ...document
        .querySelectorAll('[data-post]')
        [k]!.querySelector('.collage')!
        .querySelectorAll('.collage-tile'),
    ];
    const boxes = tiles.map((tile) => tile.getBoundingClientRect());
    const left = Math.min(...boxes.map((box) => box.left));
    const right = Math.max(...boxes.map((box) => box.right));
    const top = Math.min(...boxes.map((box) => box.top));
    const bottom = Math.max(...boxes.map((box) => box.bottom));
    return tiles.map((tile, k) => {
      const box = boxes[k]!;
      const style = getComputedStyle(tile);
      return {
        box: [box.left, box.top, box.width, box.height],
        scale: style.scale,
        corners: [
          [style.borderTopLeftRadius, box.top === top && box.left === left],
          [style.borderTopRightRadius, box.top === top && box.right === right],
          [
            style.borderBottomRightRadius,
            box.bottom === bottom && box.right === right,
          ],
          [
            style.borderBottomLeftRadius,
            box.bottom === bottom && box.left === left,
          ],
        ] as [string, boolean][],
      };
    });
  }, BED);
