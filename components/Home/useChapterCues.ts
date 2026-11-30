'use client';

import { useCallback, useEffect, useMemo } from 'react';

import { lookAt } from '@/components/Background/headLook';
import { headMood } from '@/components/Background/headMood';
import { lookOrigin } from '@/components/Background/headPlace';
import type { StoryCue } from '@/components/Background/storyCue';
import { Turn, TURN_EVENT } from '@/components/PageScroller/pageGlide';
import { Content } from '@/types';

import { Chapter, CHAPTERS } from './chapters';
import { LEAD_SECONDS } from './watch';

// The story's chapter told by a portfolio post, if any: the portfolio shows
// the same post, so it brings the same beats and prop. Found by name, as a
// page's posts reach the browser as copies.
export const chapterFor = (content: Content): Chapter | null =>
  CHAPTERS.find((chapter) => chapter.content.name === content.name) ?? null;

// Where a card rests, as a look target for the head: a fixed box's offsets
// leave out the slide it is still part way through.
const cardLook = (card: HTMLElement | null) =>
  card
    ? lookAt(
        {
          x: card.offsetLeft + card.offsetWidth / 2,
          y: card.offsetTop + card.offsetHeight / 2,
        },
        { x: lookOrigin(innerWidth), y: innerHeight / 2 },
      )
    : { x: 0, y: 0 };

// Gives the head `chapter`'s cue, unless it has it already (a turn brings it,
// then its post arrives), and returns when its beats start.
function bring(chapter: Chapter, card: HTMLElement | null): number {
  const has = headMood.cue?.beats === chapter.beats ? headMood.cue : null;
  const cue: StoryCue = {
    beats: chapter.beats,
    since: has?.since ?? performance.now() / 1000 + LEAD_SECONDS,
    card: cardLook(card),
    prop: chapter.prop,
  };
  headMood.cue = cue;
  return cue.since;
}

// The head's cues for a page of posts (`chapters`: the chapter each post
// tells, in the page's order, null for one that tells none), on the home
// page's story and on the portfolio pages alike, so a post looks the same
// however it is reached: as each arrives the head plays its beats and brings
// its prop (headMood.cue, read by the scene). Returns each post's onShown
// (Post.tsx); `told` hears of each, with when its beats start.
export default function useChapterCues(
  chapters: readonly (Chapter | null)[],
  told?: (_k: number, _shown: boolean, _since: number) => void,
) {
  // Leaving a post clears its cue, unless the next has already set its own.
  const onShown = useCallback(
    (k: number, shown: boolean, card: HTMLElement | null) => {
      const chapter = chapters[k];
      if (!shown) {
        if (chapter && headMood.cue?.beats === chapter.beats)
          headMood.cue = null;
        told?.(k, false, 0);
        return;
      }
      // Brought before `told` is asked: an optional call skips its
      // arguments when there is no `told` (the portfolio pages).
      const since = chapter ? bring(chapter, card) : 0;
      if (!chapter) headMood.cue = null;
      told?.(k, true, since);
    },
    [chapters, told],
  );
  // A page turn brings its post's cue as it sets off, with everything else
  // the turn moves, rather than when the post is half way up the window.
  useEffect(() => {
    const turn = (event: Event) => {
      const { to } = (event as CustomEvent<Turn>).detail;
      const post = document.querySelectorAll('[data-post]')[to];
      const chapter = chapters[to];
      if (chapter && post)
        bring(chapter, post.querySelector<HTMLElement>('section'));
      else headMood.cue = null;
    };
    addEventListener(TURN_EVENT, turn);
    return () => removeEventListener(TURN_EVENT, turn);
  }, [chapters]);
  // Leaving the page, the head goes back to its own ways.
  useEffect(
    () => () => {
      headMood.cue = null;
    },
    [],
  );
  return useMemo(
    () =>
      chapters.map(
        (_, k) => (shown: boolean, card: HTMLElement | null) =>
          onShown(k, shown, card),
      ),
    [chapters, onShown],
  );
}
