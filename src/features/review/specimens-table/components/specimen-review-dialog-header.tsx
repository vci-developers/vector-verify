import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import type { Session } from '@/api/session/validation/session-schema';
import type { Site } from '@/api/site/validation/site-schema';
import type { CollectionCycle } from '@/api/collection-cycle/validation/collection-cycle-schema';
import {
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { getSiteDisplayName } from '@/lib/location/get-site-display-name';
import { useTranslations } from 'next-intl';

interface SpecimenReviewDialogHeaderProps {
    specimen: Specimen;
    session?: Session;
    site?: Site;
    collectionCycle?: CollectionCycle;
}

export default function SpecimenReviewDialogHeader({
    specimen,
    session,
    site,
    collectionCycle,
}: SpecimenReviewDialogHeaderProps) {
    const t = useTranslations('SpecimenReviewDialog');
    const tSessions = useTranslations('ReviewSessionsTable');
    return (
        <DialogHeader>
            <DialogTitle>
                {t('title', { specimenId: specimen.specimenId.trim() || '—' })}
            </DialogTitle>
            <DialogDescription>
                {t('context', {
                    sessionId: specimen.sessionId,
                    siteDisplayName: site
                        ? getSiteDisplayName(site) || '—'
                        : String(session?.siteId ?? '—'),
                    cycleLabel: collectionCycle
                        ? tSessions('cycleNumber', {
                              cycleNumber: collectionCycle.cycleNumber,
                          })
                        : tSessions('unassigned'),
                })}
            </DialogDescription>
        </DialogHeader>
    );
}
