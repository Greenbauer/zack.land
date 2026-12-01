import { permanentRedirect } from 'next/navigation';

// Miscellaneous is offered in the header's Portfolio menu as links into the home
// page's story, so a post is seen the same way from the menu as in the story
// (components/Home/portfolioSections.ts). This old page goes there, at its
// first post, for good (308). Its posts stay in Contents.tsx.
export default function Redirect() {
  permanentRedirect('/#smart-bed');
}
