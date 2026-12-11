import type { Session } from '@/api/session/validation/session-schema';
import type { Site } from '@/api/site/validation/site-schema';
import type { ReportingSegment } from '@/features/operations/field-user-compliance/utils/reporting-segment-helpers';

export interface SiteCollector {
    key: string;
    collectorName: string;
    collectorTitle: string;
}

export interface CollectorSegmentSession {
    session: Session;
    segment: ReportingSegment;
    specimenCount: number;
}

function getCollectorKey(session: Session): string {
    return `${session.siteId}|${session.collectorName.trim()}|${session.collectorTitle.trim()}`;
}

export function buildSiteCollectors(
    siteId: number,
    segments: ReportingSegment[],
): SiteCollector[] {
    const collectorByKey = new Map<string, SiteCollector>();
    for (const segment of segments) {
        for (const session of segment.sessionsBySiteId.get(siteId) ?? []) {
            const collectorKey = getCollectorKey(session);
            if (collectorByKey.has(collectorKey)) continue;
            collectorByKey.set(collectorKey, {
                key: collectorKey,
                collectorName: session.collectorName.trim(),
                collectorTitle: session.collectorTitle.trim(),
            });
        }
    }
    return [...collectorByKey.values()].sort(
        (firstCollector, secondCollector) =>
            firstCollector.collectorName.localeCompare(
                secondCollector.collectorName,
            ),
    );
}

export function getCollectorSegmentSessions(
    segment: ReportingSegment,
    siteId: number,
    collectorKey: string,
): Session[] {
    return (segment.sessionsBySiteId.get(siteId) ?? []).filter(
        session => getCollectorKey(session) === collectorKey,
    );
}

export function countCollectors(
    sites: Site[],
    segments: ReportingSegment[],
): number {
    const collectorKeys = new Set<string>();
    for (const segment of segments) {
        for (const site of sites) {
            for (const session of segment.sessionsBySiteId.get(site.siteId) ??
                []) {
                collectorKeys.add(getCollectorKey(session));
            }
        }
    }
    return collectorKeys.size;
}
