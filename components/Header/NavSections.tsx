import type { Section } from '@/components/Home/portfolioSections';

import NavLink from './NavLink';

type NavSectionsProps = {
  sections: Section[];
  // The phone menu's pane sets them smaller (NavLink's isSub).
  isSub?: boolean;
  onPick: () => void;
};

// A menu's sections (the Portfolio menu's kinds of work), each its title
// over its links: the title only names them, and is not itself a link. The
// links go into the home page's story, so none is the current page. In the
// header's dropdown they line up on the left under their title, a rule
// between the sections (the titles' grey alone did not set them apart). On
// the phone menu's pane each section is a panel of its own, its links
// without the pane's row lines, which did not group them (Zack, 2026-11-30).
export default function NavSections({
  sections,
  isSub,
  onPick,
}: NavSectionsProps) {
  return sections.map(({ label, items }, k) => (
    <div
      key={label}
      role="group"
      aria-label={label}
      data-section
      className="w-full max-md:mx-auto max-md:mt-4 max-md:w-[calc(100%-2rem)] max-md:rounded-2xl max-md:bg-[color-mix(in_srgb,var(--card-ink)_12%,transparent)] max-md:py-2 md:[&_a]:text-left"
    >
      {k > 0 && (
        <div
          aria-hidden
          data-section-rule
          className="mx-6 mb-2 mt-4 hidden h-0.5 rounded-full bg-[color:var(--sky-text)] opacity-50 md:block"
        />
      )}
      <p
        aria-hidden
        className="px-6 pb-1 pt-3 text-center text-sm uppercase tracking-widest text-[color:var(--sky-text)] opacity-70 max-md:pt-2 max-md:text-base max-md:font-semibold max-md:opacity-80 md:text-left"
      >
        {label}
      </p>
      {items.map((item) => (
        <div key={item.path} className="flex flex-nowrap">
          <NavLink
            isSub={isSub}
            isPlain
            path={item.path}
            isActive={false}
            label={item.label}
            onClick={onPick}
          />
        </div>
      ))}
    </div>
  ));
}
