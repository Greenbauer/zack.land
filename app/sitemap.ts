import { MetadataRoute } from 'next';

import { CHAPTERS } from '@/components/Home/chapters';
import { SITE_URL } from '@/utils/site';

// Every page, and for the home page the photos its story's posts show, the
// portfolio's among them (their videos and YouTube films are left out: a
// sitemap's video entry needs a title, a description and a thumbnail of its
// own). The portfolio's old pages only go to the story now (308), so they are
// not listed.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      images: CHAPTERS.flatMap(({ content: { mediaSources = [] } }) =>
        mediaSources
          .filter(({ type }) => type === 'img')
          .map(({ key }) => `${SITE_URL}${key}`),
      ),
    },
    { url: `${SITE_URL}/work-with-me` },
    { url: `${SITE_URL}/contact` },
  ];
}
