import { css } from 'ds/css';

export const raisedControl = css({
  bgColor: { base: 'slate3', _dark: 'slate4' },
  backgroundImage: 'token(gradients.sheen)',
  backgroundSize: '100% 100%',
  backgroundRepeat: 'no-repeat',
  boxShadow: 'raised',
  transitionProperty:
    'background-color, background-size, box-shadow, translate',
  transitionDuration: '40ms, 200ms, 200ms, 200ms',
  transitionDelay: '0s',
  transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
  '@media (hover: hover) and (pointer: fine)': {
    '&:hover:not(:active)': { bgColor: { base: 'slate4', _dark: 'slate5' } },
  },
  _focusVisible: { boxShadow: 'focus' },
  _active: {
    bgColor: { base: 'slate5', _dark: 'slate2' },
    backgroundSize: '100% 0%',
    boxShadow: 'pressed',
    translate: '0 1px',
    transitionDuration: '60ms',
  },
});

// The negative margin keeps the button's extra height from shrinking the image.
export const closeButton = css({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  h: 28,
  my: -6,
  pl: 12,
  pr: 10,
  rounded: 'pill',
  fontSize: '1',
  lineHeight: 'tight',
  color: 'text1',
  '& svg': {
    boxSize: 12,
    mt: 2,
    color: 'text2',
    transition: 'transform 200ms cubic-bezier(0.23, 1, 0.32, 1)',
    _motionReduce: { transition: 'none' },
  },
  '@media (hover: hover) and (pointer: fine)': {
    '&:hover svg': { transform: 'rotate(90deg)' },
  },
});

export const pillLink = css({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  h: 24,
  my: -4,
  rounded: 'pill',
  fontSize: 12,
  lineHeight: 'tight',
  color: 'text1',
  '& svg': {
    boxSize: 10,
    mt: 1,
    color: 'text2',
    transition: 'transform 200ms cubic-bezier(0.23, 1, 0.32, 1)',
    _motionReduce: { transition: 'none' },
  },
});
