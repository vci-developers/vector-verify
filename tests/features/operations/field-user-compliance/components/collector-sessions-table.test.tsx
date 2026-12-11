import { expect, test } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import {
    sessionSchema,
    type Session,
} from '@/api/session/validation/session-schema';
import type { ReportingSegment } from '@/features/operations/field-user-compliance/utils/reporting-segment-helpers';
import CollectorSessionsTable from '@/features/operations/field-user-compliance/components/collector-sessions-table';
import messages from '../../../../../messages/en.json';

function createSession(overrides: Partial<Session>): Session {
    return sessionSchema.parse({
        sessionId: 1,
        frontendId: 'session-1',
        collectorName: 'Moses Atim',
        collectorTitle: 'VHT',
        collectionDate: Date.parse('2026-07-06T08:00:00Z'),
        collectionMethod: 'Trap',
        specimenCondition: '',
        createdAt: 0,
        completedAt: null,
        submittedAt: 0,
        notes: '',
        siteId: 1,
        deviceId: 1,
        type: 'SURVEILLANCE',
        latitude: null,
        longitude: null,
        collectionCycleId: 7,
        ...overrides,
    });
}

function buildCycleSegment(
    cycleNumber: number,
    startDate: string,
): ReportingSegment {
    return {
        kind: 'cycle',
        key: `cycle-${cycleNumber}`,
        cycleNumber,
        startDate,
        endDate: startDate,
        timezone: 'Africa/Kampala',
        sessionsBySiteId: new Map(),
    };
}

function renderSessionsTable() {
    render(
        <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
            <CollectorSessionsTable
                segmentSessions={[
                    {
                        session: createSession({
                            sessionId: 2,
                            collectionDate: Date.parse('2026-07-06T08:00:00Z'),
                        }),
                        segment: buildCycleSegment(7, '2026-07-01'),
                        specimenCount: 3,
                    },
                    {
                        session: createSession({
                            sessionId: 1,
                            collectionDate: Date.parse('2026-06-15T08:00:00Z'),
                        }),
                        segment: buildCycleSegment(6, '2026-06-01'),
                        specimenCount: 14,
                    },
                ]}
            />
        </NextIntlClientProvider>,
    );
}

function getRowDates() {
    return screen
        .getAllByRole('row')
        .slice(1)
        .map(row => within(row).getAllByRole('cell')[0]!.textContent);
}

test('lists sessions in the given order with a Review link per row', () => {
    renderSessionsTable();

    expect(getRowDates()).toEqual(['Jul 6, 2026', 'Jun 15, 2026']);
    expect(screen.getAllByRole('link', { name: 'Review →' })).toHaveLength(2);
});

test('cycles a column through ascending, descending and unsorted', async () => {
    const user = userEvent.setup();
    renderSessionsTable();
    const specimensHeader = screen.getByRole('button', { name: 'Specimens' });

    await user.click(specimensHeader);
    expect(getRowDates()).toEqual(['Jul 6, 2026', 'Jun 15, 2026']);
    expect(
        screen.getByRole('columnheader', { name: 'Specimens' }),
    ).toHaveAttribute('aria-sort', 'ascending');

    await user.click(specimensHeader);
    expect(getRowDates()).toEqual(['Jun 15, 2026', 'Jul 6, 2026']);

    await user.click(specimensHeader);
    expect(getRowDates()).toEqual(['Jul 6, 2026', 'Jun 15, 2026']);
});
