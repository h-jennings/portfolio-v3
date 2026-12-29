import { IconProps } from '@/app/_utils/types/icon-props';
import * as React from 'react';

export const CloseIcon = React.forwardRef<SVGSVGElement, IconProps>(
  ({ color = 'currentColor', ...props }, forwardedRef) => {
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
        <path
          d='M3 3C4.7 4.9 6 6.2 7.5 7.5C9 6.2 10.3 4.9 12 3M3 12C4.7 10.1 6 8.8 7.5 7.5C9 8.8 10.3 10.1 12 12'
          stroke={color}
          strokeWidth='1.5'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
      </svg>
    );
  },
);

CloseIcon.displayName = 'CloseIcon';
