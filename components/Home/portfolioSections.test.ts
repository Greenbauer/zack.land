import { describe, expect, it } from 'vitest';

import miscellaneous from '@/app/(root)/portfolio/miscellaneous/Contents';
import webApps from '@/app/(root)/portfolio/web-apps/Contents';

import { CHAPTERS } from './chapters';
import { PORTFOLIO_SECTIONS } from './portfolioSections';

describe('the Portfolio menu', () => {
  it('lists every portfolio post once, under its kind of work', () => {
    const [apps, misc] = PORTFOLIO_SECTIONS;
    expect(PORTFOLIO_SECTIONS.map((s) => s.label)).toEqual([
      'Web Apps',
      'Miscellaneous',
    ]);
    expect(apps!.items.map((i) => i.label).sort()).toEqual(
      webApps.map((c) => c.name).sort(),
    );
    expect(misc!.items.map((i) => i.label).sort()).toEqual(
      miscellaneous.map((c) => c.name).sort(),
    );
  });

  it('orders them as the story tells them, each a link to its chapter', () => {
    const ids = CHAPTERS.map((c) => c.id);
    for (const { items } of PORTFOLIO_SECTIONS) {
      const at = items.map(({ path }) => ids.indexOf(path.slice(2)));
      expect(at.every((k) => k >= 0)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      for (const { label, path } of items)
        expect(CHAPTERS[ids.indexOf(path.slice(2))]!.content.name).toBe(label);
    }
    expect(PORTFOLIO_SECTIONS[1]!.items.map((i) => i.path)).toEqual([
      '/#smart-bed',
      '/#lounge-chair',
      '/#sorting-robot',
      '/#shofar-mount',
    ]);
  });
});
