import { permanentRedirect } from 'next/navigation';

// The portfolio is offered in the header's Portfolio menu as links into the
// home page's story (components/Home/portfolioSections.ts), so /portfolio
// itself goes to the story's first portfolio post, for good (308).
export default function Portfolio() {
  permanentRedirect('/#banner-eyewear');
}
