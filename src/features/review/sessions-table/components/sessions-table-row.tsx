import type { Session } from '@/api/session/validation/session-schema';
import type { CollectionCycle } from '@/api/collection-cycle/validation/collection-cycle-schema';
import type { Site } from '@/api/site/validation/site-schema';
import { useReviewAccess } from '@/features/review/hooks/use-review-access';
import { getSiteDisplayName } from '@/lib/location/get-site-display-name';
import { formatCollectionCycleLabel } from '@/features/review/utils/format-collection-cycle-label';
import { REVIEW_STATE_LABEL_KEY } from '@/features/review/utils/review-site-session-summary';
import { Badge } from '@/components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { TableCell, TableRow } from '@/components/ui/table';
import { formatDateInTimezone } from '@/utils/format-date-in-timezone';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { memo } from 'react';

interface SessionsTableRowProps {
    backQueryString: string;
    session: Session;
    site: Site | undefined;
    sessionCollectionCycle: CollectionCycle | undefined;
    allCollectionCycles: CollectionCycle[];
    isReassigning: boolean;
    onReassign: (session: Session, newCollectionCycleId: number) => void;
}

function SessionsTableRow({
    backQueryString,
    session,
    site,
    sessionCollectionCycle,
    allCollectionCycles,
    isReassigning,
    onReassign,
}: SessionsTableRowProps) {
    const t = useTranslations('ReviewSessionsTable');
    const tSitesList = useTranslations('ReviewSitesList');
    const isReviewReadOnly = useReviewAccess() !== 'writable';

    const timezone = sessionCollectionCycle?.timezone ?? null;
    const queryParams = new URLSearchParams();
    if (session.collectionCycleId !== null) {
        queryParams.set('collectionCycleId', String(session.collectionCycleId));
    }
    if (backQueryString) {
        queryParams.set('back', backQueryString);
    }
    const reviewQueryString = queryParams.toString();
    const reviewUnitHref = reviewQueryString
        ? `/review/${session.siteId}?${reviewQueryString}`
        : `/review/${session.siteId}`;

    return (
        <TableRow>
            <TableCell>
                {sessionCollectionCycle
                    ? t('cycleNumber', {
                          cycleNumber: sessionCollectionCycle.cycleNumber,
                      })
                    : t('unassigned')}
            </TableCell>
            <TableCell>
                <Link
                    href={reviewUnitHref}
                    className="text-primary hover:underline"
                >
                    {session.sessionId}
                </Link>
            </TableCell>
            <TableCell>
                {getSiteDisplayName(site) ?? t('unknownSite')}
            </TableCell>
            <TableCell>
                {formatDateInTimezone(
                    session.collectionDate,
                    timezone,
                    'MMM d, yyyy',
                )}
            </TableCell>
            <TableCell>
                {formatDateInTimezone(
                    session.createdAt,
                    timezone,
                    'MMM d, yyyy h:mm a',
                )}
            </TableCell>
            <TableCell>
                {session.state && (
                    <Badge variant="outline">
                        {tSitesList(REVIEW_STATE_LABEL_KEY[session.state])}
                    </Badge>
                )}
            </TableCell>
            <TableCell>
                <Select
                    value={
                        session.collectionCycleId !== null
                            ? String(session.collectionCycleId)
                            : ''
                    }
                    onValueChange={value => onReassign(session, Number(value))}
                    disabled={
                        isReviewReadOnly ||
                        isReassigning ||
                        allCollectionCycles.length === 0
                    }
                >
                    <SelectTrigger className="w-52">
                        <SelectValue placeholder={t('unassigned')} />
                    </SelectTrigger>
                    <SelectContent>
                        {allCollectionCycles.map(reassignmentCycle => (
                            <SelectItem
                                key={reassignmentCycle.id}
                                value={String(reassignmentCycle.id)}
                            >
                                {formatCollectionCycleLabel(reassignmentCycle)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </TableCell>
        </TableRow>
    );
}

export default memo(SessionsTableRow);
