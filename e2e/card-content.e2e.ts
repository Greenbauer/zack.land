import { expect, test } from '@playwright/test';

import { CHAPTERS } from '../components/Home/chapters';

// What sits on the frosted glass fades slowly and evenly for as long as its
// card slides, in or out, starting with it. Read off the animations' own
// timing, so a slow machine doesn't change the answer. Against a built site:
// `npx playwright test`.

test.use({ viewport: { width: 1280, height: 720 } });

// The story's This website post, opened by its link (/#this-website): its
// index among the page's posts (the opening is post 0).
const POST = CHAPTERS.findIndex(({ id }) => id === 'this-website') + 1;

for (const path of ['/contact', '/no-such-page'])
  test(`${path}: its content fades in with the card's whole slide`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.waitForSelector('section article');
    const { card, content } = await page.evaluate(() => {
      const timing = (selector: string, name: string) => {
        const { delay, duration } = document
          .querySelector(selector)!
          .getAnimations()
          .find((a) => (a as CSSAnimation).animationName === name)!
          .effect!.getComputedTiming();
        return { delay, duration };
      };
      return {
        card: timing('section', 'card-in'),
        content: timing('section article', 'fade-in'),
      };
    });
    expect(content.delay).toBe(card.delay);
    expect(content.duration).toBe(card.duration);
  });

test('a post’s content fades with its card’s whole slide, in and out', async ({
  page,
}) => {
  await page.goto('/#this-website');
  await page.waitForTimeout(2600);
  const card = page.locator('[data-post]').nth(POST).locator('.post-card');
  const timing = () =>
    card.evaluate((card) => {
      const style = getComputedStyle(card);
      const at = style.transitionProperty.split(', ').indexOf('translate');
      const content = getComputedStyle(card.querySelector('article')!);
      return {
        slide: parseFloat(style.transitionDuration.split(', ')[at]!),
        wait: parseFloat(style.transitionDelay.split(', ')[at]!),
        fade: parseFloat(content.transitionDuration),
        fadeWait: parseFloat(content.transitionDelay),
      };
    });

  const arrived = await timing();
  expect(arrived.fade).toBe(arrived.slide);
  expect(arrived.fadeWait).toBe(arrived.wait);

  await page.keyboard.press('ArrowDown');
  await expect(card).toHaveClass(/invisible/);
  const left = await timing();
  expect(left.fade).toBe(left.slide);
  expect(left.fadeWait).toBe(0);
  expect(left.wait).toBe(0);
});

test('going to another page, a card’s content fades for as long as it slides', async ({
  page,
}) => {
  await page.goto('/contact');
  await page.waitForTimeout(1600);
  await page.locator('a[href="/"]').first().click({ noWaitAfter: true });
  const { fade, card } = await page.evaluate(() => {
    const section = document.querySelector('section')!;
    const timing = (element: Element) => {
      const { delay, duration } = element
        .getAnimations()
        .at(-1)!
        .effect!.getComputedTiming();
      return { delay, duration };
    };
    return { fade: timing(section.children[0]!), card: timing(section) };
  });
  expect(fade).toEqual(card);
  expect(card.delay).toBe(0);
});

for (const [name, width, height] of [
  ['a desktop', 1280, 720],
  ['a phone', 390, 844],
] as const)
  for (const isTurnedBack of [false, true])
    test(`on ${name}, a post’s card keeps its colours as the page turns${
      isTurnedBack ? ' and quickly turns back' : ''
    }`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/#this-website');
      await page.waitForFunction(() => sessionStorage.getItem('sky-station'));
      // Until the sky's side is settled, a card reads the sky around it, and
      // then it takes the view's side (the first three stations are light).
      await page
        .locator('html[data-sky-settled]')
        .waitFor({ state: 'attached' });
      await page.waitForFunction((k) => {
        const light = Number(sessionStorage.getItem('sky-station')) < 3;
        return (
          document
            .querySelectorAll('[data-post]')
            [k]!.querySelector<HTMLElement>('.post-card')!.dataset.sky ===
          (light ? 'light' : 'dark')
        );
      }, POST);
      await page.evaluate((k) => {
        const card = document
          .querySelectorAll('[data-post]')
          [k]!.querySelector('.post-card')!;
        const sides: (string | null)[] = [];
        Object.assign(window, { sides });
        const step = () => {
          sides.push(card.getAttribute('data-sky'));
          requestAnimationFrame(step);
        };
        step();
      }, POST);
      const station = await page.evaluate(() =>
        sessionStorage.getItem('sky-station'),
      );
      const pressedAt = Date.now();
      await page.keyboard.press('PageDown');
      await expect(
        page.locator('[data-post]').nth(POST).locator('.post-card'),
      ).toHaveClass(/invisible/);
      // Turned back a moment on, once the sky has set off for the next post.
      if (isTurnedBack) {
        await page.waitForFunction(
          (station) => sessionStorage.getItem('sky-station') !== station,
          station,
        );
        await page.waitForTimeout(Math.max(0, 450 - (Date.now() - pressedAt)));
        await page.keyboard.press('PageUp');
      }
      await page.waitForTimeout(900);

      const sides = await page.evaluate(
        () => (window as unknown as { sides: string[] }).sides,
      );
      expect(sides.length).toBeGreaterThan(1);
      expect(new Set(sides).size).toBe(1);
    });
