import { expect, test } from 'vitest';
import type { CollectionCycle } from '@/api/collection-cycle/validation/collection-cycle-schema';
import { resolveReviewCycleIds } from '@/features/review/utils/resolve-review-cycle-ids';

const collectionCycles = [7, 8, 9].map(
    (id): CollectionCycle => ({
        id,
        programId: 1,
        collectionScheduleId: 1,
        cycleNumber: id,
        startDate: Date.parse('2026-10-01T00:00:00Z'),
        endDate: Date.parse('2026-10-31T00:00:00Z'),
        timezone: 'UTC',
        createdAt: 0,
        updatedAt: 0,
    }),
);

test('uses explicitly selected cycle IDs', () => {
    expect(resolveReviewCycleIds([8, 7], collectionCycles)).toEqual([8, 7]);
});

test('uses all available cycle IDs when none are selected', () => {
    expect(resolveReviewCycleIds([], collectionCycles)).toEqual([7, 8, 9]);
});

test('returns no IDs when there is no selection or available cycle', () => {
    expect(resolveReviewCycleIds([], [])).toEqual([]);
});
