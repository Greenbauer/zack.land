'use client';

import { CSSProperties, useEffect, useRef } from 'react';
import { HiHandRaised, HiSparkles } from 'react-icons/hi2';

import Button from '@/components/Button';
import { Content } from '@/types';

import EdgeCard from './EdgeCard';
import FitText from './FitText';
import PostCollage from './PostCollage';
import { phoneParts, showsMore } from './postParts';
import useCardFloor from './useCardFloor';
import useCardOnTop from './useCardOnTop';
import useClipped from './useClipped';
import useHeadClear from './useHeadClear';
import useHeldCard, { PostPlace } from './useHeldCard';
import useMoreMotion from './useMoreMotion';
import usePhoneWhole from './usePhoneWhole';

// `isFirst`: the post the page opens at (a link into the story, /#smart-bed),
// whose pictures load at once and first. `onShown`: told when the post
// becomes the one in view and when it stops
// being so, with its card (the head reacts to a post that is a chapter of
// the story: components/Home/useChapterCues.ts). `anchor`: the name a link
// to the post uses (/#smart-bed, the story's chapter id), as data-anchor.
type PostProps = {
  content: Content;
  anchor?: string;
  isFirst?: boolean;
  onShown?: (_shown: boolean, _card: HTMLElement | null) => void;
};

// Where a post's card waits, by where its post is (PostPlace): in place for
// the post in view, wholly off the window's right side for posts above it
// and off its left side for posts below (--off-window, styles/globals.css).
// Paging down, a card slides out to the right and the next comes in from
// the left; paging up, the other way. They are transitions, so a card turned
// back part way reverses from where it is. Leaving, it gathers speed off the
// window's edge (--card-leave) and then hides; arriving, after a pause for
// the last to leave (--turn-delay, --card-wait unless a quick turn back sets
// it to 0, SnapPager.tsx), it slows gently into place (--card-arrive). Its
// glass stays whole; only what is on it fades, slowly and evenly for the
// length of the slide, in or out. With reduced motion the card just shows or
// hides, and what is on it fades. (Written out whole, as Tailwind only finds
// class names it can read in full; the timings and easings are
// theme/motion.json's.)
const LEAVING =
  'pointer-events-none invisible motion-safe:[transition:translate_var(--card-leave)_var(--ease-gather),visibility_0s_var(--card-leave)] motion-reduce:[transition:visibility_0s_0.4s]';
const CARD: Record<PostPlace, string> = {
  current:
    'motion-safe:[transition:translate_var(--card-arrive)_var(--ease-arrive)_var(--turn-delay,var(--card-wait)),visibility_0s] motion-reduce:[transition:visibility_0s_0.7s]',
  before: `motion-safe:[translate:var(--off-window)_0] ${LEAVING}`,
  after: `motion-safe:[translate:calc(-1*var(--off-window))_0] ${LEAVING}`,
};
const CONTENT_IN =
  'motion-safe:[transition:opacity_var(--card-arrive)_linear_var(--turn-delay,var(--card-wait))] motion-reduce:[transition:opacity_1.2s_ease-out_0.7s]';
const CONTENT_OUT =
  'opacity-0 [transition:opacity_var(--card-leave)_linear] motion-reduce:[transition:opacity_0.4s_ease-in]';

