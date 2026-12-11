'use client';

import { useGetUserPermissions } from '@/api/user/hooks/use-get-user-permissions';
import { useIsNmedProgram } from '@/lib/hooks/use-is-nmed-program';
import { useGetCollectionCycles } from '@/api/collection-cycle/hooks/use-get-collection-cycles';
import PageShell from '@/components/layout/page-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { SkeletonList } from '@/components/ui/skeleton-list';
import { endOfMonth, format, startOfMonth } from 'date-fns';
import { ClipboardList } from 'lucide-react';
import { useLocationSelection } from '@/lib/location/use-location-selection';
import { getDefaultMonthRange } from '@/lib/view-state/month-range';
import {
    useReviewFilters,
    type ReviewTab,
} from '@/features/review/view-state/use-review-filters';
import ReviewSitesListHeader from '@/features/review/sites-list/components/layout/review-sites-list-header';
import ReviewSitesList from '@/features/review/sites-list/components/sites/review-sites-list';
import ReviewDhis2Dashboard from '../../dhis2-sync/components/review-dhis2-dashboard';
import SessionsTable from '@/features/review/sessions-table/components/sessions-table';
import SpecimensTable from '@/features/review/specimens-table/components/specimens-table';
import { REVIEW_STATE_SEVERITY_ORDER } from '@/features/review/utils/review-site-session-summary';
import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { Fragment } from 'react/jsx-runtime';
import ErrorBanner from '@/components/ui/error-banner';
import { Button } from '@/components/ui/button';

