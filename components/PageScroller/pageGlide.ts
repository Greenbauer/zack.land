// What the scroller's paging (SnapPager.tsx) shares with what drives it from
// outside the wheel and keys (ScrollArrows.tsx).

// Each post's span of scroll positions: from its top at the top of the
// page's content (--page-top) to its bottom at the bottom of the page. A post
// is one page tall (its min-height, --post-height), so both are the same,
// unless More has opened it taller (Post.tsx) and the page scrolls through it.
export function postSpans(scroller: HTMLElement): [number, number][] {
  const pageTop = parseFloat(
    getComputedStyle(scroller).getPropertyValue('--page-top'),
  );
  return [...scroller.querySelectorAll<HTMLElement>('[data-post]')].map(
    (post) => {
      const start =
        scroller.scrollTop + post.getBoundingClientRect().top - pageTop;
      const runsOn =
        post.offsetHeight - parseFloat(getComputedStyle(post).minHeight);
      return [start, start + Math.max(0, runsOn)];
    },
  );
}

// Says a turn has begun: post `to` is where the page ends up, the post it is
// on if the turn has nowhere to go (-1 for another page). The page has not
// moved yet (MediaMelt.tsx).
export type Turn = { to: number };
export const TURN_EVENT = 'page-turn';
export const announceTurn = (turn: Turn) =>
  dispatchEvent(new CustomEvent(TURN_EVENT, { detail: turn }));

// Asks the pager to glide one post down (1) or up (-1).
export const GLIDE_EVENT = 'page-glide';
export const requestGlide = (direction: 1 | -1) =>
  dispatchEvent(new CustomEvent(GLIDE_EVENT, { detail: direction }));

// Asks the pager to go straight to post `to`, as a page opening there would,
// with no post between shown on the way: a link into the story (the
// header's Portfolio menu, Story.tsx).
export const GOTO_EVENT = 'page-goto';
export const requestPost = (to: number) =>
  dispatchEvent(new CustomEvent(GOTO_EVENT, { detail: to }));
