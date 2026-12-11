'use client';

import { useTranslations } from 'next-intl';
import type { Site } from '@/api/site/validation/site-schema';
import { useGetSessionSpecimensCount } from '@/api/specimen/hooks/use-get-session-specimens-count';
import { Card, CardContent } from '@/components/ui/card';
import ErrorBanner from '@/components/ui/error-banner';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateInTimezone } from '@/utils/format-date-in-timezone';
import CollectorCompositionCard from '@/features/operations/field-user-compliance/components/collector-composition-card';
import CollectorSessionsTable from '@/features/operations/field-user-compliance/components/collector-sessions-table';
import type { ReportingSegment } from '@/features/operations/field-user-compliance/utils/reporting-segment-helpers';
import {
    getCollectorSegmentSessions,
    type CollectorSegmentSession,
    type SiteCollector,
} from '@/features/operations/field-user-compliance/utils/site-collector-helpers';

interface CollectorSheetContentProps {
    site: Site;
    collector: SiteCollector;
    segments: ReportingSegment[];
}

export default function CollectorSheetContent({
    site,
    collector,
    segments,
}: CollectorSheetContentProps) {
    const t = useTranslations('OperationsFieldTeamPerformance');
    const {
        data: getSessionSpecimensCountResult,
        isPending: isGetSessionSpecimensCountPending,
    } = useGetSessionSpecimensCount({
        programId: site.programId,
        siteIds: [site.siteId],
        sessionType: 'SURVEILLANCE',
    });

    if (isGetSessionSpecimensCountPending) {
        return <Skeleton className="m-4 h-96" />;
    }

    if (!getSessionSpecimensCountResult?.ok) {
        return (
            <div className="p-4">
                <ErrorBanner message={t('collectorSheetError')} />
            </div>
        );
    }

    const sessionSpecimenCountBySessionId = new Map(
        getSessionSpecimensCountResult.data.sessions.map(
            sessionSpecimenCount => [
                sessionSpecimenCount.sessionId,
                sessionSpecimenCount,
            ],
        ),
    );
    const segmentSessions: CollectorSegmentSession[] = segments
        .flatMap(segment =>
            getCollectorSegmentSessions(
                segment,
                site.siteId,
                collector.key,
            ).map(session => ({
                session,
                segment,
                specimenCount:
                    sessionSpecimenCountBySessionId.get(session.sessionId)
                        ?.specimenCount ?? 0,
            })),
        )
        .toSorted(
            (firstSegmentSession, secondSegmentSession) =>
                secondSegmentSession.session.collectionDate -
                firstSegmentSession.session.collectionDate,
        );
    const collectorSessionSpecimenCounts = segmentSessions.flatMap(
        ({ session }) =>
            sessionSpecimenCountBySessionId.get(session.sessionId) ?? [],
    );
    const latestSegmentSession = segmentSessions[0]!;

    const statCards = [
        {
            key: 'sessions',
            label: t('sessions'),
            value: segmentSessions.length,
        },
        {
            key: 'specimens',
            label: t('specimens'),
            value: segmentSessions.reduce(
                (total, segmentSession) => total + segmentSession.specimenCount,
                0,
            ),
        },
        {
            key: 'lastSession',
            label: t('lastSession'),
            value: formatDateInTimezone(
                latestSegmentSession.session.collectionDate,
                latestSegmentSession.segment.timezone,
                'MMM d, yyyy',
            ),
        },
    ];

    return (
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
            <div className="grid grid-cols-3 gap-3">
                {statCards.map(statCard => (
                    <Card key={statCard.key} className="border-border/50 py-3">
                        <CardContent className="space-y-1 px-3">
                            <p className="text-muted-foreground text-xs">
                                {statCard.label}
                            </p>
                            <p className="text-lg leading-none font-bold tabular-nums">
                                {statCard.value}
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>
            <CollectorCompositionCard
                sessionSpecimenCounts={collectorSessionSpecimenCounts}
            />
            <CollectorSessionsTable segmentSessions={segmentSessions} />
        </div>
    );
}
