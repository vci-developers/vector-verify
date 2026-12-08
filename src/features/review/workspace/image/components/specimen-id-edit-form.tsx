'use client';

import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useSpecimenIdEditForm } from '@/features/review/workspace/image/hooks/use-specimen-id-edit-form';
import { useTranslations } from 'next-intl';
import { Controller } from 'react-hook-form';

interface SpecimenIdEditFormProps {
    specimen: Specimen;
    canSave: boolean;
    onClose: () => void;
}

export default function SpecimenIdEditForm({
    specimen,
    canSave,
    onClose,
}: SpecimenIdEditFormProps) {
    const t = useTranslations('ReviewImage');
    const tCommon = useTranslations('Common');
    const { form, onSubmit, isSaving } = useSpecimenIdEditForm({
        specimen,
        canSave,
        onClose,
    });

    return (
        <form onSubmit={onSubmit} className="space-y-4">
            <Controller
                name="specimenId"
                control={form.control}
                render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="specimen-id-edit">
                            {t('specimenId')}
                        </FieldLabel>
                        <Input
                            {...field}
                            id="specimen-id-edit"
                            autoFocus
                            disabled={isSaving}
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
            <div className="flex justify-end gap-2">
                <Button
                    type="button"
                    variant="outline"
                    disabled={isSaving}
                    onClick={onClose}
                >
                    {tCommon('cancel')}
                </Button>
                <Button type="submit" disabled={!canSave || isSaving}>
                    {isSaving ? tCommon('saving') : tCommon('save')}
                </Button>
            </div>
        </form>
    );
}
