import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '@ui-sdk/react/scroll-area';
import { css, cx } from 'ds/css';
import * as React from 'react';

const SCROLLBAR_SIZE = 10;

interface HorizontalScrollAreaProps {
  className?: string;
  contentClassName?: string;
  children: React.ReactNode;
}

// Children opt into snapping with `scrollSnapAlign`.
export const HorizontalScrollArea = ({
  className,
  contentClassName,
  children,
}: HorizontalScrollAreaProps) => {
  return (
    <ScrollArea className={cx(root, className)}>
      <ScrollAreaViewport className={viewport}>
        <ScrollAreaContent className={cx(content, contentClassName)}>
          {children}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar orientation='horizontal' className={scrollbar}>
        <ScrollAreaThumb className={thumb} />
      </ScrollAreaScrollbar>
    </ScrollArea>
  );
};

const root = css({
  border: 'none',
  rounded: 'none',
  fontSize: 'inherit',
});

const viewport = css({
  w: 'full',
  h: 'full',
  scrollSnapType: 'x mandatory',
  bp2Down: {
    // The scroll area sets these on its root and they don't inherit by default.
    '--scroll-area-overflow-x-start': 'inherit',
    '--scroll-area-overflow-x-end': 'inherit',
    '--fade-start':
      'min(var(--spacing-s), var(--scroll-area-overflow-x-start, 0px))',
    '--fade-end': 'min(40px, var(--scroll-area-overflow-x-end, 0px))',
    maskImage:
      'linear-gradient(to right, transparent, #000 var(--fade-start), #000 calc(100% - var(--fade-end)), rgb(0 0 0 / 0.74) calc(100% - var(--fade-end) * 0.7), rgb(0 0 0 / 0.26) calc(100% - var(--fade-end) * 0.3), transparent)',
  },
});

const content = css({
  p: 0,
});

const scrollbar = css({
  h: SCROLLBAR_SIZE,
  p: 2,
  rounded: 'pill',
  visibility: 'visible',
  opacity: 0,
  transition: 'opacity 150ms ease, background-color 150ms ease',
  '&[data-visible]': {
    opacity: 1,
  },
  '@media (hover: hover) and (pointer: fine)': {
    _hover: { bgColor: 'slate4' },
    '&:hover [data-slot=scroll-area-thumb]': { bgColor: 'slate11' },
  },
  _motionReduce: {
    transition: 'none',
  },
});

const thumb = css({
  pos: 'relative',
  bgColor: 'slate9',
  rounded: 'pill',
  transition: 'background-color 150ms ease',
  '&[data-dragging]': {
    bgColor: 'slate11',
  },
  _motionReduce: {
    transition: 'none',
  },
  _before: {
    content: '""',
    pos: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    w: '100%',
    h: '100%',
    minW: 44,
    minH: 44,
  },
});
