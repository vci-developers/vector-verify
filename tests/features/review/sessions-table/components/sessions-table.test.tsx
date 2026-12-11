import { afterEach, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { sessionSchema } from '@/api/session/validation/session-schema';
import type { CollectionCycle } from '@/api/collection-cycle/validation/collection-cycle-schema';
import SessionsTable from '@/features/review/sessions-table/components/sessions-table';
import { ok } from '@/lib/result/result';
import messages from '../../../../../messages/en.json';
import { createTestQueryClient } from '../../../../helpers/create-query-client';

vi.mock('@/features/review/hooks/use-review-access', () => ({
    useReviewAccess: () => 'read-only',
}));

afterEach(() => vi.unstubAllGlobals());

const cycle: CollectionCycle = {
    id: 7,
    programId: 1,
    collectionScheduleId: 1,
    cycleNumber: 1,
    timezone: 'Africa/Kampala',
    startDate: Date.parse('2026-10-01T00:00:00+03:00'),
    endDate: Date.parse('2026-10-16T00:00:00+03:00'),
    createdAt: 0,
    updatedAt: 0,
};
const nextCycle: CollectionCycle = {
    ...cycle,
    id: 8,
    cycleNumber: 2,
    startDate: cycle.endDate,
    endDate: Date.parse('2026-11-01T00:00:00+03:00'),
};
const boundarySession = sessionSchema.parse({
    sessionId: 417,
    frontendId: 'session-417',
    collectorName: 'Collector',
    collectorTitle: 'Officer',
    collectionDate: Date.parse('2026-10-01T01:00:00+03:00'),
    collectionMethod: 'Trap',
    specimenCondition: '',
    createdAt: 0,
    completedAt: null,
    submittedAt: 0,
    notes: '',
    siteId: 89,
    deviceId: 1,
    type: 'SURVEILLANCE',
    latitude: null,
    longitude: null,
    collectionCycleId: cycle.id,
});
const unassignedSession = {
    ...boundarySession,
    sessionId: 418,
    collectionDate: Date.parse('2026-10-06T12:00:00Z'),
    collectionCycleId: null,
};
const nextSession = {
    ...unassignedSession,
    sessionId: 419,
    collectionCycleId: nextCycle.id,
};

function renderTable(
    collectionCycles: CollectionCycle[],
    selectedCycleIds: number[],
) {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
        const url = new URL(String(input), 'https://example.test');
        const cycleIds = url.searchParams.get('collectionCycleIds')?.split(',');
        const start = url.searchParams.get('startDate');
        const end = url.searchParams.get('endDate');
        const sessions = [
            boundarySession,
            unassignedSession,
            nextSession,
        ].filter(session => {
            const utcDate = new Date(session.collectionDate)
                .toISOString()
                .slice(0, 10);
            return (
                (!cycleIds ||
                    cycleIds.includes(String(session.collectionCycleId))) &&
                (!start || utcDate >= start) &&
                (!end || utcDate <= end)
            );
        });
        return Response.json(ok({ message: '', sessions }));
    });
    vi.stubGlobal('fetch', fetchMock);
    const october = new Date(2026, 9, 1);
    render(
        <QueryClientProvider client={createTestQueryClient()}>
            <NextIntlClientProvider
                locale="en"
                timeZone="UTC"
                messages={messages}
            >
                <SessionsTable
                    programId={1}
                    sites={[]}
                    collectionCycles={collectionCycles}
                    selectedCycleIds={selectedCycleIds}
                    selectedReviewStates={[]}
                    locationQueryParam={undefined}
                    startMonth={october}
                    endMonth={october}
                />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    return fetchMock;
}

test('includes sessions in multiple selected cycles even outside the UTC month range', async () => {
    const fetchMock = renderTable([cycle, nextCycle], [cycle.id, nextCycle.id]);
    expect(
        await screen.findByRole('link', { name: '417' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '419' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '418' })).not.toBeInTheDocument();

    const params = new URL(
        String(fetchMock.mock.lastCall?.[0]),
        'https://example.test',
    ).searchParams;
    expect(params.get('collectionCycleIds')).toBe('7,8');
    expect(params.has('startDate')).toBe(false);
    expect(params.has('endDate')).toBe(false);
});

test('includes unassigned sessions in the monthly range when no cycle is selected', async () => {
    renderTable([cycle, nextCycle], []);
    expect(
        await screen.findByRole('link', { name: '417' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: '419' })).toHaveLength(1);
    expect(screen.getByRole('link', { name: '418' })).toBeInTheDocument();
});

test('keeps the date-based session view when there are no cycles', async () => {
    const fetchMock = renderTable([], []);
    expect(
        await screen.findByRole('link', { name: '418' }),
    ).toBeInTheDocument();
    const params = new URL(
        String(fetchMock.mock.lastCall?.[0]),
        'https://example.test',
    ).searchParams;
    expect(params.has('collectionCycleIds')).toBe(false);
    expect(params.get('startDate')).toBe('2026-10-01');
    expect(params.get('endDate')).toBe('2026-10-31');
});
