import { describe, expect, it } from 'vitest';

import miscellaneous from '@/app/(root)/portfolio/miscellaneous/Contents';
import webApps from '@/app/(root)/portfolio/web-apps/Contents';

import { CHAPTERS } from './chapters';
import { chapterFor } from './useChapterCues';

describe('a portfolio post', () => {
  it("brings its chapter's beats and prop, found from a copy of it", () => {
    // A page's posts reach the browser as copies, so they are found by name.
    const told = [...webApps, ...miscellaneous].flatMap((content) => {
      const chapter = chapterFor({ ...content });
      return chapter ? [chapter.id] : [];
    });
    expect(told).toEqual([
      'this-website',
      'banner-eyewear',
      'travel-startup',
      'smart-bed',
      'lounge-chair',
      'sorting-robot',
      'shofar-mount',
    ]);
    // Every chapter told by a portfolio post is found from its page.
    const fromPortfolio = CHAPTERS.filter((c) =>
      [...webApps, ...miscellaneous].includes(c.content),
    );
    expect(fromPortfolio.map((c) => c.id).sort()).toEqual([...told].sort());
  });

  it('that is no chapter brings none', () => {
    expect(chapterFor({ name: 'Perf Sealers' })).toBeNull();
  });
});
