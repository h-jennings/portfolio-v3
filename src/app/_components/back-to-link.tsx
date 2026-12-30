import ArrowLeftIcon from '@/app/_components/icons/ArrowLeftIcon';
import { pillLink, raisedControl } from '@/app/_styles/raised-control';
import { css, cx } from 'ds/css';
import { flex } from 'ds/patterns';
import Link from 'next/link';
import * as React from 'react';

interface BackToLinkProps {
  href: string;
}

export const BackToLink = ({
  children,
  href,
}: React.PropsWithChildren<BackToLinkProps>) => {
  return (
    <div className={flex({ mb: 'm' })}>
      <Link href={href} className={cx(pillLink, backLink, raisedControl)}>
        <ArrowLeftIcon aria-hidden />
        {children}
      </Link>
    </div>
  );
};

const backLink = css({
  pl: 8,
  pr: 10,
  '@media (hover: hover) and (pointer: fine)': {
    '&:hover svg': { transform: 'translateX(-2px)' },
  },
});
