'use client';
import { css } from 'ds/css';
import { useReducedMotion } from 'motion/react';
import dynamic from 'next/dynamic';
import * as React from 'react';
import { ErrorBoundary } from 'react-error-boundary';

const TideCanvas = dynamic(() => import('./tide-canvas'), { ssr: false });

export const TideStage = ({ children }: React.PropsWithChildren) => {
  const pageRef = React.useRef<HTMLDivElement>(null);
  const artRef = React.useRef<HTMLDivElement>(null);
  const isNear = useInView(artRef, '600px');
  const isVisible = useInView(artRef, '-1px');
  const [isLoaded, setIsLoaded] = React.useState(false);
  const still = useReducedMotion() === true;

  if (isNear && !isLoaded) setIsLoaded(true);

  return (
    <>
      <div ref={pageRef} className={page}>
        {children}
      </div>
      <div ref={artRef} className={art} aria-hidden>
        <div className={canvas}>
          {isLoaded ? (
            <ErrorBoundary fallback={null}>
              <TideCanvas
                pageRef={pageRef}
                artRef={artRef}
                active={isVisible}
                still={still}
              />
            </ErrorBoundary>
          ) : null}
        </div>
      </div>
    </>
  );
};

const useInView = (
  ref: React.RefObject<HTMLElement | null>,
  margin: string,
) => {
  const [inView, setInView] = React.useState(false);

  React.useEffect(() => {
    if (ref.current == null) return;
    const observer = new IntersectionObserver(
      (entries) => setInView(entries.at(-1)?.isIntersecting ?? false),
      { rootMargin: margin },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, margin]);

  return inView;
};

const page = css({
  pos: 'relative',
  zIndex: 1,
});

const art = css({
  pos: 'relative',
  h: { base: 190, bp1: 240 },
  pointerEvents: 'none',
});

const canvas = css({
  pos: 'absolute',
  insetInline: 0,
  bottom: 0,
  h: 'calc(100% + 200px)',
});
