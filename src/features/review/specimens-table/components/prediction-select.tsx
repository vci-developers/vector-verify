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
import { useTranslations } from 'next-intl';
import type { FieldError as FormFieldError } from 'react-hook-form';

interface PredictionSelectProps {
    id: string;
    field: SpecimenClassificationAxis;
    options: readonly string[];
    value: string | null | undefined;
    onValueChange: (value: string) => void;
    isApplicable: boolean;
    error: FormFieldError | undefined;
}

export default function PredictionSelect({
    id,
    field,
    options,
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
                    id={id}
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
                    {options.map(option => (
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
