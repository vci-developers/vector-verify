'use client';

import type { SpecimenClassificationAxis } from '@/api/specimen/validation/specimen-schema';
import { Field, FieldError } from '@/components/ui/field';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useSpecimenPredictionLabel } from '@/features/review/specimens-table/hooks/use-specimen-prediction-label';
import { PREDICTION_OPTIONS_BY_FIELD } from '@/features/review/specimens-table/utils/prediction-select-options';
import { useTranslations } from 'next-intl';
import type { FieldError as FormFieldError } from 'react-hook-form';

interface PredictionSelectProps {
    field: SpecimenClassificationAxis;
    value: string | null | undefined;
    onValueChange: (value: string) => void;
    isApplicable: boolean;
    error: FormFieldError | undefined;
}

export default function PredictionSelect({
    field,
    value,
    onValueChange,
    isApplicable,
    error,
}: PredictionSelectProps) {
    const t = useTranslations('ReviewImage');
    const getPredictionLabel = useSpecimenPredictionLabel();
    return (
        <Field data-invalid={error !== undefined}>
            <Select
                disabled={!isApplicable}
                onValueChange={onValueChange}
                value={value ?? ''}
            >
                <SelectTrigger
                    aria-label={t(field)}
                    aria-invalid={error !== undefined}
                    size="sm"
                    className="w-full"
                >
                    <SelectValue
                        placeholder={
                            isApplicable
                                ? t('selectPlaceholder')
                                : t('notApplicable')
                        }
                    />
                </SelectTrigger>
                <SelectContent>
                    {PREDICTION_OPTIONS_BY_FIELD[field].map(option => (
                        <SelectItem key={option} value={option}>
                            {getPredictionLabel(field, option)}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {error && <FieldError errors={[error]} />}
        </Field>
    );
}
