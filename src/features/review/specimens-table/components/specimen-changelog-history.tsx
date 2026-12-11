import type { SpecimenChangelog } from '@/features/review/specimens-table/types/specimen-changelog';
import { SkeletonList } from '@/components/ui/skeleton-list';
import { formatDateInTimezone } from '@/utils/format-date-in-timezone';
import { ArrowRight, FlaskConical, History, Pencil, Tag } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment } from 'react';
import { useSpecimenPredictionLabel } from '@/features/review/specimens-table/hooks/use-specimen-prediction-label';

type SpecimenEdit = SpecimenChangelog['edits'][number];

interface SpecimenChangelogHistoryProps {
    changelog?: SpecimenChangelog;
}

const historyGroups = [
    { scope: 'specimen', label: 'specimenId', Icon: Tag },
    { scope: 'image', label: 'visualVerification', Icon: Pencil },
    { scope: 'lab', label: 'labResults', Icon: FlaskConical },
] as const;

export default function SpecimenChangelogHistory({
    changelog,
}: SpecimenChangelogHistoryProps) {
    const t = useTranslations('SpecimenChangelog');
    const getPredictionLabel = useSpecimenPredictionLabel();

    if (!changelog) return <SkeletonList count={3} height="lg" width="full" />;

    if (changelog.edits.length === 0) {
        return (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
                <History
                    className="text-muted-foreground size-7"
                    aria-hidden="true"
                />
                <p className="text-sm font-medium">{t('noHistory')}</p>
            </div>
        );
    }

    const editsNewestFirst = [...changelog.edits].sort(
        (first, second) =>
            second.createdAt - first.createdAt || second.id - first.id,
    );

    function getImageLabel(edit: Extract<SpecimenEdit, { scope: 'image' }>) {
        if (edit.imageNumber !== null)
            return t('image', { number: edit.imageNumber });
        if (edit.imageId !== undefined)
            return t('imageId', { id: edit.imageId });
        return t('unknownImage');
    }

    function formatChangeValue(
        field: SpecimenEdit['changes'][number]['field'],
        value: string | null,
    ) {
        if (field === 'morphSex') return getPredictionLabel('sex', value);
        if (field === 'morphAbdomenStatus')
            return getPredictionLabel('abdomenStatus', value);
        return field === 'specimenId' ||
            field === 'molecularSpecies' ||
            field === 'morphSpecies'
            ? (value ?? '—')
            : getPredictionLabel(field, value);
    }

    return (
        <div className="space-y-6">
            <p className="text-muted-foreground text-xs">
                {t('timezone', { timezone: changelog.timezone })}
            </p>
            {historyGroups.map(({ scope, label, Icon }) => {
                const groupEdits = editsNewestFirst.filter(
                    edit => edit.scope === scope,
                );
                if (groupEdits.length === 0) return null;
                return (
                    <section
                        key={scope}
                        aria-labelledby={`${scope}-history-heading`}
                        className="space-y-3"
                    >
                        <div className="flex items-center gap-2">
                            <Icon
                                className="text-primary size-4"
                                aria-hidden="true"
                            />
                            <h3
                                id={`${scope}-history-heading`}
                                className="text-sm font-semibold"
                            >
                                {t(label)}
                            </h3>
                            <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-medium">
                                {groupEdits.length}
                            </span>
                        </div>
                        <ol className="ml-2 space-y-4 border-l pl-5">
                            {groupEdits.map(edit => (
                                <li
                                    key={edit.id}
                                    className="relative space-y-2"
                                >
                                    <span
                                        className="bg-background absolute top-1 -left-[1.61rem] size-2.5 rounded-full border-2"
                                        aria-hidden="true"
                                    />
                                    <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
                                        <span className="text-foreground font-medium">
                                            {edit.reviewerName ??
                                                t('unknownReviewer')}
                                        </span>
                                        <span aria-hidden="true">·</span>
                                        <time
                                            dateTime={new Date(
                                                edit.createdAt,
                                            ).toISOString()}
                                        >
                                            {formatDateInTimezone(
                                                edit.createdAt,
                                                changelog.timezone,
                                                'MMM d, yyyy, h:mm a',
                                            )}
                                        </time>
                                        {edit.scope === 'image' && (
                                            <Fragment>
                                                <span aria-hidden="true">
                                                    ·
                                                </span>
                                                <span>
                                                    {getImageLabel(edit)}
                                                </span>
                                            </Fragment>
                                        )}
                                    </p>
                                    {edit.changes.length === 0 ? (
                                        <p className="text-muted-foreground text-sm">
                                            {t('unavailableChanges')}
                                        </p>
                                    ) : (
                                        <dl className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 text-sm">
                                            {edit.changes.map(change => (
                                                <Fragment key={change.field}>
                                                    <dt className="text-muted-foreground">
                                                        {t(change.field)}
                                                    </dt>
                                                    <dd className="flex min-w-0 flex-wrap items-center gap-2">
                                                        <span className="bg-destructive/10 text-destructive min-w-0 rounded-md px-2 py-0.5 break-words line-through">
                                                            {formatChangeValue(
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
                                                        <span className="min-w-0 rounded-md bg-green-50 px-2 py-0.5 font-medium break-words text-green-800 dark:bg-green-950 dark:text-green-300">
                                                            {formatChangeValue(
                                                                change.field,
                                                                change.value,
                                                            )}
                                                        </span>
                                                    </dd>
                                                </Fragment>
                                            ))}
                                        </dl>
                                    )}
                                </li>
                            ))}
                        </ol>
                    </section>
                );
            })}
        </div>
    );
}
