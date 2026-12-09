import * as stylex from '@stylexjs/stylex';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { color } from '~/styles/tokens.stylex';
import { borderRadius, fontSize, fontWeight, lineHeight, spacing } from '~/styles/constants.stylex';
import type { SeasonCoverage } from '~/services/seasons.server';

type SeasonCoveragePageProps = {
  coverage: SeasonCoverage;
};

function formatDate(value: Date | string | null): string {
  if (!value) {
    return '—';
  }
  return new Date(value).toLocaleDateString('fi-FI');
}

export default function SeasonCoveragePage({ coverage }: SeasonCoveragePageProps) {
  const { t } = useTranslation();
  const { season, totalSessions, perType, perSection } = coverage;

  return (
    <div {...stylex.props(styles.page)}>
      <div {...stylex.props(styles.headerWrap)}>
        <Link to={`/seasons/${season.slug}`} {...stylex.props(styles.backLink)}>
          {t('sessions.backToSeason', { name: season.name })}
        </Link>
        <h1 {...stylex.props(styles.title)}>{t('coverage.title', { season: season.name })}</h1>
        <p {...stylex.props(styles.subtitle)}>{t('coverage.subtitle', { count: totalSessions })}</p>
      </div>

      {totalSessions === 0 ? (
        <div {...stylex.props(styles.emptyCard)}>
          <p {...stylex.props(styles.emptyText)}>{t('coverage.emptyState')}</p>
        </div>
      ) : (
        <div {...stylex.props(styles.sections)}>
          {(coverage.hints.staleTypes.length > 0 ||
            coverage.hints.recentRepeats.length > 0 ||
            coverage.hints.lowDiversitySections.length > 0) && (
            <section {...stylex.props(styles.hintsCard)}>
              <h2 {...stylex.props(styles.hintsTitle)}>{t('hints.heading')}</h2>
              <div {...stylex.props(styles.hintsBody)}>
                {coverage.hints.staleTypes.length > 0 && (
                  <div>
                    <h3 {...stylex.props(styles.hintsSubHeading)}>{t('hints.staleHeading')}</h3>
                    <ul {...stylex.props(styles.hintsList)}>
                      {coverage.hints.staleTypes.map(hint => (
                        <li key={hint.typeId}>
                          {t('hints.staleItem', {
                            name: hint.typeName,
                            count: hint.sessionsSinceLastUse,
                          })}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {coverage.hints.recentRepeats.length > 0 && (
                  <div>
                    <h3 {...stylex.props(styles.hintsSubHeading)}>{t('hints.repeatHeading')}</h3>
                    <ul {...stylex.props(styles.hintsList)}>
                      {coverage.hints.recentRepeats.map((hint, idx) => (
                        <li key={`${hint.exerciseId}-${idx}`}>
                          {t('hints.repeatItem', {
                            count: hint.gap,
                            name: hint.exerciseName,
                            gap: hint.gap,
                          })}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {coverage.hints.lowDiversitySections.length > 0 && (
                  <div>
                    <h3 {...stylex.props(styles.hintsSubHeading)}>{t('hints.diversityHeading')}</h3>
                    <ul {...stylex.props(styles.hintsList)}>
                      {coverage.hints.lowDiversitySections.map(hint => (
                        <li key={hint.sectionId}>
                          {t('hints.diversityItem', {
                            section: hint.sectionName,
                            type: hint.uniqueTypeName,
                            count: hint.sessionsInSection,
                          })}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}

          <section>
            <h2 {...stylex.props(styles.sectionHeading)}>{t('coverage.perTypeHeading')}</h2>
            <div {...stylex.props(styles.tableWrap)}>
              <table {...stylex.props(styles.table)}>
                <thead {...stylex.props(styles.theadAlt)}>
                  <tr>
                    <th {...stylex.props(styles.thLeft)}>{t('coverage.colType')}</th>
                    <th {...stylex.props(styles.thRight)}>{t('coverage.colAppearances')}</th>
                    <th {...stylex.props(styles.thRight)}>{t('coverage.colUniqueDrills')}</th>
                    <th {...stylex.props(styles.thRight)}>{t('coverage.colTypeOnly')}</th>
                    <th {...stylex.props(styles.thLeft)}>{t('coverage.colLastSeen')}</th>
                  </tr>
                </thead>
                <tbody>
                  {perType.map(type => (
                    <tr
                      key={type.id}
                      {...stylex.props(
                        styles.tableRow,
                        type.appearances === 0 && styles.tableRowMuted
                      )}
                    >
                      <td {...stylex.props(styles.tdLeft)}>
                        {type.name}
                        {type.appearances === 0 && (
                          <span {...stylex.props(styles.neverBadge)}>
                            {t('coverage.neverUsed')}
                          </span>
                        )}
                      </td>
                      <td {...stylex.props(styles.tdRight)}>{type.appearances}</td>
                      <td {...stylex.props(styles.tdRight)}>{type.uniqueExerciseCount}</td>
                      <td {...stylex.props(styles.tdRight)}>{type.fallbackOnlyCount}</td>
                      <td {...stylex.props(styles.tdLeft)}>{formatDate(type.lastSeen)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 {...stylex.props(styles.sectionHeading)}>{t('coverage.perSectionHeading')}</h2>
            <div {...stylex.props(styles.sectionStack)}>
              {perSection.map(section => {
                // Categories the section no longer covers don't count towards the ratio
                const eligibleTypes = section.types.filter(type => type.eligible);
                const usedCount = eligibleTypes.filter(type => type.appearances > 0).length;
                const totalEligible = eligibleTypes.length;
                return (
                  <div key={section.id} {...stylex.props(styles.sectionCard)}>
                    <div {...stylex.props(styles.sectionHeader)}>
                      <h3 {...stylex.props(styles.sectionName)}>{section.name}</h3>
                      {totalEligible > 0 && (
                        <span {...stylex.props(styles.sectionRatio)}>
                          {t('coverage.sectionCoverageRatio', {
                            used: usedCount,
                            total: totalEligible,
                          })}
                        </span>
                      )}
                    </div>
                    {totalEligible === 0 && (
                      <p {...stylex.props(styles.noEligibleTypes)}>
                        {t('coverage.noEligibleTypes')}
                      </p>
                    )}
                    {section.types.length > 0 && (
                      <table {...stylex.props(styles.table)}>
                        <thead>
                          <tr {...stylex.props(styles.headRowBordered)}>
                            <th {...stylex.props(styles.thLeft)}>{t('coverage.colType')}</th>
                            <th {...stylex.props(styles.thRight)}>
                              {t('coverage.colAppearances')}
                            </th>
                            <th {...stylex.props(styles.thLeft)}>{t('coverage.colLastSeen')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {section.types.map(type => (
                            <tr
                              key={type.id}
                              {...stylex.props(
                                styles.tableRow,
                                type.appearances === 0 && styles.tableRowMuted
                              )}
                            >
                              <td {...stylex.props(styles.tdLeft)}>
                                {type.name}
                                {type.appearances === 0 && (
                                  <span {...stylex.props(styles.neverBadge)}>
                                    {t('coverage.neverUsed')}
                                  </span>
                                )}
                                {!type.eligible && (
                                  <span {...stylex.props(styles.neverBadge)}>
                                    {t('coverage.notInSection')}
                                  </span>
                                )}
                              </td>
                              <td {...stylex.props(styles.tdRight)}>{type.appearances}</td>
                              <td {...stylex.props(styles.tdLeft)}>{formatDate(type.lastSeen)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

const styles = stylex.create({
  page: {
    padding: spacing.lg,
  },
  headerWrap: {
    marginBottom: spacing.lg,
  },
  backLink: {
    color: {
      default: color.textAccent,
      ':hover': color.textAccentHover,
    },
    marginBottom: spacing.md,
    display: 'inline-flex',
    alignItems: 'center',
    textDecoration: 'none',
  },
  title: {
    marginTop: spacing.sm,
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight['3xl'],
    fontWeight: fontWeight.bold,
  },
  subtitle: {
    marginTop: '4px',
    color: color.textMuted,
  },
  emptyCard: {
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
    backgroundColor: color.bgSecondary,
    padding: '2rem',
    textAlign: 'center',
  },
  emptyText: {
    color: color.textSecondary,
  },
  sections: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2.5rem',
  },
  hintsCard: {
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.warningBorder,
    backgroundColor: color.warningBg,
    padding: spacing.md,
  },
  hintsTitle: {
    marginBottom: '12px',
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.semibold,
    color: color.warningText,
  },
  hintsBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.md,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.warningText,
  },
  hintsSubHeading: {
    fontWeight: fontWeight.semibold,
  },
  hintsList: {
    marginTop: '4px',
    listStyle: 'disc',
    paddingLeft: spacing.lg,
  },
  sectionHeading: {
    marginBottom: '12px',
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    fontWeight: fontWeight.semibold,
  },
  tableWrap: {
    overflowX: 'auto',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
  },
  table: {
    width: '100%',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    borderCollapse: 'collapse',
  },
  theadAlt: {
    backgroundColor: color.bgSecondary,
  },
  thLeft: {
    paddingBlock: spacing.sm,
    paddingInline: '12px',
    textAlign: 'left',
    fontWeight: fontWeight.medium,
    color: color.textSecondary,
  },
  thRight: {
    paddingBlock: spacing.sm,
    paddingInline: '12px',
    textAlign: 'right',
    fontWeight: fontWeight.medium,
    color: color.textSecondary,
  },
  headRowBordered: {
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: color.borderLight,
  },
  tableRow: {
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    borderTopColor: color.borderLight,
  },
  tableRowMuted: {
    color: color.iconMuted,
  },
  tdLeft: {
    paddingBlock: spacing.sm,
    paddingInline: '12px',
  },
  tdRight: {
    paddingBlock: spacing.sm,
    paddingInline: '12px',
    textAlign: 'right',
  },
  neverBadge: {
    marginLeft: spacing.sm,
    display: 'inline-block',
    borderRadius: borderRadius.sm,
    backgroundColor: color.warningBadgeBg,
    paddingInline: spacing.sm,
    paddingBlock: '2px',
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: color.warningTextStrong,
  },
  sectionStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.md,
  },
  sectionCard: {
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: color.borderLight,
    overflow: 'hidden',
  },
  sectionHeader: {
    backgroundColor: color.bgSecondary,
    paddingInline: '12px',
    paddingBlock: spacing.sm,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionName: {
    fontWeight: fontWeight.semibold,
  },
  sectionRatio: {
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: color.textMuted,
  },
  noEligibleTypes: {
    padding: '12px',
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textFaint,
  },
});