export default function ReviewSitesListPageClient() {
    const t = useTranslations('Review');
    const [filters, setFilters] = useReviewFilters();

    const reviewTabs: { value: ReviewTab; label: string }[] = [
        { value: 'sites-list', label: t('sitesListTab') },
        { value: 'submissions', label: t('submissionsTab') },
        { value: 'sessions', label: t('sessionsTab') },
        { value: 'specimens', label: t('specimensTab') },
    ];
    const {
        activeTab,
        startMonth,
        endMonth,
        selectedLocation,
        selectedCycleIds,
        selectedReviewStates,
    } = filters;

    const {
        data: getUserPermissionsResult,
        isPending: isGetUserPermissionsPending,
    } = useGetUserPermissions();

    const programId = getUserPermissionsResult?.ok
        ? getUserPermissionsResult.data.programId
        : undefined;

    const isNmedProgram = useIsNmedProgram(programId);

    const visibleTabs = reviewTabs.filter(
        tab => tab.value !== 'submissions' || isNmedProgram,
    );

    const accessibleSites = getUserPermissionsResult?.ok
        ? getUserPermissionsResult.data.permissions.sites.canAccessSites
        : [];

    const {
        locationTypeName,
        locationDropdownOptions,
        locationQueryParam,
        descendantsOfSelectedLocation,
    } = useLocationSelection(accessibleSites, selectedLocation);

    const startDate = format(startOfMonth(startMonth), 'yyyy-MM-dd');
    const endDate = format(endOfMonth(endMonth), 'yyyy-MM-dd');

    const {
        data: getCollectionCyclesResult,
        isPending: isGetCollectionCyclesPending,
    } = useGetCollectionCycles(
        programId ?? 0,
        { startDate, endDate },
        { enabled: programId !== undefined },
    );

    const collectionCycles = getCollectionCyclesResult?.ok
        ? getCollectionCyclesResult.data.collectionCycles
        : [];
    const selectedSpecimenCycleId =
        activeTab === 'specimens' ? selectedCycleIds[0] : undefined;
    const requiresCollectionCycles =
        activeTab !== 'specimens' || selectedSpecimenCycleId !== undefined;
    const isSpecimenCycleOutsideRange =
        selectedSpecimenCycleId !== undefined &&
        !collectionCycles.some(cycle => cycle.id === selectedSpecimenCycleId);

    function handleTabChange(tab: ReviewTab) {
        const isTableTab = tab === 'sessions' || tab === 'specimens';
        const wasTableTab =
            activeTab === 'sessions' || activeTab === 'specimens';

        if (isTableTab !== wasTableTab) {
            setFilters({
                activeTab: tab,
                selectedLocation: '',
                selectedCycleIds: [],
                ...getDefaultMonthRange(new Date()),
                selectedReviewStates: isTableTab ? [] : ['NEEDS_REVIEW'],
            });
            return;
        }

        setFilters({ activeTab: tab });
    }

    function handleLocationChange(location: string) {
        setFilters({ selectedLocation: location, selectedCycleIds: [] });
    }

    function handleStartMonthChange(month: Date) {
        setFilters({ startMonth: month, selectedCycleIds: [] });
    }

    function handleEndMonthChange(month: Date) {
        setFilters({ endMonth: month, selectedCycleIds: [] });
    }

    return (
        <PageShell
            title={t('review')}
            description={t('reviewDescription')}
            icon={ClipboardList}
        >
            <Card className="border-border/50 bg-card/50 shadow-lg backdrop-blur-sm">
                <CardContent className="space-y-4 p-6">
                    {isGetUserPermissionsPending ||
                    !getUserPermissionsResult ? (
                        <Fragment>
                            <Skeleton width="full" height="xxl" />
                            <Separator />
                            <SkeletonList count={5} height="xl" width="full" />
                        </Fragment>
                    ) : !getUserPermissionsResult.ok ? (
                        <ErrorBanner
                            message={
                                getUserPermissionsResult.error.message ||
                                t('somethingWentWrong')
                            }
                        />
                    ) : (
                        <Fragment>
                            <ReviewSitesListHeader
                                tabs={visibleTabs}
                                activeTab={activeTab}
                                onTabChange={handleTabChange}
                                locationTypeName={locationTypeName}
                                locationDropdownOptions={
                                    locationDropdownOptions
                                }
                                selectedLocation={selectedLocation}
                                onLocationChange={handleLocationChange}
                                collectionCycles={collectionCycles}
                                selectedCycleIds={selectedCycleIds}
                                onSelectedCycleIdsChange={selectedCycleIds =>
                                    setFilters({ selectedCycleIds })
                                }
                                selectedReviewStates={selectedReviewStates}
                                onSelectedReviewStatesChange={selectedReviewStates =>
                                    setFilters({
                                        selectedReviewStates:
                                            selectedReviewStates as (typeof REVIEW_STATE_SEVERITY_ORDER)[number][],
                                    })
                                }
                                disabled={
                                    isGetCollectionCyclesPending ||
                                    collectionCycles.length === 0
                                }
                                startMonth={startMonth}
                                endMonth={endMonth}
                                onStartMonthChange={handleStartMonthChange}
                                onEndMonthChange={handleEndMonthChange}
                                maxDate={new Date()}
                            />

                            <Separator />

                            {requiresCollectionCycles &&
                            isGetCollectionCyclesPending ? (
                                <SkeletonList
                                    count={5}
                                    height="xl"
                                    width="full"
                                />
                            ) : requiresCollectionCycles &&
                              !getCollectionCyclesResult?.ok ? (
                                <ErrorBanner
                                    message={
                                        getCollectionCyclesResult?.error
                                            .message || t('somethingWentWrong')
                                    }
                                />
                            ) : isSpecimenCycleOutsideRange ? (
                                <div className="space-y-3">
                                    <ErrorBanner
                                        message={t('specimenCycleOutsideRange')}
                                    />
                                    <Button
                                        variant="outline"
                                        onClick={() =>
                                            setFilters({ selectedCycleIds: [] })
                                        }
                                    >
                                        {t('clearCycleFilter')}
                                    </Button>
                                </div>
                            ) : activeTab === 'sessions' ? (
                                programId !== undefined && (
                                    <SessionsTable
                                        programId={programId}
                                        sites={accessibleSites}
                                        collectionCycles={collectionCycles}
                                        selectedCycleIds={selectedCycleIds}
                                        selectedReviewStates={
                                            selectedReviewStates
                                        }
                                        locationQueryParam={locationQueryParam}
                                        startMonth={startMonth}
                                        endMonth={endMonth}
                                    />
                                )
                            ) : activeTab === 'specimens' ? (
                                programId !== undefined && (
                                    <SpecimensTable
                                        programId={programId}
                                        sites={
                                            locationQueryParam
                                                ? descendantsOfSelectedLocation
                                                : accessibleSites
                                        }
                                        collectionCycles={collectionCycles}
                                        selectedCycleIds={selectedCycleIds}
                                        locationQueryParam={locationQueryParam}
                                        startMonth={startMonth}
                                        endMonth={endMonth}
                                    />
                                )
                            ) : !locationQueryParam ? (
                                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16 text-center">
                                    <ClipboardList className="text-muted-foreground/50 mb-4 h-12 w-12" />
                                    <p className="text-muted-foreground text-sm">
                                        {t('selectALocation')}
                                    </p>
                                </div>
                            ) : activeTab === 'sites-list' ? (
                                <ReviewSitesList
                                    sites={descendantsOfSelectedLocation}
                                    locationQueryParam={locationQueryParam}
                                    startMonth={startMonth}
                                    endMonth={endMonth}
                                    collectionCycles={collectionCycles}
                                    selectedCycleIds={selectedCycleIds}
                                    selectedReviewStates={selectedReviewStates}
                                />
                            ) : (
                                <ReviewDhis2Dashboard
                                    sites={descendantsOfSelectedLocation}
                                    locationQueryParam={locationQueryParam}
                                    startMonth={startMonth}
                                    endMonth={endMonth}
                                    collectionCycles={collectionCycles}
                                    selectedCycleIds={selectedCycleIds}
                                />
                            )}
                        </Fragment>
                    )}
                </CardContent>
            </Card>
        </PageShell>
    );
}
