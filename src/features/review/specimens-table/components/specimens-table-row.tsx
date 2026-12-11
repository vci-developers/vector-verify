'use client';

import { SPECIMEN_CLASSIFICATION_AXES } from '@/features/review/specimens-table/utils/get-app-prediction';
import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import type { Session } from '@/api/session/validation/session-schema';
import type { Site } from '@/api/site/validation/site-schema';
import type { CollectionCycle } from '@/api/collection-cycle/validation/collection-cycle-schema';
import type { SpecimenChangelog } from '@/features/review/specimens-table/types/specimen-changelog';
import { useSpecimenPredictionLabel } from '@/features/review/specimens-table/hooks/use-specimen-prediction-label';
import { TableCell, TableRow } from '@/components/ui/table';
import Link from 'next/link';
import { buildReviewUnitHref } from '../utils/build-review-unit-href';
import SpecimenChangesButton from './specimen-changes-button';
import type { SpecimenReviewTab } from '@/features/review/specimens-table/types/specimen-review';
import { getSiteDisplayName } from '@/lib/location/get-site-display-name';
import { useTranslations } from 'next-intl';
import PredictionTableCell from './prediction-table-cell';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Fragment } from 'react';

interface SpecimensTableRowProps {
    specimen: Specimen;
    changelog?: SpecimenChangelog;
    reviewLogsError: boolean;
    session?: Session;
    site?: Site;
    collectionCycle?: CollectionCycle;
    hasCollectionCycles: boolean;
    isLabResultsExpanded: boolean;
    onOpen: (tab: SpecimenReviewTab) => void;
}
export default function SpecimensTableRow({
    specimen,
    changelog,
    reviewLogsError,
    session,
    site,
    collectionCycle,
    hasCollectionCycles,
    isLabResultsExpanded,
    onOpen,
}: SpecimensTableRowProps) {
    const t = useTranslations('ReviewSpecimens');
    const timezone = collectionCycle?.timezone ?? undefined;
    const tSessions = useTranslations('ReviewSessionsTable');
    const getPredictionLabel = useSpecimenPredictionLabel();
    const imageCount = specimen.images?.length ?? 0;
    const reviewUnitHref =
        session && (!hasCollectionCycles || session.collectionCycleId !== null)
            ? buildReviewUnitHref(session, { timezone })
            : undefined;
    const siteDisplayName = site
        ? getSiteDisplayName(site) || '—'
        : String(session?.siteId ?? '—');
    return (
        <TableRow className="cursor-pointer" onClick={() => onOpen('details')}>
            <TableCell className="bg-background sticky left-0 border-r">
                <Button
                    type="button"
                    variant="link"
                    className="h-auto cursor-pointer p-0"
                >
                    {specimen.specimenId.trim() || '—'}
                </Button>
            </TableCell>
            <TableCell>
                {collectionCycle
                    ? tSessions('cycleNumber', {
                          cycleNumber: collectionCycle.cycleNumber,
                      })
                    : tSessions('unassigned')}
            </TableCell>
            <TableCell>
                {reviewUnitHref ? (
                    <Link
                        href={reviewUnitHref}
                        className="text-primary hover:underline"
                        onClick={event => event.stopPropagation()}
                    >
                        {specimen.sessionId}
                    </Link>
                ) : (
                    specimen.sessionId
                )}
            </TableCell>
            <TableCell>{siteDisplayName}</TableCell>
            {SPECIMEN_CLASSIFICATION_AXES.map(field => (
                <PredictionTableCell
                    key={field}
                    image={specimen.thumbnailImage}
                    field={field}
                />
            ))}
            <TableCell>{specimen.morphSpecies || '—'}</TableCell>
            {isLabResultsExpanded && (
                <Fragment>
                    <TableCell>
                        {getPredictionLabel('sex', specimen.morphSex)}
                    </TableCell>
                    <TableCell>
                        {getPredictionLabel(
                            'abdomenStatus',
                            specimen.morphAbdomenStatus,
                        )}
                    </TableCell>
                </Fragment>
            )}
            <TableCell>{specimen.molecularSpecies || '—'}</TableCell>
            <TableCell>{imageCount}</TableCell>
            <TableCell onClick={event => event.stopPropagation()}>
                {!session ? (
                    t('accessError')
                ) : reviewLogsError ? (
                    <span role="alert">{t('logsError')}</span>
                ) : !changelog ? (
                    <Skeleton height="sm" width="xs" className="mx-auto" />
                ) : (
                    <SpecimenChangesButton
                        specimenId={specimen.specimenId}
                        changeCount={changelog.edits.length}
                        onClick={() => onOpen('history')}
                    />
                )}
            </TableCell>
        </TableRow>
    );
}