export default function Post({
  content,
  anchor,
  isFirst = false,
  onShown,
}: PostProps) {
  const {
    name,
    mediaSources,
    description,
    technology,
    coded,
    siteUrl,
    repositoryUrl,
    action,
  } = content;

  const postRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);
  const place = useHeldCard(postRef, cardRef);
  const isCurrent = place === 'current';
  useEffect(() => {
    onShown?.(isCurrent, cardRef.current);
  }, [isCurrent, onShown]);
  // More and Less move rather than jump, and a post left open closes again
  // once the page has moved on from it (useMoreMotion).
  const { isExpanded, isOpen, isClosed, toggle } = useMoreMotion(
    postRef,
    cardRef,
    isCurrent,
  );
  const hasMedia = !!mediaSources?.length;
  // On a phone a post with images shows a few lines of its text (two on a
  // short screen) and hides the rest behind More, which gives the whole post
  // to the text; its badge, More and links share a row, so its images keep
  // room.
  // Where its images are held by the phone's width, so the card's room
  // costs them nothing, it shows whole instead (usePhoneWhole). It is
  // measured only while the card is closed and still: measured open, or
  // while Less brings it down, it kept a wrong answer and Less left the card
  // tall and the images small.
  const isWhole = usePhoneWhole(
    postRef,
    cardRef,
    mediaSources,
    hasMedia && isClosed,
  );
  // The card never scrolls inside: on any screen, text that doesn't fit is
  // cut after its last whole line, with an ellipsis (FitText), and More
  // shows under it.
  // Opened, the card takes the whole post in place of its images, and if
  // that is still too short the post grows and the page scrolls through it
  // (SnapPager.tsx). On a wide window too short for even the card's floor
  // (its links and a line of its text, useCardFloor) with its photos kept
  // to more than a strip, as a phone on its side, the card is laid out open
  // that way from the start, with no More.
  const articleRef = useRef<HTMLElement | null>(null);
  const descriptionRef = useRef<HTMLDivElement | null>(null);
  const linksRef = useRef<HTMLDivElement | null>(null);
  const isTooShort = useCardFloor(
    cardRef,
    articleRef,
    linksRef,
    descriptionRef,
    hasMedia,
  );
  const isLaidOpen = isExpanded || isTooShort;
  const isClamped = hasMedia && !isLaidOpen && !isWhole;
  const isArticleCut = useClipped(articleRef, !isLaidOpen);
  const isDescriptionCut = useClipped(descriptionRef, !isLaidOpen);
  const isCut = !isLaidOpen && (isArticleCut || isDescriptionCut);
  const hasMore = showsMore(isExpanded, isTooShort, isCut);
  const phone = phoneParts(isClamped, isDescriptionCut);
  useHeadClear(postRef);
  // A post with no images, on a wide window with no room for its card
  // beside the head: the card sits at the top of the post instead of the
  // bottom, where it ends above the head's brows, and the head stays centred
  // under it, so the post isn't empty (useCardOnTop).
  const isOnTop = useCardOnTop(postRef, cardRef, !hasMedia && !isLaidOpen);

  // Each post fills the space between the page's fades (--post-height, from
  // PageScroller), and the page snaps from post to post (data-post, found by
  // SnapPager). Its images are a block of tiles (PostCollage) above its
  // frosted card, which spans the bottom: wide and short, its title and
  // description beside its technology and links on a wide screen, and only
  // as tall as its text. On a wide screen both start just right of the 3D
  // head's face (--head-clear, from useHeadClear), so the card lines up with
  // the space its photos keep to; its glass runs out past the window's right
  // side, and on a phone both sides (EdgeCard).
  //
  // The card doesn't scroll: it is fixed where it rests, at the bottom of the
  // space between the fades (the post keeps room for it, --card-height), and
  // only the card of the post in view shows. Paging, one card slides off
  // and, after a pause, the next slides in (CARD), each card's text fading
  // as it goes, while the images melt on their own (MediaMelt.tsx), or where
  // they can't melt move with their posts.
  // The images lie behind the card, never over its text. On a wide screen
  // the card takes at most 55% of the post's height (but never so little
  // that its links or a line of its description are cut, useCardFloor), so
  // the images keep the rest; longer text is cut short until More opens the
  // card: then it is no longer fixed but lies in the post, which it fills in
  // place of the images, at least a page tall and taller if its text needs.
  return (
    <div
      ref={postRef}
      data-post
      data-anchor={anchor}
      data-laid-open={isTooShort || undefined}
      className={`relative flex min-h-[var(--post-height)] w-full shrink-0 snap-start scroll-mt-[var(--page-top)] flex-col ${
        isLaidOpen ? '' : 'h-[var(--post-height)] justify-end'
      }`}
      style={{
        paddingBottom: isLaidOpen ? undefined : 'var(--card-height, 0px)',
      }}
    >
      {hasMedia && (
        <PostCollage
          mediaSources={mediaSources}
          cardRef={cardRef}
          isShown={isCurrent}
          isEager={isFirst}
          style={{ marginLeft: 'var(--head-clear, 0px)' }}
          className={`-mb-2 min-h-0 flex-1 ${isOpen || isTooShort ? 'hidden' : 'block'}`}
        />
      )}
      <EdgeCard
        ref={cardRef}
        isAboveHead={isOnTop}
        isOffView={!isCurrent}
        style={cardStyle(isLaidOpen, isOnTop)}
        className={`post-card z-20 flex w-auto max-w-none flex-col md:[--card-max:calc(var(--post-height)*0.55)] ${
          isLaidOpen ? 'flex-1' : ''
        } ${CARD[place]}`}
      >
        <article
          ref={articleRef}
          className={`flex min-h-0 flex-col gap-3 overflow-hidden p-5 md:flex-row md:gap-8 md:p-8 max-md:[&_h2]:text-xl [&_p]:text-base [&_p]:leading-6 lg:[&_p]:text-lg lg:[&_p]:leading-7 [@media(max-height:800px)]:md:p-6 md:[@media(max-height:800px)]:[&_h2]:text-3xl [@media(max-height:800px)]:[&_p]:text-base [@media(max-height:800px)]:[&_p]:leading-6 ${
            isLaidOpen ? 'flex-1' : ''
          } ${isCurrent ? CONTENT_IN : CONTENT_OUT}`}
        >
          <div className="flex min-h-0 min-w-0 flex-col gap-3 md:flex-1 md:gap-4">
            {/* On a phone the badge sits in the title's row, at its right,
                or on its own line at the left when the title leaves no room
                (on a wide screen it heads the column of links). */}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              {/* Focused by a page turn from a key or a scroll arrow
                  (PageScroller/arrival.ts). */}
              <h2
                data-post-title
                tabIndex={-1}
                className="rounded-md outline-none outline-offset-4 focus-visible:outline-[color:var(--card-ink)]"
              >
                {name}
              </h2>
              {!!coded && (
                <CodedBadge coded={coded} className="self-center md:hidden" />
              )}
            </div>
            {!!description && (
              <FitText
                ref={descriptionRef}
                isOn={!isLaidOpen}
                className={`min-h-0 overflow-hidden ${
                  isClamped
                    ? 'line-clamp-4 md:line-clamp-none max-md:[@media(max-height:700px)]:line-clamp-2'
                    : ''
                }`}
              >
                {description}
              </FitText>
            )}
            {/* On a wide screen More (or Less) sits under the text. */}
            {hasMore && (
              <MoreButton
                isExpanded={isExpanded}
                onToggle={toggle}
                className="max-md:hidden"
              />
            )}
          </div>
          <div
            ref={linksRef}
            className={`flex shrink-0 flex-col gap-3 md:w-[min(16rem,36%)] md:gap-4 md:self-start md:pt-2 ${
              isClamped
                ? 'max-md:flex-row max-md:flex-wrap max-md:items-center max-md:justify-end'
                : ''
            }`}
          >
            {!!coded && <CodedBadge coded={coded} className="max-md:hidden" />}
            {!!technology && (
              <p className={phone.technologyClass}>
                Technology used:
                <br />
                <small>{technology}</small>
              </p>
            )}
            {(phone.isMore || hasMore) && (
              <MoreButton
                isExpanded={isExpanded}
                onToggle={toggle}
                className={`md:hidden ${
                  phone.isMore ? 'max-md:mr-auto max-md:self-center' : ''
                }`}
              />
            )}
            {!!siteUrl && (
              <Button
                href={siteUrl}
                target="_blank"
                className={phone.linkClass}
              >
                Visit Site
              </Button>
            )}
            {!!repositoryUrl && (
              <Button
                href={repositoryUrl}
                target="_blank"
                className={phone.linkClass}
              >
                View Code
              </Button>
            )}
            {!!action && (
              <Button href={action.href} className={phone.linkClass}>
                {action.label}
              </Button>
            )}
          </div>
        </article>
      </EdgeCard>
    </div>
  );
}

