'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ColumnDef } from '@tanstack/react-table';
import { Card, CardContent } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table-column-header';
import { buildReviewUnitHref } from '@/lib/review/build-review-unit-href';
import { formatDateInTimezone } from '@/utils/format-date-in-timezone';
import ReportingSegmentLabel from '@/features/operations/field-user-compliance/components/reporting-segment-label';
import type { CollectorSegmentSession } from '@/features/operations/field-user-compliance/utils/site-collector-helpers';

interface CollectorSessionsTableProps {
    segmentSessions: CollectorSegmentSession[];
}

export default function CollectorSessionsTable({
    segmentSessions,
}: CollectorSessionsTableProps) {
    const t = useTranslations('OperationsFieldTeamPerformance');
    const columns: ColumnDef<CollectorSegmentSession, string | number>[] = [
        {
            id: 'collectionDate',
            accessorFn: ({ session }) => session.collectionDate,
            header: ({ column }) => (
                <DataTableColumnHeader
                    column={column}
                    title={t('dateColumn')}
                />
            ),
            cell: ({ row: { original } }) =>
                formatDateInTimezone(
                    original.session.collectionDate,
                    original.segment.timezone,
                    'MMM d, yyyy',
                ),
        },
        {
            id: 'collectionCycle',
            accessorFn: ({ segment }) => segment.startDate,
            header: ({ column }) => (
                <DataTableColumnHeader
                    column={column}
                    title={t('segmentColumn', {
                        kind: segmentSessions[0]?.segment.kind ?? 'cycle',
                    })}
                />
            ),
            cell: ({ row: { original } }) => (
                <ReportingSegmentLabel segment={original.segment} />
            ),
        },
        {
            id: 'specimenCount',
            accessorFn: ({ specimenCount }) => specimenCount,
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title={t('specimens')} />
            ),
        },
        {
            id: 'review',
            enableSorting: false,
            header: () => <span className="sr-only">{t('openInReview')}</span>,
            cell: ({ row: { original } }) => (
                <Link
                    href={buildReviewUnitHref(original.session, {
                        timezone: original.segment.timezone ?? undefined,
                    })}
                    className="text-primary hover:underline"
                >
                    {t('openInReview')}
                </Link>
            ),
        },
    ];

    return (
        <Card className="border-border/50 p-0">
            <CardContent className="px-4 py-2">
                <DataTable
                    columns={columns}
                    data={segmentSessions}
                    getRowId={({ session }) => String(session.sessionId)}
                />
            </CardContent>
        </Card>
    );
}
