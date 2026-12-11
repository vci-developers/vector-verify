'use client';

import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import type { Session } from '@/api/session/validation/session-schema';
import type { Site } from '@/api/site/validation/site-schema';
import type { ReviewLog } from '@/api/review-log/validation/review-log-schema';
import { TableCell, TableRow } from '@/components/ui/table';
import Link from 'next/link';
import { buildReviewUnitHref } from '../utils/build-review-unit-href';
import SpecimenImagePreview from './specimen-image-preview';
import SpecimenReviewLink from './specimen-review-link';
import SpecimenChangelogDrawer from './specimen-changelog-drawer';
import { buildSpecimenChangelog } from '../utils/build-specimen-changelog';
import { getSiteDisplayName } from '@/lib/location/get-site-display-name';
import { useTranslations } from 'next-intl';
import { useSpecimenPredictionLabel } from '../hooks/use-specimen-prediction-label';
import MolecularSpeciesEditor from './molecular-species-editor';
import MorphEditor from './morph-editor';

interface SpecimensTableRowProps {
    backQueryString?: string;
    specimen: Specimen;
    reviewLogs?: ReviewLog[];
    reviewLogsError: boolean;
    session?: Session;
    site?: Site;
    cycleNumber?: number;
    hasCollectionCycles: boolean;
    timezone?: string;
}
export default function SpecimensTableRow({
    backQueryString,
    specimen,
    reviewLogs,
    reviewLogsError,
    session,
    site,
    cycleNumber,
    hasCollectionCycles,
    timezone,
}: SpecimensTableRowProps) {
    const t = useTranslations('ReviewSpecimens');
    const tSessions = useTranslations('ReviewSessionsTable');
    const getPredictionLabel = useSpecimenPredictionLabel();
    const imageCount = specimen.images?.length ?? 0;
    const prediction = specimen.thumbnailImage;
    const reviewUnitHref =
        session && (!hasCollectionCycles || session.collectionCycleId !== null)
            ? buildReviewUnitHref(session, { timezone, backQueryString })
            : undefined;
    const siteDisplayName = site
        ? getSiteDisplayName(site) || '—'
        : String(session?.siteId ?? '—');
    return (
        <TableRow>
            <TableCell>
                {cycleNumber !== undefined
                    ? tSessions('cycleNumber', { cycleNumber })
                    : tSessions('unassigned')}
            </TableCell>
            <TableCell>
                <span className="inline-flex items-center gap-1">
                    {specimen.specimenId.trim() || '—'}
                    {imageCount > 0 && (
                        <SpecimenImagePreview specimen={specimen} />
                    )}
                </span>
            </TableCell>
            <TableCell>
                {reviewUnitHref ? (
                    <Link
                        href={reviewUnitHref}
                        className="text-primary hover:underline"
                    >
                        {specimen.sessionId}
                    </Link>
                ) : (
                    specimen.sessionId
                )}
            </TableCell>
            <TableCell>{siteDisplayName}</TableCell>
            <TableCell>{prediction?.species || '—'}</TableCell>
            <TableCell>{getPredictionLabel('sex', prediction?.sex)}</TableCell>
            <TableCell>
                {getPredictionLabel('abdomenStatus', prediction?.abdomenStatus)}
            </TableCell>
            <TableCell>{imageCount}</TableCell>
            <TableCell>
                {!session ? (
                    t('accessError')
                ) : reviewLogsError ? (
                    <span role="alert">{t('logsError')}</span>
                ) : !reviewLogs ? (
                    t('loading')
                ) : (
                    <SpecimenChangelogDrawer
                        siteDisplayName={siteDisplayName}
                        changelog={buildSpecimenChangelog(
                            specimen,
                            session.siteId,
                            timezone ?? 'UTC',
                            reviewLogs,
                        )}
                    />
                )}
            </TableCell>
            <TableCell className="border-l">
                {specimen.morphSpecies || '—'}
            </TableCell>
            <TableCell>
                {getPredictionLabel('sex', specimen.morphSex)}
            </TableCell>
            <TableCell>
                {getPredictionLabel(
                    'abdomenStatus',
                    specimen.morphAbdomenStatus,
                )}
            </TableCell>
            <TableCell className="border-r">
                <MorphEditor specimen={specimen} />
            </TableCell>
            <TableCell>
                <MolecularSpeciesEditor specimen={specimen} />
            </TableCell>
            <TableCell>
                {session ? (
                    <SpecimenReviewLink
                        backQueryString={backQueryString}
                        session={session}
                        specimenId={specimen.id}
                        hasCollectionCycles={hasCollectionCycles}
                        timezone={timezone}
                    />
                ) : (
                    t('accessError')
                )}
            </TableCell>
        </TableRow>
    );
}
