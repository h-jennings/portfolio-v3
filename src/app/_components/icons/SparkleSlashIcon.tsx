import { IconProps } from '@/app/_utils/types/icon-props';
import * as React from 'react';

export const SparkleSlashIcon = React.forwardRef<SVGSVGElement, IconProps>(
  ({ color = 'currentColor', ...props }, forwardedRef) => {
    const maskId = React.useId();

    return (
      <svg
        width='15'
        height='15'
        viewBox='0 0 15 15'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
        {...props}
        ref={forwardedRef}
      >
        <mask id={maskId} maskUnits='userSpaceOnUse' width='15' height='15'>
          <path d='M0 0H15V15H0V0Z' fill='white' />
          <path d='M1 1L14 14' stroke='black' strokeWidth='2.7' />
        </mask>
        <g mask={`url(#${maskId})`}>
          <path
            d='M7.5 0.5C8.6 4.1 10.9 6.4 14.5 7.5C10.9 8.6 8.6 10.9 7.5 14.5C6.4 10.9 4.1 8.6 0.5 7.5C4.1 6.4 6.4 4.1 7.5 0.5Z'
            fill={color}
            data-slot='sparkle'
          />
        </g>
        <path
          d='M2.5 2.5L12.5 12.5'
          stroke={color}
          strokeWidth='1.1'
          strokeLinecap='round'
        />
      </svg>
    );
  },
);

SparkleSlashIcon.displayName = 'SparkleSlashIcon';
