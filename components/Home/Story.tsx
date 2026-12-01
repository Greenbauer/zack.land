'use client';

import { useCallback, useEffect, useState } from 'react';

import Button from '@/components/Button';
import MediaMelt from '@/components/MediaMelt';
import { requestGlide, requestPost } from '@/components/PageScroller/pageGlide';
import ScrollArrows from '@/components/PageScroller/ScrollArrows';
import SnapPager from '@/components/PageScroller/SnapPager';
import Post from '@/components/Post';
import useReducedMotion from '@/hooks/useReducedMotion';

import { CHAPTERS } from './chapters';
import NavHint from './NavHint';
import Title from './Title';
import TitleBox from './TitleBox';
import useChapterCues from './useChapterCues';
import { takesOver, watchDelay, watchWait } from './watch';

const INPUTS = ['wheel', 'keydown', 'touchstart', 'pointerdown'] as const;

// The page's posts: the opening (the name), which tells no chapter, then
// the chapters.
const POSTS = [null, ...CHAPTERS];

// The home page: the name over the head, then Zack's story, one chapter per
// page turn, each a post (Post.tsx,
// turned by SnapPager, with the scroll arrows beside them). As each arrives
// the head plays its beats and brings its prop (headMood.cue, read by the
// scene). Watch my story plays it on its own, a turn after each chapter has
// had time to be read; any wheel, key, touch or press stops it.
export default function Story() {
  const [index, setIndex] = useState(-1);
  const [since, setSince] = useState(0);
  const [isWatching, setWatching] = useState(false);
  // The chapter a link into the story opened it at: its pictures load first.
  const [opensAt, setOpensAt] = useState<string | null>(null);
  const isStill = useReducedMotion();

  // The chapter in view, and when its beats start, for Watch.
  const told = useCallback((k: number, shown: boolean, at: number) => {
    const chapter = k - 1;
    if (!shown) {
      if (chapter === 0) setIndex((was) => (was === 0 ? -1 : was));
      return;
    }
    setIndex(chapter);
    setSince(at);
  }, []);
  const handlers = useChapterCues(POSTS, told);

  // A link into the story (the header's Portfolio menu, /#smart-bed) opens
  // it at that chapter, as the page opens and as the link changes.
  useEffect(() => {
    const go = () => {
      const k = CHAPTERS.findIndex(({ id }) => `#${id}` === location.hash);
      if (k < 0) return;
      setOpensAt(CHAPTERS[k]!.id);
      requestPost(k + 1);
    };
    go();
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);

  // Watch turns the page after each chapter, and stops at the end.
  const isPlaying = isWatching && watchWait(index) !== null;
  useEffect(() => {
    if (!isPlaying) return;
    const delay = watchDelay(index, since, performance.now() / 1000) ?? 0;
    const timer = setTimeout(() => requestGlide(1), delay * 1000);
    return () => clearTimeout(timer);
  }, [isPlaying, index, since]);

  // Any wheel, key, touch or press of someone's own stops it.
  useEffect(() => {
    if (!isWatching) return;
    const stop = (event: Event) => {
      if (takesOver(event.target)) setWatching(false);
    };
    for (const type of INPUTS)
      addEventListener(type, stop, { capture: true, passive: true });
    return () => {
      for (const type of INPUTS)
        removeEventListener(type, stop, { capture: true });
    };
  }, [isWatching]);

  // Watch my story: under the name on a wide screen; on a phone, in the
  // footer in place of the scroll arrow while the opening shows
  // (ScrollArrows' `lead`), so the name keeps its place under the header.
  const watch = !isStill && (
    <Button
      onClick={() => {
        setWatching(true);
        requestGlide(1);
      }}
    >
      Watch my story
    </Button>
  );

  return (
    <div className="flex w-full">
      <ScrollArrows lead={watch || undefined} />
      <div className="flex min-w-0 flex-1 flex-col gap-[var(--post-gap)]">
        <SnapPager />
        <MediaMelt />
        {/* The opening, as the page was: the name over the head. Below lg
            the head fills the middle of the screen, so the title sits at
            the top, above it; from lg it sits beside the head (TitleBox). */}
        <div
          data-post
          className="flex h-[var(--post-height)] min-h-[var(--post-height)] w-full shrink-0 snap-start scroll-mt-[var(--page-top)] items-start justify-end lg:items-center"
        >
          <TitleBox>
            <Title />
            {watch && (
              <div
                data-watch
                className="mt-6 flex justify-center max-md:hidden lg:justify-start"
              >
                {watch}
              </div>
            )}
          </TitleBox>
          {/* Left alone for a while, the opening points up at Portfolio. */}
          {index < 0 && <NavHint />}
        </div>
        {CHAPTERS.map((chapter, k) => (
          <Post
            key={chapter.id}
            content={chapter.content}
            anchor={chapter.id}
            isFirst={chapter.id === opensAt}
            onShown={handlers[k + 1]}
          />
        ))}
      </div>
    </div>
  );
}
