import { describe, expect, it } from 'vitest';

import robots from '@/app/robots';
import sitemap from '@/app/sitemap';

import { SITE_URL, SOCIAL_LINKS, structuredData } from './site';

describe('the structured data', () => {
  const [site, person] = structuredData()['@graph'];

  it('names the site and its owner, linked by id', () => {
    expect(site).toMatchObject({ '@type': 'WebSite', url: SITE_URL });
    expect(site.name).toBe('zack.land');
    expect(person).toMatchObject({
      '@type': 'Person',
      name: 'Zack Greenbauer',
    });
    expect(site.publisher).toEqual({ '@id': person['@id'] });
  });

  it('gives the owner an image and every profile the footer links', () => {
    expect(person.image).toBe(`${SITE_URL}/brand/og-image.png`);
    expect(person.sameAs).toEqual(SOCIAL_LINKS.map(({ url }) => url));
  });
});

describe('the sitemap', () => {
  const entries = sitemap();

  it('lists the three pages and nothing Google ignores', () => {
    expect(entries.map(({ url }) => url)).toEqual([
      SITE_URL,
      `${SITE_URL}/work-with-me`,
      `${SITE_URL}/contact`,
    ]);
    for (const entry of entries) {
      expect(entry).not.toHaveProperty('changeFrequency');
      expect(entry).not.toHaveProperty('priority');
    }
  });

  it("lists the story's photos on the home page, the portfolio's too, and no video", () => {
    const images = entries[0]!.images!;
    expect(images).toContain(`${SITE_URL}/web-apps/glasses-computer.jpg`);
    expect(images).toContain(`${SITE_URL}/web-apps/balls-in-fluid.jpg`);
    expect(images).toContain(`${SITE_URL}/miscellaneous/shofarD.jpg`);
    // Web Apps' four photos and Miscellaneous' eleven, and the story's own.
    expect(images.length).toBeGreaterThanOrEqual(15);
    expect(new Set(images).size).toBe(images.length);
    expect(entries.flatMap(({ images = [] }) => images).join(' ')).not.toMatch(
      /\.(mp4|mov)\b|CnYKbnzrn4k/,
    );
  });
});

describe('robots.txt', () => {
  it('allows everything, names the sitemap and has no Host line', () => {
    expect(robots()).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: `${SITE_URL}/sitemap.xml`,
    });
  });
});
