import { ComponentPreview } from '@/app/_components/component-preview';
import ArrowRightIcon from '@/app/_components/icons/ArrowRightIcon';
import { pillLink, raisedControl } from '@/app/_styles/raised-control';
import { PATHS } from '@/app/_utils/constants/paths.constants';
import {
  getAllComponents,
  getAllProjects,
  getAllWritings,
} from '@/app/_utils/content';
import {
  parseDateToLongDateString,
  sortArrayByDateDesc,
} from '@/app/_utils/helpers/date.helpers';
import { css, cx } from 'ds/css';
import { flex, grid, stack } from 'ds/patterns';
import { link } from 'ds/recipes';
import Link from 'next/link';

import { ProjectCard } from '@/app/_components/project-card';
import { HorizontalScrollArea } from '@/app/_components/scroll-area';

export default function Home() {
  return (
    <div>
      <h1 className={css({ srOnly: true })}>Home</h1>
      <div className={stack({ gap: '3xl' })}>
        <IntroductionSection />
        <ExperienceSection />
        <WorkSection>
          <ProjectGrid />
        </WorkSection>
        <ComponentsSection />
        <WritingsSection />
        <ConnectSection />
      </div>
    </div>
  );
}

const IntroductionSection = () => {
  return (
    <section className={stack({ gap: 'm' })}>
      <h2
        className={css({
          textStyle: 'serif',
          lineHeight: 'tight',
        })}
        aria-label='Who is Hunter Jennings'
      >
        Hunter Jennings{' '}
      </h2>

      <p className={css({ textStyle: 'body', textWrap: 'pretty' })}>
        UI engineer comfortable working across the stack, with a passion for
        crafting polished interfaces and designs that scale. Currently working
        as a Senior Frontend Developer at{' '}
        <Link
          className={cx(link({ color: 'accent' }), inlineLink)}
          href={PATHS.hyper}
        >
          Hyper Solutions
        </Link>
        .
      </p>
    </section>
  );
};

const inlineLink = css({
  textDecorationLine: 'underline',
  textDecorationThickness: '1px',
  textUnderlineOffset: '3px',
  textDecorationColor: 'gold8',
  _hover: { textDecorationColor: 'gold11' },
});

const ExperienceSection = () => {
  return (
    <section className={stack({ gap: 'm' })}>
      <h2 className={css({ textStyle: 'base', lineHeight: 'tight' })}>
        Experience
      </h2>
      <p className={css({ textStyle: 'body', textWrap: 'pretty' })}>
        My experience spans a variety of team sizes, industries, and technical
        challenges, giving me a broad perspective on what it takes to build and
        ship great products.
      </p>
    </section>
  );
};

const WorkSection = ({ children }: { children?: React.ReactNode }) => {
  return (
    <section className={stack({ gap: 's' })}>
      <div className={flex({ justify: 'space-between', align: 'center' })}>
        <h2 className={css({ textStyle: 'base', lineHeight: 'tight' })}>
          Selected work
        </h2>
        <ArrowLink href={PATHS.work}>view all</ArrowLink>
      </div>
      {children}
    </section>
  );
};

const ProjectGrid = () => {
  const projects = getAllProjects(3);

  return (
    <HorizontalScrollArea
      className={scrollRootBleedStyles}
      contentClassName={cardScrollContentStyles}
    >
      <div
        className={flex({
          mb: { base: 'l', bp2: 'none' },
          wrap: 'nowrap',
          direction: 'row',
        })}
      >
        {projects.map((project) => {
          return (
            <div key={project.slug} className={cardWrapper}>
              <ProjectCard
                project={project}
                sizes='(max-width: 590px) 90vw, (max-width: 767px) 45vw, 220px'
              />
            </div>
          );
        })}
      </div>
    </HorizontalScrollArea>
  );
};

const cardWrapper = css({
  minW: { base: '90%', bp1: '45%', bp2: '220px' },
  ml: 's',
  scrollSnapAlign: 'start',
  scrollMarginInlineStart: { base: 's', bp2: '3xs' },
  _firstOfType: { ml: 'none' },
  bp2Down: {
    pos: 'relative',
    _lastOfType: {
      _after: {
        content: '""',
        pos: 'absolute',
        top: 0,
        left: '100%',
        w: 'var(--spacing-s)',
        h: '1px',
      },
    },
  },
});

const scrollRootBleedStyles = css({
  marginInline: { base: '-s', bp2: '-3xs' },
  w: {
    base: 'calc(100% + var(--spacing-s) * 2)',
    bp2: 'calc(100% + var(--spacing-3xs) * 2)',
  },
});

const cardScrollContentStyles = css({
  px: { base: 's', bp2: '3xs' },
  py: '2xs',
});

const ComponentsSection = () => {
  const components = getAllComponents(3);

  if (components.length === 0) return null;

  return (
    <section className={stack({ gap: 's' })}>
      <div className={flex({ justify: 'space-between', align: 'center' })}>
        <h2 className={css({ textStyle: 'base', lineHeight: 'tight' })}>
          Components
        </h2>
        <ArrowLink href={PATHS.components}>view all</ArrowLink>
      </div>
      <HorizontalScrollArea
        className={scrollRootBleedStyles}
        contentClassName={cardScrollContentStyles}
      >
        <div
          className={flex({
            mb: { base: 'l', bp2: 'none' },
            wrap: 'nowrap',
            direction: 'row',
          })}
        >
          {components.map((component) => (
            <div key={component.slug} className={cardWrapper}>
              <Link
                href={`${PATHS.components}/${component.slug}`}
                className={componentCardLink}
              >
                <ComponentPreview
                  preview={component.preview}
                  sizes='(max-width: 590px) 90vw, (max-width: 767px) 45vw, 220px'
                />
                <h3 className={componentCardTitle}>{component.title}</h3>
              </Link>
            </div>
          ))}
        </div>
      </HorizontalScrollArea>
    </section>
  );
};

