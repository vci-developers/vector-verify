import { expect, test } from 'vitest';
import type { CollectionCycle } from '@/api/collection-cycle/validation/collection-cycle-schema';
import { resolveDeviceActivityWindow } from '@/features/operations/geographical-summary/utils/device-activity-helpers';

const currentDate = new Date(2026, 9, 15).getTime();

function cycle(id: number, month: number): CollectionCycle {
    return {
        id,
        cycleNumber: id,
        programId: 1,
        collectionScheduleId: 1,
        timezone: 'Africa/Kampala',
        startDate: Date.UTC(2026, month - 1, 1) - 3 * 60 * 60 * 1000,
        endDate: Date.UTC(2026, month, 1) - 3 * 60 * 60 * 1000,
        createdAt: 0,
        updatedAt: 0,
    };
}

test('selects the current and two preceding cycle IDs without date bounds', () => {
    const cycles = [
        cycle(11, 11),
        cycle(8, 8),
        cycle(7, 7),
        cycle(10, 10),
        cycle(9, 9),
    ];
    expect(resolveDeviceActivityWindow(cycles, currentDate)).toEqual({
        collectionCycleIds: [10, 9, 8],
        currentCycleId: 10,
    });
});

test('keeps the three-month date filter when no cycle has started', () => {
    expect(resolveDeviceActivityWindow([cycle(11, 11)], currentDate)).toEqual({
        startDate: '2026-08-01',
        endDate: '2026-10-31',
        currentCycleId: null,
    });
});