// Where a post's card is: opened, in the post; else fixed at the bottom of
// the space between the fades, or at its top (`isOnTop`).
function cardStyle(isExpanded: boolean, isOnTop: boolean): CSSProperties {
  if (isExpanded) return { position: 'relative' };
  return {
    position: 'fixed',
    // Longhands, as EdgeCard sets: React clearing a `margin` shorthand on
    // More would clear EdgeCard's margins too.
    marginLeft: 0,
    marginRight: 0,
    left: 'calc(var(--to-left, 0px) + var(--head-clear, 0px) - var(--bleed-left, 0px))',
    // To the post's right side, or past the window's when that is near
    // (EdgeCard's --bleed-right).
    right: 'calc(var(--to-right, 0px) - var(--bleed-right, 0px))',
    ...(isOnTop
      ? { top: 'var(--page-top)' }
      : { bottom: 'var(--page-bottom)' }),
    // Never so low that it cuts its links or its text (useCardFloor), and
    // never past the post, where it would run under the header.
    maxHeight:
      'min(max(var(--card-max, var(--post-height)), var(--card-floor, 0px)), var(--post-height))',
  };
}

// More, or Less once the card is open. On a wide screen it sits under the
// text, and shows only when the text is cut short or open; on a phone it
// heads the column of links, and in a phone's row of More and links it sits
// centred on the row at its left, the links at its right under the end of
// the text. Its text is about 20px tall, so it reaches 12px past it above
// and below (an empty ::after) for a finger to hit, moving nothing.
function MoreButton({
  isExpanded,
  onToggle,
  className,
}: {
  isExpanded: boolean;
  onToggle: () => void;
  className: string;
}) {
  return (
    <button
      type="button"
      className={`relative shrink-0 self-start after:absolute after:-inset-x-2 after:-inset-y-3 after:content-[''] ${className} text-sm uppercase tracking-wider text-[color:var(--card-ink)] underline decoration-[color:var(--card-underline)] underline-offset-4 transition-[text-decoration-color] hover:decoration-[color:var(--card-accent)]`}
      onClick={onToggle}
      aria-expanded={isExpanded}
    >
      {isExpanded ? 'Less' : 'More'}
    </button>
  );
}

// How a site was built, as a small pill above its technology, in the card's
// ink (the only colour its glass keeps readable): hand coded, with a raised
// hand in the card's accent on a wash of it; vibe coded, with the sparkles AI
// tools mark themselves with, on a wash of the ink.
function CodedBadge({
  coded,
  className = '',
}: {
  coded: 'hand' | 'vibe';
  className?: string;
}) {
  const isHand = coded === 'hand';
  const Icon = isHand ? HiHandRaised : HiSparkles;
  return (
    <span
      className={`inline-flex items-center gap-2 self-start rounded-full px-3 py-1 font-display text-xs uppercase tracking-widest text-[color:var(--card-ink)] ${className} ${
        isHand
          ? 'bg-[color-mix(in_srgb,var(--card-underline)_15%,transparent)]'
          : 'bg-[color-mix(in_srgb,var(--card-ink)_10%,transparent)]'
      }`}
    >
      <Icon
        aria-hidden
        className={`size-3.5 ${isHand ? 'text-[color:var(--card-underline)]' : ''}`}
      />
      {isHand ? 'Hand Coded' : 'Vibe Coded'}
    </span>
  );
}
