'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import { usePutSpecimenById } from '@/api/specimen/hooks/use-put-specimen-by-id';
import { specimenKeys } from '@/api/specimen/specimen-keys';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import PredictionFields from '@/features/review/components/prediction-fields';
import { usePredictionForm } from '@/features/review/hooks/use-prediction-form';
import type { PredictionEditFormInput } from '@/features/review/validation/prediction-edit-form-schema';
import { toastResult } from '@/lib/network/toast-result';

interface MorphEditFormProps {
    specimen: Specimen;
    onClose: () => void;
}

export default function MorphEditForm({
    specimen,
    onClose,
}: MorphEditFormProps) {
    const t = useTranslations('ReviewSpecimens');
    const tCommon = useTranslations('Common');
    const queryClient = useQueryClient();
    const { mutateAsync: putSpecimenByIdAsync, isPending } =
        usePutSpecimenById();
    const morphForm = usePredictionForm({
        species: specimen.morphSpecies,
        sex: specimen.morphSex,
        abdomenStatus: specimen.morphAbdomenStatus,
    });

    async function handleFormSubmit(formInput: PredictionEditFormInput) {
        if (!formInput.genus) return;
        const isNonMosquito = formInput.genus === 'Non-Mosquito';
        const isMale = formInput.sex === 'Male';

        const putSpecimenByIdResult = toastResult(
            await putSpecimenByIdAsync({
                specimenId: specimen.id,
                requestBody: {
                    morphSpecies:
                        formInput.genus === 'Anopheles'
                            ? `Anopheles ${formInput.anophelesSpecies}`
                            : formInput.genus,
                    morphSex: isNonMosquito ? null : (formInput.sex ?? null),
                    morphAbdomenStatus:
                        isNonMosquito || isMale
                            ? null
                            : (formInput.abdomenStatus ?? null),
                },
            }),
            { success: t('morphSaveSuccess'), error: t('morphSaveError') },
        );
        if (!putSpecimenByIdResult.ok) return;
        queryClient.invalidateQueries({ queryKey: specimenKeys.root });
        onClose();
    }

    return (
        <form
            onSubmit={morphForm.handleSubmit(handleFormSubmit)}
            className="space-y-3"
        >
            <p className="text-sm font-medium">
                {t('editMorph', { specimenId: specimen.specimenId })}
            </p>
            <FieldGroup>
                <PredictionFields
                    predictionForm={morphForm}
                    idPrefix="morph-edit"
                />
            </FieldGroup>
            <div className="flex justify-end gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                    onClick={onClose}
                >
                    {tCommon('cancel')}
                </Button>
                <Button type="submit" size="sm" disabled={isPending}>
                    {isPending && <Spinner />}
                    {isPending ? tCommon('saving') : tCommon('save')}
                </Button>
            </div>
        </form>
    );
}
