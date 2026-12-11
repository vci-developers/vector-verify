import { SPECIMEN_CLASSIFICATION_AXES } from '@/features/review/specimens-table/utils/get-app-prediction';
import type { GetSpecimensQueryParams } from '@/api/specimen/validation/get-specimens-schema';
import { Button } from '@/components/ui/button';
import { TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

interface SpecimensTableHeaderProps {
    sortOrder: GetSpecimensQueryParams['sortOrder'];
    onSortToggle: () => void;
    isLabResultsExpanded: boolean;
    onLabResultsToggle: () => void;
}

export default function SpecimensTableHeader({
    sortOrder,
    onSortToggle,
    isLabResultsExpanded,
    onLabResultsToggle,
}: SpecimensTableHeaderProps) {
    const t = useTranslations('ReviewSpecimens');
    const tReviewImage = useTranslations('ReviewImage');
    const tDialog = useTranslations('SpecimenReviewDialog');
    const SortIcon =
        sortOrder === 'asc'
            ? ArrowUp
            : sortOrder === 'desc'
              ? ArrowDown
              : ArrowUpDown;
    const specimenAriaSort =
        sortOrder === 'asc'
            ? 'ascending'
            : sortOrder === 'desc'
              ? 'descending'
              : 'none';
    const labResultColumns = isLabResultsExpanded
        ? ([
              'morphSpecies',
              'morphSex',
              'morphAbdomenStatus',
              'molecularSpecies',
          ] as const)
        : (['morphSpecies', 'molecularSpecies'] as const);
    const LabResultsToggleIcon = isLabResultsExpanded
        ? ChevronLeft
        : ChevronRight;
    return (
        <TableHeader className="bg-background sticky top-0 z-10">
            <TableRow>
                <TableHead
                    rowSpan={2}
                    aria-sort={specimenAriaSort}
                    className="bg-background sticky left-0 z-1 border-r"
                >
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="mx-auto h-auto cursor-pointer gap-1 p-0 hover:bg-transparent"
                        onClick={onSortToggle}
                    >
                        {t('specimen')}
                        <SortIcon
                            className={
                                sortOrder ? 'size-3.5' : 'size-3.5 opacity-40'
                            }
                            aria-hidden="true"
                        />
                    </Button>
                </TableHead>
                {(['cycle', 'session', 'site'] as const).map(column => (
                    <TableHead key={column} rowSpan={2}>
                        {t(column)}
                    </TableHead>
                ))}
                <TableHead colSpan={3}>
                    {tReviewImage('modelPredictions')}
                </TableHead>
                <TableHead colSpan={labResultColumns.length}>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-expanded={isLabResultsExpanded}
                        className="mx-auto h-auto cursor-pointer gap-1 p-0 hover:bg-transparent"
                        onClick={onLabResultsToggle}
                    >
                        {tDialog('labResults')}
                        <LabResultsToggleIcon aria-hidden="true" />
                    </Button>
                </TableHead>
                {(['images', 'changes'] as const).map(column => (
                    <TableHead key={column} rowSpan={2}>
                        {t(column)}
                    </TableHead>
                ))}
            </TableRow>
            <TableRow>
                {SPECIMEN_CLASSIFICATION_AXES.map(column => (
                    <TableHead key={column}>{t(column)}</TableHead>
                ))}
                {labResultColumns.map(column => (
                    <TableHead key={column}>{t(column)}</TableHead>
                ))}
            </TableRow>
        </TableHeader>
    );
}
