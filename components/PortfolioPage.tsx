'use client';

import { useMemo } from 'react';

import useChapterCues, { chapterFor } from '@/components/Home/useChapterCues';
import MediaMelt from '@/components/MediaMelt';
import ScrollArrows from '@/components/PageScroller/ScrollArrows';
import SnapPager from '@/components/PageScroller/SnapPager';
import Post from '@/components/Post';
import { Content } from '@/types';

// A portfolio page: its posts one under another, turned one at a time
// (SnapPager), with the arrows beside them. A post that is also a chapter of
// the home page's story brings the head the same beats and prop as it does
// there (useChapterCues), so it looks the same reached from the menu.
export default function PortfolioPage({ contents }: { contents: Content[] }) {
  const chapters = useMemo(() => contents.map(chapterFor), [contents]);
  const handlers = useChapterCues(chapters);
  return (
    <div className="flex w-full">
      <ScrollArrows />
      <div className="flex min-w-0 flex-1 flex-col gap-[var(--post-gap)]">
        <SnapPager />
        <MediaMelt />
        {contents.map((content, k) => (
          <Post
            key={content.name}
            content={content}
            isFirst={k === 0}
            onShown={handlers[k]}
          />
        ))}
      </div>
    </div>
  );
}