const componentCardLink = css({
  display: 'block',
  color: 'inherit',
  textDecoration: 'none',
  transform: 'scale(1)',
  transformOrigin: 'center',
  willChange: 'transform',
  transition: 'transform 150ms ease',
  _hover: {
    transform: 'scale(1.02)',
  },
  _active: {
    transform: 'scale(0.98)',
  },
});

const componentCardTitle = css({
  textStyle: 'base',
  fontSize: '1',
  lineHeight: 'tight',
  mt: 's',
  px: '3xs',
  pb: '3xs',
});

const WritingsSection = () => {
  const writings = sortArrayByDateDesc(getAllWritings());
  const hasWritings = writings.length > 0;

  if (!hasWritings) return null;

  return (
    <section className={stack({ gap: 'm' })}>
      <div className={flex({ justify: 'space-between', align: 'center' })}>
        <h2 className={css({ textStyle: 'base', lineHeight: 'tight' })}>
          Writing
        </h2>
        <ArrowLink href={PATHS.writing}>view all</ArrowLink>
      </div>
      <ul className={stack({ gap: 'm' })}>
        {writings.map(({ slug, title, date }) => {
          return (
            <li
              className={cx(stack({ gap: '3xs' }), writingsListItem)}
              key={slug}
            >
              <div className={css({ textStyle: 'body' })}>
                <Link
                  href={`${PATHS.writing}/${slug}`}
                  className={cx(link(), css({ fontSize: '1' }))}
                >
                  {title}
                </Link>
              </div>
              <time
                className={css({
                  textStyle: 'serif',
                  fontSize: '1',
                })}
              >
                {parseDateToLongDateString(date)}
              </time>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

const writingsListItem = css({
  pos: 'relative',
  _after: {
    content: '" "',
    w: 'full',
    h: 0,
    borderTop: '1px dashed {colors.slate8}',
    pos: 'absolute',
    bottom: 'calc((var(--spacing-m) / 2) * -1)',
    left: 0,
  },
});

const ArrowLink = ({
  href,
  children,
}: React.PropsWithChildren<{ href: string }>) => {
  return (
    <Link href={href} className={cx(pillLink, arrowLink, raisedControl)}>
      {children}
      <ArrowRightIcon aria-hidden />
    </Link>
  );
};

const arrowLink = css({
  pl: 10,
  pr: 8,
  '@media (hover: hover) and (pointer: fine)': {
    '&:hover svg': { transform: 'translateX(2px)' },
  },
});

const ConnectSection = () => {
  return (
    <section className={stack({ gap: 'm' })}>
      <h2 className={css({ textStyle: 'base', lineHeight: 'tight' })}>
        Connect
      </h2>
      <div className={stack({ gap: 'xl' })}>
        <p className={css({ textStyle: 'body', textWrap: 'pretty' })}>
          I&apos;m not currently looking for new opportunities, but feel free to
          reach out if you&apos;d like&mdash;I&apos;m always happy to hear from
          folks.
        </p>
        <ul className={stack({ gap: 's' })}>
          <ConnectLinkListItem label='Twitter'>
            <ConnectListLink href={PATHS.twitter}>
              @jennings_hunter
            </ConnectListLink>
          </ConnectLinkListItem>
          <ConnectLinkListItem label='Email'>
            <ConnectListLink href={PATHS.email}>
              jenningsdhunter@gmail.com
            </ConnectListLink>
          </ConnectLinkListItem>
          <ConnectLinkListItem label='GitHub'>
            <ConnectListLink href={PATHS.github}>h-jennings</ConnectListLink>
          </ConnectLinkListItem>
          <ConnectLinkListItem label='LinkedIn'>
            <ConnectListLink href={PATHS.linkedin}>
              jennings-hunter
            </ConnectListLink>
          </ConnectLinkListItem>
        </ul>
      </div>
    </section>
  );
};

interface ConnectLinkListItemProps {
  label: string;
}

const ConnectLinkListItem = ({
  label,
  children,
}: React.PropsWithChildren<ConnectLinkListItemProps>) => {
  return (
    <li className={grid({ columns: 3, alignItems: 'center', gap: 's' })}>
      <h3
        className={css({
          textStyle: 'base',
          fontSize: '1',
          lineHeight: 'tight',
        })}
      >
        {label}
      </h3>
      <div style={{ gridColumn: '2 / span 2' }}>
        <div className={flex({ align: 'center', minH: '24px' })}>
          {children}
        </div>
      </div>
    </li>
  );
};

const ConnectListLink = ({
  children,
  href,
}: React.PropsWithChildren<{ href: string }>) => {
  return (
    <Link
      className={cx(
        link({
          color: 'secondary',
        }),
        css({ display: 'inline-block', lineHeight: 'tight', fontSize: '1' }),
      )}
      href={href}
    >
      {children}
    </Link>
  );
};
