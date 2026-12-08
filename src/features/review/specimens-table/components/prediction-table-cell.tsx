import type { SpecimenImage } from '@/api/specimen-image/validation/specimen-image-schema';
import type { SpecimenClassificationAxis } from '@/api/specimen/validation/specimen-schema';
import { TableCell } from '@/components/ui/table';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useSpecimenPredictionLabel } from '@/features/review/specimens-table/hooks/use-specimen-prediction-label';
import { getAppPrediction } from '@/features/review/specimens-table/utils/get-app-prediction';
import { useTranslations } from 'next-intl';

interface PredictionTableCellProps {
    image: SpecimenImage | null;
    field: SpecimenClassificationAxis;
}

export default function PredictionTableCell({
    image,
    field,
}: PredictionTableCellProps) {
    const t = useTranslations('ReviewSpecimens');
    const getPredictionLabel = useSpecimenPredictionLabel();
    const { appValue, editedValue, isEdited } = getAppPrediction(image, field);
    const editedLabel = getPredictionLabel(field, editedValue);
    if (!isEdited) return <TableCell>{editedLabel}</TableCell>;
    const appPredictionLabel = t('appPredictionTooltip', {
        value: getPredictionLabel(field, appValue),
    });
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <TableCell
                    tabIndex={0}
                    className="after:border-t-warning relative after:absolute after:top-0 after:right-0 after:border-t-8 after:border-l-8 after:border-l-transparent"
                >
                    {editedLabel}
                    <span className="sr-only">{appPredictionLabel}</span>
                </TableCell>
            </TooltipTrigger>
            <TooltipContent>{appPredictionLabel}</TooltipContent>
        </Tooltip>
    );
}
