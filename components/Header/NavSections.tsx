import type { Section } from '@/components/Home/portfolioSections';

import NavLink from './NavLink';

type NavSectionsProps = {
  sections: Section[];
  // The phone menu's pane sets them smaller (NavLink's isSub).
  isSub?: boolean;
  onPick: () => void;
};

// A menu's sections (the Portfolio menu's kinds of work), each its title over
// its links: the title only names them, and is not itself a link. In the
// header's dropdown they line up on the left, under their title; on the
// phone menu's pane, centred as its other links are. The links
// go into the home page's story, so none is the current page.
export default function NavSections({
  sections,
  isSub,
  onPick,
}: NavSectionsProps) {
  return sections.map(({ label, items }) => (
    <div
      key={label}
      role="group"
      aria-label={label}
      className="w-full md:[&_a]:text-left"
    >
      <p
        aria-hidden
        className="px-6 pb-1 pt-3 text-center text-sm uppercase tracking-widest text-[color:var(--sky-text)] opacity-70 md:text-left"
      >
        {label}
      </p>
      {items.map((item) => (
        <div key={item.path} className="flex flex-nowrap">
          <NavLink
            isSub={isSub}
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
