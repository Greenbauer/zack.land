import { postSpans } from '@/components/PageScroller/pageGlide';

// Where the sky sits for each view of the site: each page, and each post of
// the story, turns the sky to its own home (a station), so every
// view shows a different part of the dawn, and the pointer only turns it a
// little from there (`reach`), never so far that the text over it would
// switch between light and dark. The stations and their reaches were picked
// by measuring the sky as the site draws it (the dawn's sun glow, its upper
// sky, the land under the horizon), each one wholly on the light side or the
// dark side of where text switches (components/SkyText/skyColours.ts's
// CROSSOVER), with room to spare across its reach.

// A turn of the sky, in radians: x tips it, y turns it (Sky.tsx).
export type Turn = { x: number; y: number };
export type Station = { home: Turn; reach: Turn };

// Measured on the contact page at 1440 by 900 (the sky's brightness behind
// the header links and title, the footer text and the card, at the home and
// with the pointer in each corner): the light ones stay above 0.17 where text
// switches to light below 0.116, the dark ones below 0.17 where it switches
// to dark above 0.196. Only these two families keep text readable (AA's 4.5:1)
// for one colour or the other: the dawn's mid tones, its blue-lavender, lie
// between, where neither light nor dark text reads well enough. The palest
// spots (the sun glow and the sky beside it, near white) are left out.
const REACH = { x: 0.2, y: 0.35 };
// Light skies, dark text: lavender above the sunrise.
export const LIGHT_SKIES: Station[] = [
  { home: { x: -0.8, y: 2.36 }, reach: REACH },
  { home: { x: -0.8, y: 1.83 }, reach: REACH },
  { home: { x: -0.6, y: 2.62 }, reach: REACH },
];
// Dark skies, light text: the land under the horizon.
export const DARK_SKIES: Station[] = [
  { home: { x: 0.8, y: -1.57 }, reach: REACH },
  { home: { x: 0.8, y: -0.52 }, reach: REACH },
  { home: { x: 0.8, y: -2.09 }, reach: REACH },
  { home: { x: 0.6, y: -1.05 }, reach: REACH },
];
export const STATIONS = [...LIGHT_SKIES, ...DARK_SKIES];

// The view on screen: the page, and on a page of posts the post in view.
export function viewOnScreen(): string {
  const page = location.pathname;
  const scroller = document.getElementById('page');
  if (!scroller?.querySelector('[data-post]')) return page;
  const spans = postSpans(scroller);
  const at = scroller.scrollTop;
  let nearest = 0;
  spans.forEach(([start, end], k) => {
    const gap = (s: [number, number]) =>
      at < s[0] ? s[0] - at : at > s[1] ? at - s[1] : 0;
    if (gap([start, end]) < gap(spans[nearest]!)) nearest = k;
  });
  // A link into the page's posts (/#smart-bed, the post's data-anchor) not
  // yet followed: the view is already that post, until the pager has taken
  // the page there (data-linked, SnapPager.tsx). WebKit read the opening in
  // between, as a view of its own, and the sky moved again for the post.
  const linked = scroller.hasAttribute('data-linked')
    ? -1
    : [...scroller.querySelectorAll<HTMLElement>('[data-post]')].findIndex(
        ({ dataset }) =>
          !!dataset.anchor && `#${dataset.anchor}` === location.hash,
      );
  return `${page}#${nearest === 0 && linked > 0 ? linked : nearest}`;
}

// The view the site has set off for, ahead of its arrival: a page whose link
// was just clicked, which comes up only once the page has moved out. (A post
// turned to needs none: the sky sets off as the scroll reaches it.) The sky
// sets off for it at once (Sky.tsx, on VIEW_BOUND). It lasts until that view
// is on screen or the site is on another page.
export const VIEW_BOUND = 'sky-view-bound';
let bound: { from: string; to: string } | null = null;
export function viewBound(to: string) {
  bound = { from: location.pathname, to };
  dispatchEvent(new Event(VIEW_BOUND));
}
// The browser's back and forward go where they go, whatever the site had set
// off for.
export const viewBoundOff = () => {
  bound = null;
};

