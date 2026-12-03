import { Badge } from '@/components/ui/badge';
import type { SpecimenChangelog } from '@/features/review/specimens-table/types/specimen-changelog';
import { formatDateInTimezone } from '@/utils/format-date-in-timezone';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment } from 'react';
import { useSpecimenPredictionLabel } from '../hooks/use-specimen-prediction-label';

interface SpecimenChangelogTimelineProps {
    scope: SpecimenChangelog['edits'][number]['scope'];
    title: string;
    Icon: LucideIcon;
    edits: SpecimenChangelog['edits'];
    timezone: string;
}

export default function SpecimenChangelogTimeline({
    scope,
    title,
    Icon,
    edits,
    timezone,
}: SpecimenChangelogTimelineProps) {
    const t = useTranslations('SpecimenChangelog');
    const getPredictionLabel = useSpecimenPredictionLabel();
    const headingId = `${scope}-heading`;

    return (
        <section aria-labelledby={headingId} className="space-y-4">
            <div className="flex items-center gap-3">
                <Icon className="text-primary size-5" aria-hidden="true" />
                <h3 id={headingId} className="text-base font-semibold">
                    {title}
                </h3>
                <Badge variant="secondary">{edits.length}</Badge>
            </div>
            <ol className="ml-2 space-y-6 border-l pl-5">
                {edits.map(edit => (
                    <li key={edit.id} className="relative space-y-3">
                        <span
                            className="bg-background absolute top-1.5 -left-[1.61rem] size-3 rounded-full border-2"
                            aria-hidden="true"
                        />
                        <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
                            <span className="text-foreground font-medium">
                                {edit.reviewerName ?? t('unknownReviewer')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <time
                                dateTime={new Date(
                                    edit.createdAt,
                                ).toISOString()}
                            >
                                {formatDateInTimezone(
                                    edit.createdAt,
                                    timezone,
                                    'MMM d, yyyy, h:mm a',
                                )}
                            </time>
                            {edit.scope === 'image' && (
                                <Fragment>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                        {edit.imageNumber !== null
                                            ? t('image', {
                                                  number: edit.imageNumber,
                                              })
                                            : edit.imageId !== undefined
                                              ? t('imageId', {
                                                    id: edit.imageId,
                                                })
                                              : t('unknownImage')}
                                    </span>
                                </Fragment>
                            )}
                        </p>
                        {edit.changes.length === 0 ? (
                            <p className="text-muted-foreground text-sm">
                                {t('unavailableChanges')}
                            </p>
                        ) : (
                            <dl className="space-y-2 text-sm">
                                {edit.changes.map(change => (
                                    <div
                                        key={change.field}
                                        className={
                                            scope === 'image'
                                                ? 'grid gap-1 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-3'
                                                : ''
                                        }
                                    >
                                        <dt
                                            className={
                                                scope === 'image'
                                                    ? 'text-muted-foreground'
                                                    : 'sr-only'
                                            }
                                        >
                                            {t(change.field)}
                                        </dt>
                                        <dd className="flex min-w-0 flex-wrap items-center gap-2">
                                            <span className="bg-destructive/10 text-destructive min-w-0 rounded-md px-2 py-1 break-words line-through">
                                                {change.field === 'specimenId'
                                                    ? change.previousValue
                                                    : getPredictionLabel(
                                                          change.field,
                                                          change.previousValue,
                                                      )}
                                            </span>
                                            <ArrowRight
                                                className="text-muted-foreground size-3.5 shrink-0"
                                                aria-hidden="true"
                                            />
                                            <span className="sr-only">
                                                {t('changedTo')}
                                            </span>
                                            <span className="min-w-0 rounded-md bg-green-50 px-2 py-1 font-medium break-words text-green-800 dark:bg-green-950 dark:text-green-300">
                                                {change.field === 'specimenId'
                                                    ? change.value
                                                    : getPredictionLabel(
                                                          change.field,
                                                          change.value,
                                                      )}
                                            </span>
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        )}
                    </li>
                ))}
            </ol>
        </section>
    );
}
