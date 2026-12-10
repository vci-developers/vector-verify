import { expect, test } from 'vitest';
import { resolveReviewCycleIds } from '@/features/review/utils/resolve-review-cycle-ids';

const collectionCycles = [{ id: 7 }, { id: 8 }, { id: 9 }];

test('uses explicitly selected cycle IDs', () => {
    expect(resolveReviewCycleIds([8, 7], collectionCycles)).toEqual([8, 7]);
});

test('uses all available cycle IDs when none are selected', () => {
    expect(resolveReviewCycleIds([], collectionCycles)).toEqual([7, 8, 9]);
});

test('returns no IDs when there is no selection or available cycle', () => {
    expect(resolveReviewCycleIds([], [])).toEqual([]);
});
