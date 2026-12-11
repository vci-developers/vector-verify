import type { CollectionCycle } from '@/api/collection-cycle/validation/collection-cycle-schema';

export function resolveReviewCycleIds(
    selectedCycleIds: number[],
    collectionCycles: CollectionCycle[],
): number[] {
    return selectedCycleIds.length > 0
        ? selectedCycleIds
        : collectionCycles.map(cycle => cycle.id);
}
