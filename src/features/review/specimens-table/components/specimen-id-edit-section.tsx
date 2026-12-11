'use client';

import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import { Field, FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useSpecimenIdEditForm } from '@/features/review/workspace/image/hooks/use-specimen-id-edit-form';
import { Tag } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller } from 'react-hook-form';
import SpecimenReviewSection from './specimen-review-section';
import SpecimenSectionFormActions from './specimen-section-form-actions';

interface SpecimenIdEditSectionProps {
    specimen: Specimen;
    canSave: boolean;
    onClose: () => void;
}

export default function SpecimenIdEditSection({
    specimen,
    canSave,
    onClose,
}: SpecimenIdEditSectionProps) {
    const t = useTranslations('ReviewImage');
    const { form, onSubmit, isSaving } = useSpecimenIdEditForm({
        specimen,
        canSave,
        onClose,
    });
    return (
        <form onSubmit={onSubmit}>
            <SpecimenReviewSection
                icon={Tag}
                title={t('specimenId')}
                headerContent={
                    <SpecimenSectionFormActions
                        isSaving={isSaving}
                        canSave={canSave}
                        onCancel={onClose}
                    />
                }
            >
                <Controller
                    name="specimenId"
                    control={form.control}
                    render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                            <Input
                                {...field}
                                id="specimen-id-edit"
                                aria-label={t('specimenId')}
                                autoFocus
                                disabled={isSaving}
                                className="h-8 text-lg font-semibold"
                                aria-invalid={fieldState.invalid}
                                aria-describedby={
                                    fieldState.error
                                        ? 'specimen-id-error'
                                        : undefined
                                }
                                onChange={event => {
                                    field.onChange(event);
                                    form.clearErrors('specimenId');
                                }}
                            />
                            {fieldState.error && (
                                <FieldError id="specimen-id-error">
                                    {fieldState.error.type === 'server'
                                        ? fieldState.error.message
                                        : t('specimenIdRequired')}
                                </FieldError>
                            )}
                        </Field>
                    )}
                />
            </SpecimenReviewSection>
        </form>
    );
}
