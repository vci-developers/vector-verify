'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Microscope } from 'lucide-react';
import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import { usePutSpecimenById } from '@/api/specimen/hooks/use-put-specimen-by-id';
import { specimenKeys } from '@/api/specimen/specimen-keys';
import { reviewLogKeys } from '@/api/review-log/review-log-keys';
import { usePredictionForm } from '@/features/review/hooks/use-prediction-form';
import { buildPredictionFromFormInput } from '@/features/review/utils/build-prediction-from-form-input';
import type { PredictionEditFormInput } from '@/features/review/validation/prediction-edit-form-schema';
import { toastResult } from '@/lib/network/toast-result';
import PredictionSelectRows from './prediction-select-rows';
import SpecimenReviewSection from './specimen-review-section';
import SpecimenSectionFormActions from './specimen-section-form-actions';

interface MorphologicalEditSectionProps {
    specimen: Specimen;
    onClose: () => void;
}

export default function MorphologicalEditSection({
    specimen,
    onClose,
}: MorphologicalEditSectionProps) {
    const t = useTranslations('ReviewSpecimens');
    const tDialog = useTranslations('SpecimenReviewDialog');
    const queryClient = useQueryClient();
    const { mutateAsync: putSpecimenByIdAsync, isPending } =
        usePutSpecimenById();
    const morphForm = usePredictionForm({
        species: specimen.morphSpecies,
        sex: specimen.morphSex,
        abdomenStatus: specimen.morphAbdomenStatus,
    });

    async function handleFormSubmit(formInput: PredictionEditFormInput) {
        const prediction = buildPredictionFromFormInput(formInput);
        if (!prediction) return;

        const putSpecimenByIdResult = toastResult(
            await putSpecimenByIdAsync({
                specimenId: specimen.id,
                requestBody: {
                    morphSpecies: prediction.species,
                    morphSex: prediction.sex,
                    morphAbdomenStatus: prediction.abdomenStatus,
                },
            }),
            { success: t('morphSaveSuccess'), error: t('morphSaveError') },
        );
        if (!putSpecimenByIdResult.ok) return;
        queryClient.invalidateQueries({ queryKey: specimenKeys.root });
        queryClient.invalidateQueries({ queryKey: reviewLogKeys.root });
        onClose();
    }

    return (
        <form onSubmit={morphForm.handleSubmit(handleFormSubmit)}>
            <SpecimenReviewSection
                icon={Microscope}
                title={tDialog('morphological')}
                headerContent={
                    <SpecimenSectionFormActions
                        isSaving={isPending}
                        canSave
                        onCancel={onClose}
                    />
                }
            >
                <dl className="grid grid-cols-[8rem_1fr] items-center gap-y-1 text-sm">
                    <PredictionSelectRows
                        predictionForm={morphForm}
                        idPrefix="morphological"
                    />
                </dl>
            </SpecimenReviewSection>
        </form>
    );
}