// The head going off the window on the view on screen (HeadFraming.tsx: a
// card coming over it, the phone menu closing over a card) turns the sky as
// a new view does: the view counts as another for each time it has (`left`).
let left = { view: '', count: 0 };
export function headLeft() {
  const view = viewOnScreen();
  left = { view, count: left.view === view ? left.count + 1 : 1 };
  dispatchEvent(new Event(VIEW_BOUND));
}

// How long the head must have been in the window on one view before its
// going off turns the sky (headLeft), in milliseconds: going off with a
// change of view (to the contact page on a phone) turns it already.
export const SEEN_MS = 1000;
// The view the head is in the window on, and since when (performance.now()),
// or null while it is off the window.
export type Seen = { view: string; since: number } | null;
// The head's Seen now, from what it was: the view on screen, whether the
// head is in the window, whether the phone menu's pane is over the page, and
// whether the head has taken this view's own place in the window (the first
// load's, or one measured from the view's cards as they show; a place off
// the window, a card arriving over it, is none). A view counts only from
// when it has (`since` Infinity until then), so the head's going as a new
// view's card arrives, however long that view took to come (a link, a page
// chosen in the menu, whose tap or click turned the sky already), turns
// nothing. Behind the pane the head shows, or is on its way back: the pane
// opening over a view counts it from then, and its closing there does turn
// the sky.
export function headSeen(
  seen: Seen,
  view: string,
  now: number,
  inWindow: boolean,
  menu: boolean,
  placed: boolean,
): Seen {
  if (!inWindow && !menu) return null;
  if (seen?.view !== view)
    return { view, since: placed || (menu && !seen) ? now : Infinity };
  return seen.since === Infinity && placed ? { view, since: now } : seen;
}
// Whether the head going off the window now turns the sky (headLeft).
export const turnsOnLeaving = (seen: Seen, view: string, now: number) =>
  seen?.view === view && now - seen.since > SEEN_MS;

// The view the sky is for: the one the site has set off for, or else the one
// on screen, after each time the head has left it.
export function currentView(): string {
  const shown = viewOnScreen();
  if (bound?.from === location.pathname && bound.to !== shown) return bound.to;
  bound = null;
  return left.view === shown ? `${shown}~${left.count}` : shown;
}

// A fresh sky for every view of the site, picked with `random`: each time
// the view changes (another page, or another post) the
// sky moves to a station picked at random from the other side, light for
// dark or dark for light: the stations on one side lie close together, so a
// move within it hardly shows, and a move across goes well round the sky. The
// first view takes either side. A view asked again while it is on screen keeps
// its sky, and a view come back to later gets a new one, so the skies differ
// on every load and on every visit. A page set off for (viewBound) keeps its
// sky as the post it opens at comes up: its first, or the one a link into the
// story names (/#smart-bed). `left` is the station the last load of the tab ended on, so a reload
// moves the sky too.
export function planSkies(
  random: () => number = Math.random,
  left: Station | null = null,
) {
  let view: string | null = null;
  let station: Station | null = left;
  return (next: string): Station => {
    const opens = !!view && !view.includes('#') && next.startsWith(`${view}#`);
    if (station && (next === view || opens)) {
      view = next;
      return station;
    }
    const family = station
      ? LIGHT_SKIES.includes(station)
        ? DARK_SKIES
        : LIGHT_SKIES
      : random() < 0.5
        ? LIGHT_SKIES
        : DARK_SKIES;
    station = family[Math.floor(random() * family.length)]!;
    view = next;
    return station;
  };
}

// The tab's last station, kept for its next load (sessionStorage, which a
// private window or blocked storage may refuse: then a reload is a fresh
// pick, as a first load is).
const LAST_SKY = 'sky-station';
function lastStation(): Station | null {
  try {
    return STATIONS[Number(sessionStorage.getItem(LAST_SKY) ?? NaN)] ?? null;
  } catch {
    return null;
  }
}

// The skies for this visit to the site, each remembered for a reload.
let plan: ReturnType<typeof planSkies> | undefined;
export function stationFor(view: string): Station {
  plan ??= planSkies(Math.random, lastStation());
  const station = plan(view);
  try {
    sessionStorage.setItem(LAST_SKY, String(STATIONS.indexOf(station)));
  } catch {}
  return station;
}
