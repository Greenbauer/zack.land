import miscellaneous from '@/app/(root)/portfolio/miscellaneous/Contents';
import webApps from '@/app/(root)/portfolio/web-apps/Contents';
import { Content } from '@/types';

import { CHAPTERS } from './chapters';

export type Section = {
  label: string;
  items: { label: string; path: string }[];
};

// The portfolio, as the header's Portfolio menu offers it: its kinds of work,
// each with its posts by title, in the order the home page's story tells them,
// each a link into the story at that chapter (/#smart-bed, Story.tsx), so a
// post is seen the same way, in the same place, from the menu as in the story.
const section = (label: string, posts: Content[]): Section => ({
  label,
  items: CHAPTERS.filter(({ content }) => posts.includes(content)).map(
    ({ id, content }) => ({ label: content.name, path: `/#${id}` }),
  ),
});

export const PORTFOLIO_SECTIONS: Section[] = [
  section('Web Apps', webApps),
  section('Miscellaneous', miscellaneous),
];
