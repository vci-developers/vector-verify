'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { keepPreviousData } from '@tanstack/react-query';
import { useGetSpecimens } from '@/api/specimen/hooks/use-get-specimens';
import type { GetSpecimensQueryParams } from '@/api/specimen/validation/get-specimens-schema';
import { useGetAllSessions } from '@/api/session/hooks/use-get-all-sessions';
import { useGetAllReviewLogs } from '@/api/review-log/hooks/use-get-all-review-logs';
import { groupReviewLogsBySpecimenId } from '../utils/group-review-logs-by-specimen-id';
import type { Site } from '@/api/site/validation/site-schema';
import type { CollectionCycle } from '@/api/collection-cycle/validation/collection-cycle-schema';
import {
    abdomenStatusSchema,
    sexSchema,
    genusSchema,
    anophelesSpeciesSchema,
} from '@/api/specimen-image/validation/specimen-image-schema';
import type { LocationQueryParam } from '@/lib/location/location-query';
import { buildSiteFilter } from '@/lib/location/location-query';
import { Input } from '@/components/ui/input';
import { usePagination } from '@/lib/hooks/use-pagination';
import SpecimensTablePagination from './specimens-table-pagination';
import SpecimenTableFilter from './specimen-table-filter';
import { Table, TableBody } from '@/components/ui/table';
import { DialogTitle } from '@/components/ui/dialog';
import { SkeletonList } from '@/components/ui/skeleton-list';
import ErrorBanner from '@/components/ui/error-banner';
import EmptyBanner from '@/components/ui/empty-banner';
import SpecimensTableRow from './specimens-table-row';
import SpecimensTableHeader from './specimens-table-header';
import SpecimenReviewDialog from './specimen-review-dialog';
import SpecimenReviewDialogBody from './specimen-review-dialog-body';
import type { SpecimenReviewTab } from '@/features/review/specimens-table/types/specimen-review';
import SpecimenReviewDialogHeader from './specimen-review-dialog-header';
import { buildSpecimenChangelog } from '@/features/review/specimens-table/utils/build-specimen-changelog';
import { useIsKenyaProgram } from '@/lib/hooks/use-is-kenya-program';
import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import { useGetSpecimenById } from '@/api/specimen/hooks/use-get-specimen-by-id';
import { useSpecimenPredictionLabel } from '../hooks/use-specimen-prediction-label';
import { useTranslations } from 'next-intl';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { getSiteDisplayName } from '@/lib/location/get-site-display-name';
import { cn } from '@/utils/cn';
import { toast } from 'sonner';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;
const VIEW_SPECIMEN_TOAST_DURATION_MS = 10000;
const speciesOptions = [
    ...genusSchema.options.filter(genus => genus !== 'Anopheles'),
    ...anophelesSpeciesSchema.options.map(species => `Anopheles ${species}`),
];
interface SpecimensTableProps {
    programId: number;
    sites: Site[];
    collectionCycles: CollectionCycle[];
    selectedCycleIds: number[];
    locationQueryParam?: LocationQueryParam;
    startMonth: Date;
    endMonth: Date;
}
export default function SpecimensTable(props: SpecimensTableProps) {
    const scopeKey = JSON.stringify([
        props.programId,
        props.selectedCycleIds,
        props.locationQueryParam,
        props.startMonth,
        props.endMonth,
    ]);
    return <SpecimensTableContent key={scopeKey} {...props} />;
}
function SpecimensTableContent({
    programId,
    sites,
    collectionCycles,
    selectedCycleIds,
    locationQueryParam,
    startMonth,
    endMonth,
}: SpecimensTableProps) {
    const t = useTranslations('ReviewSpecimens');
    const tCommon = useTranslations('Common');
    const getPredictionLabel = useSpecimenPredictionLabel();
    const isKenyaProgram = useIsKenyaProgram(programId);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [species, setSpecies] = useState('all');
    const [sex, setSex] = useState('all');
    const [abdomenStatus, setAbdomenStatus] = useState('all');
    const [siteId, setSiteId] = useState('all');
    const [openPosition, setOpenPosition] = useState<number | null>(null);
    const [openSpecimenId, setOpenSpecimenId] = useState<number | null>(null);
    const [openTab, setOpenTab] = useState<SpecimenReviewTab>('details');
    const [isLabResultsExpanded, setIsLabResultsExpanded] = useState(false);
    const { page, resetPage, goToPage, createPageRange } = usePagination({
        limit: PAGE_SIZE,
    });
    useEffect(() => {
        if (search === debouncedSearch) return;
        const timeout = setTimeout(() => {
            setDebouncedSearch(search);
            resetPage();
        }, SEARCH_DEBOUNCE_MS);
        return () => clearTimeout(timeout);
    }, [search, debouncedSearch, resetPage]);
    const offset = (page - 1) * PAGE_SIZE;
    const [sortOrder, setSortOrder] =
        useState<GetSpecimensQueryParams['sortOrder']>();

    function toggleSpecimenSort() {
        setSortOrder(previous =>
            previous === undefined
                ? 'asc'
                : previous === 'asc'
                  ? 'desc'
                  : undefined,
        );
        resetPage();
    }
    const startDate = format(startOfMonth(startMonth), 'yyyy-MM-dd');
    const endDate = format(endOfMonth(endMonth), 'yyyy-MM-dd');
    const collectionCycleId = selectedCycleIds[0];
    const monthFilter =
        collectionCycleId === undefined ? { startDate, endDate } : {};
    const selectedSiteId =
        siteId !== 'all'
            ? Number(siteId)
            : locationQueryParam && 'siteId' in locationQueryParam
              ? locationQueryParam.siteId
              : undefined;
    const {
        data: sessionsResult,
        isPending: sessionsPending,
        isError: sessionsError,
    } = useGetAllSessions({
        programId,
        ...monthFilter,
        type: 'SURVEILLANCE',
        ...(locationQueryParam ? buildSiteFilter(locationQueryParam) : {}),
        collectionCycleIds:
            collectionCycleId !== undefined ? [collectionCycleId] : undefined,
    });
    const {
        data: result,
        isPending,
        isError,
        isPlaceholderData,
    } = useGetSpecimens(
        {
            programId,
            ...monthFilter,
            sessionType: 'SURVEILLANCE',
            ...locationQueryParam,
            siteId: selectedSiteId,
            collectionCycleId,
            specimenId: debouncedSearch || undefined,
            species: species === 'all' ? undefined : species,
            sex: sex === 'all' ? undefined : sex,
            abdomenStatus: abdomenStatus === 'all' ? undefined : abdomenStatus,
            includeAllImages: true,
            sortBy: sortOrder ? 'specimenId' : undefined,
            sortOrder,
            limit: PAGE_SIZE,
            offset,
        },
        { placeholderData: keepPreviousData },
    );
    const { data: reviewLogsResult, isError: isReviewLogsError } =
        useGetAllReviewLogs(
            {
                siteId: selectedSiteId,
                collectionCycleId,
                action: 'update_specimen_image_prediction',
                hasChanges: 'true',
            },
            {
                enabled:
                    result?.ok === true && result.data.specimens.length > 0,
            },
        );
    const { data: specimenIdLogsResult, isError: isSpecimenIdLogsError } =
        useGetAllReviewLogs(
            {
                siteId: selectedSiteId,
                collectionCycleId,
                action: 'update_specimen_thumbnail_prediction',
                hasChanges: 'true',
            },
            {
                enabled:
                    result?.ok === true && result.data.specimens.length > 0,
            },
        );
    const reviewLogsError =
        isReviewLogsError ||
        isSpecimenIdLogsError ||
        reviewLogsResult?.ok === false ||
        specimenIdLogsResult?.ok === false;
    const areReviewLogsLoaded =
        reviewLogsResult?.ok === true && specimenIdLogsResult?.ok === true;
    const reviewLogsBySpecimenId = useMemo(
        () =>
            groupReviewLogsBySpecimenId([
                ...(reviewLogsResult?.ok ? reviewLogsResult.data.logs : []),
                ...(specimenIdLogsResult?.ok
                    ? specimenIdLogsResult.data.logs
                    : []),
            ]),
        [reviewLogsResult, specimenIdLogsResult],
    );
    const totalPages = result?.ok
        ? Math.max(1, Math.ceil(result.data.total / PAGE_SIZE))
        : 1;
    const sessions = sessionsResult?.ok ? sessionsResult.data.sessions : [];
    function findSpecimenSession(specimen: Specimen) {
        const session = sessions.find(
            session => session.sessionId === specimen.sessionId,
        );
        return {
            session,
            site: sites.find(site => site.siteId === session?.siteId),
            collectionCycle: collectionCycles.find(
                collectionCycle =>
                    collectionCycle.id === session?.collectionCycleId,
            ),
        };
    }
    function getSpecimenReviewLogs(specimen: Specimen) {
        return areReviewLogsLoaded
            ? (reviewLogsBySpecimenId.get(specimen.id) ?? [])
            : undefined;
    }
    function getSpecimenChangelog(specimen: Specimen) {
        const reviewLogs = getSpecimenReviewLogs(specimen);
        const { session, collectionCycle } = findSpecimenSession(specimen);
        if (!reviewLogs || !session) return undefined;
        return buildSpecimenChangelog(
            specimen,
            session.siteId,
            collectionCycle?.timezone ?? 'UTC',
            reviewLogs,
        );
    }
    const pageSpecimens =
        result?.ok && !isPlaceholderData ? result.data.specimens : undefined;
    const openSpecimenIndex =
        openPosition === null || !pageSpecimens
            ? -1
            : openSpecimenId === null
              ? openPosition - offset
              : pageSpecimens.findIndex(
                    specimen => specimen.id === openSpecimenId,
                );
    const isOpenSpecimenOutsideTableFilters =
        openSpecimenId !== null &&
        pageSpecimens !== undefined &&
        openSpecimenIndex < 0;
    const { data: getSpecimenByIdResult, isError: isGetSpecimenByIdError } =
        useGetSpecimenById(openSpecimenId ?? 0, {
            enabled: isOpenSpecimenOutsideTableFilters,
        });
    const isOpenSpecimenError =
        isOpenSpecimenOutsideTableFilters &&
        (isGetSpecimenByIdError || getSpecimenByIdResult?.ok === false);
    const pageOpenSpecimen = pageSpecimens?.[openSpecimenIndex];
    const openSpecimen =
        pageOpenSpecimen ??
        (getSpecimenByIdResult?.ok ? getSpecimenByIdResult.data : undefined);

    useEffect(() => {
        if (openPosition === null || !pageSpecimens) return;
        if (!pageOpenSpecimen) {
            if (openSpecimenId === null) setOpenPosition(null);
            return;
        }
        setOpenSpecimenId(pageOpenSpecimen.id);
        setOpenPosition(offset + openSpecimenIndex);
    }, [
        openPosition,
        pageOpenSpecimen,
        openSpecimenId,
        openSpecimenIndex,
        offset,
        pageSpecimens,
    ]);

    function openSpecimenAt(position: number) {
        setOpenPosition(position);
        setOpenSpecimenId(null);
        goToPage(Math.floor(position / PAGE_SIZE) + 1, totalPages);
    }

    function navigateSpecimen(direction: -1 | 1) {
        if (openPosition === null) return;
        if (!isOpenSpecimenOutsideTableFilters) {
            openSpecimenAt(openPosition + direction);
            return;
        }
        const editedSpecimenId = openSpecimenId;
        const editedPosition = openPosition;
        openSpecimenAt(direction === 1 ? openPosition : openPosition - 1);
        toast(t('specimenOutsideFilters'), {
            duration: VIEW_SPECIMEN_TOAST_DURATION_MS,
            action: {
                label: t('viewSpecimen'),
                onClick: () => {
                    setOpenPosition(editedPosition);
                    setOpenSpecimenId(editedSpecimenId);
                },
            },
        });
    }

    function closeSpecimen() {
        setOpenPosition(null);
        setOpenSpecimenId(null);
    }
    return (
        <div className="flex flex-col space-y-4">
            <Input
                aria-label={t('search')}
                placeholder={t('search')}
                value={search}
                onChange={event => setSearch(event.target.value)}
                className="w-full"
            />
            <div className="flex flex-wrap gap-2">
                <SpecimenTableFilter
                    field="site"
                    value={siteId}
                    allLabel={t('allSites')}
                    options={sites.map(site => ({
                        value: String(site.siteId),
                        label: getSiteDisplayName(site) ?? String(site.siteId),
                    }))}
                    onValueChange={value => {
                        setSiteId(value);
                        resetPage();
                    }}
                />
                {(
                    [
                        {
                            field: 'species',
                            value: species,
                            set: setSpecies,
                            options: speciesOptions,
                        },
                        {
                            field: 'sex',
                            value: sex,
                            set: setSex,
                            options: sexSchema.options,
                        },
                        {
                            field: 'abdomenStatus',
                            value: abdomenStatus,
                            set: setAbdomenStatus,
                            options: abdomenStatusSchema.options,
                        },
                    ] as const
                ).map(filter => (
                    <SpecimenTableFilter
                        key={filter.field}
                        field={filter.field}
                        value={filter.value}
                        allLabel={t(`allFilters.${filter.field}`)}
                        options={filter.options.map(option => ({
                            value: option,
                            label: getPredictionLabel(filter.field, option),
                        }))}
                        onValueChange={value => {
                            filter.set(value);
                            resetPage();
                        }}
                    />
                ))}
            </div>
            {isError ||
            sessionsError ||
            (result && !result.ok) ||
            (sessionsResult && !sessionsResult.ok) ? (
                <ErrorBanner message={t('error')} />
            ) : isPending || sessionsPending || !result ? (
                <SkeletonList count={5} height="xl" width="full" />
            ) : (
                <>
                    {result.data.specimens.length === 0 ? (
                        <EmptyBanner message={t('empty')} />
                    ) : (
                        <Table
                            className={cn(
                                'border-border rounded-md border [&_td]:text-center [&_th]:text-center',
                                isPlaceholderData && 'opacity-60',
                            )}
                            containerClassName="max-h-[calc(100vh-24rem)] overflow-y-auto"
                        >
                            <SpecimensTableHeader
                                sortOrder={sortOrder}
                                onSortToggle={toggleSpecimenSort}
                                isLabResultsExpanded={isLabResultsExpanded}
                                onLabResultsToggle={() =>
                                    setIsLabResultsExpanded(
                                        isExpanded => !isExpanded,
                                    )
                                }
                            />
                            <TableBody>
                                {result.data.specimens.map(
                                    (specimen, index) => {
                                        const {
                                            session,
                                            site,
                                            collectionCycle,
                                        } = findSpecimenSession(specimen);
                                        return (
                                            <SpecimensTableRow
                                                key={specimen.id}
                                                specimen={specimen}
                                                changelog={getSpecimenChangelog(
                                                    specimen,
                                                )}
                                                reviewLogsError={
                                                    reviewLogsError
                                                }
                                                session={session}
                                                site={site}
                                                collectionCycle={
                                                    collectionCycle
                                                }
                                                hasCollectionCycles={
                                                    collectionCycles.length > 0
                                                }
                                                isLabResultsExpanded={
                                                    isLabResultsExpanded
                                                }
                                                onOpen={tab => {
                                                    setOpenTab(tab);
                                                    setOpenPosition(
                                                        offset + index,
                                                    );
                                                    setOpenSpecimenId(
                                                        specimen.id,
                                                    );
                                                }}
                                            />
                                        );
                                    },
                                )}
                            </TableBody>
                        </Table>
                    )}
                    <SpecimensTablePagination
                        total={result.data.total}
                        page={page}
                        totalPages={totalPages}
                        pageRange={createPageRange(totalPages)}
                        onPageChange={nextPage =>
                            goToPage(nextPage, totalPages)
                        }
                    />
                    {openPosition !== null &&
                        (openSpecimen ||
                            isPlaceholderData ||
                            isOpenSpecimenOutsideTableFilters) && (
                            <SpecimenReviewDialog onClose={closeSpecimen}>
                                {isOpenSpecimenError ? (
                                    <Fragment>
                                        <DialogTitle className="sr-only">
                                            {t('error')}
                                        </DialogTitle>
                                        <ErrorBanner message={t('error')} />
                                    </Fragment>
                                ) : openSpecimen ? (
                                    <SpecimenReviewDialogBody
                                        key={openSpecimen.id}
                                        specimen={openSpecimen}
                                        reviewLogs={getSpecimenReviewLogs(
                                            openSpecimen,
                                        )}
                                        changelog={getSpecimenChangelog(
                                            openSpecimen,
                                        )}
                                        tab={openTab}
                                        onTabChange={setOpenTab}
                                        readOnly={isKenyaProgram}
                                        position={openPosition + 1}
                                        total={result.data.total}
                                        onNavigate={navigateSpecimen}
                                    >
                                        <SpecimenReviewDialogHeader
                                            specimen={openSpecimen}
                                            {...findSpecimenSession(
                                                openSpecimen,
                                            )}
                                        />
                                    </SpecimenReviewDialogBody>
                                ) : (
                                    <Fragment>
                                        <DialogTitle className="sr-only">
                                            {tCommon('loading')}
                                        </DialogTitle>
                                        <SkeletonList
                                            count={5}
                                            height="xl"
                                            width="full"
                                        />
                                    </Fragment>
                                )}
                            </SpecimenReviewDialog>
                        )}
                </>
            )}
        </div>
    );
}
