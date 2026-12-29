import { PATHS } from '@/app/_utils/constants/paths.constants';
import { isPreAgents, type Project } from '@/app/_utils/content';
import { parseTagsToString } from '@/app/_utils/helpers/string.helpers';
import { css, cx } from 'ds/css';
import { linkBox, linkOverlay, stack } from 'ds/patterns';
import Link from 'next/link';
import { skeleton } from '../_styles/skeleton';
import { SparkleSlashIcon } from './icons/SparkleSlashIcon';
import { ProjectImage } from './project-image';

interface ProjectCardProps {
  project: Project;
  sizes?: string;
}
export const ProjectCard = ({ project, sizes = '100vw' }: ProjectCardProps) => {
  const { featuredMediaNarrow, slug, category, name } = project;
  const tagsString = parseTagsToString(category);

  return (
    <div className={linkBox()}>
      <div
        className={stack({
          gap: 's',
          '&:has([data-slot="project-card-link"]:hover) [data-slot="project-card-media"]':
            {
              transform: 'scale(1.02)',
            },
          '&:has([data-slot="project-card-link"]:active) [data-slot="project-card-media"]':
            {
              transform: 'scale(0.98)',
            },
          '&:has([data-slot="project-card-link"]:is(:hover, :focus-visible))': {
            '& [data-slot="pre-agents-label"]': {
              gridTemplateColumns: '1fr',
              opacity: 1,
            },
            '& [data-slot="sparkle"]': {
              transform: 'rotate(90deg)',
            },
          },
        })}
      >
        <div
          className={css({
            transition: 'transform 150ms ease',
            transform: 'scale(1)',
            transformOrigin: 'center',
            rounded: 'card',
            overflow: 'clip',
          })}
          data-slot='project-card-media'
        >
          <div
            className={css({
              rounded: 'card',
              bgColor: 'slate8',
              pos: 'relative',
              overflow: 'hidden',
            })}
          >
            <div className={narrowMediaFrame}>
              <ProjectImage
                src={featuredMediaNarrow.url}
                preload={true}
                alt={featuredMediaNarrow.alt}
                fill
                style={{ objectFit: 'cover' }}
                quality={100}
                sizes={sizes}
              />
            </div>
            {isPreAgents(project) ? (
              <span className={preAgentsChip}>
                <SparkleSlashIcon
                  width={16}
                  height={16}
                  aria-hidden
                  className={preAgentsIcon}
                />
                <span className={preAgentsLabel} data-slot='pre-agents-label'>
                  <span className={css({ minW: 0, overflow: 'hidden' })}>
                    <span
                      className={css({
                        display: 'inline-block',
                        pl: '3xs',
                        pr: '3xs',
                        py: 2,
                      })}
                    >
                      Made before agents
                    </span>
                  </span>
                </span>
              </span>
            ) : null}
          </div>
        </div>
        <div className={css({ px: '3xs' })}>
          <Link
            className={linkOverlay({ display: 'inline-block' })}
            href={`${PATHS.work}/${slug}`}
            data-testid={slug}
            data-slot='project-card-link'
          >
            <h3
              className={css({
                textStyle: 'base',
                textWrap: 'balance',
                lineHeight: 'tight',
                fontSize: '1',
                pb: '3xs',
              })}
            >
              {name}
            </h3>
          </Link>
          <p
            className={css({
              textStyle: 'base',
              color: 'text2',
              fontSize: '1',
            })}
          >
            {tagsString}
          </p>
        </div>
      </div>
    </div>
  );
};

export const ProjectCardLoadingUI = () => {
  return (
    <div className={stack({ gap: 's' })}>
      <div className={cx(skeleton({ type: 'card' }), css({ w: 'full' }))}>
        <div className={narrowMediaFrame} />
      </div>
      <div className={stack({ gap: '3xs' })}>
        <span
          aria-hidden
          className={cx(
            skeleton({ type: 'text' }),
            css({
              display: 'block',
              textStyle: 'base',
              lineHeight: 'tight',
              fontSize: '1',
              color: 'transparent',
              w: '2/3',
            }),
          )}
        >
          H
        </span>
        <span
          aria-hidden
          className={cx(
            skeleton({ type: 'text' }),
            css({
              w: '1/3',
              display: 'block',
              textStyle: 'base',
              color: 'transparent',
              fontSize: '1',
            }),
          )}
        >
          J
        </span>
      </div>
    </div>
  );
};

const narrowMediaFrame = css({
  pos: 'relative',
  w: 'full',
  aspectRatio: '220 / 275',
});

const preAgentsChip = css({
  pos: 'absolute',
  top: '2xs',
  left: '2xs',
  display: 'inline-flex',
  alignItems: 'center',
  h: 24,
  px: 4,
  rounded: 'pill',
  backgroundImage:
    'linear-gradient(to bottom, token(colors.gold3), token(colors.gold6))',
  color: 'gold12',
  fontSize: 12,
  lineHeight: 'tight',
  whiteSpace: 'nowrap',
  '--chip-highlight': 'rgb(255 255 255 / 0.8)',
  boxShadow:
    'inset 0 1px 0 var(--chip-highlight), inset 0 -1px 1px rgb(0 0 0 / 0.12), 0 0 0 0.5px rgb(0 0 0 / 0.2), 0 1px 3px rgb(0 0 0 / 0.3)',
  _dark: {
    backgroundImage:
      'linear-gradient(to bottom, token(colors.gold6), token(colors.gold3))',
    '--chip-highlight': 'rgb(255 255 255 / 0.18)',
  },
});

const preAgentsIcon = css({
  flexShrink: 0,
  filter: 'drop-shadow(0 1px 0 rgb(255 255 255 / 0.7))',
  _dark: {
    filter: 'drop-shadow(0 -1px 0 rgb(0 0 0 / 0.5))',
  },
  '& [data-slot="sparkle"]': {
    transformOrigin: '7.5px 7.5px',
    transition: 'transform 350ms cubic-bezier(0.23, 1, 0.32, 1)',
    _motionReduce: {
      transition: 'none',
    },
  },
});

const preAgentsLabel = css({
  display: 'grid',
  gridTemplateColumns: '0fr',
  opacity: 0,
  transition:
    'grid-template-columns 250ms cubic-bezier(0.23, 1, 0.32, 1), opacity 150ms ease',
  '@media (hover: none)': {
    gridTemplateColumns: '1fr',
    opacity: 1,
  },
  _motionReduce: {
    transition: 'none',
  },
});
