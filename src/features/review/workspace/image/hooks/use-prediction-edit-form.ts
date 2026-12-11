'use client';

import { reviewLogKeys } from '@/api/review-log/review-log-keys';
import { specimenKeys } from '@/api/specimen/specimen-keys';
import { usePutSpecimenImageDataById } from '@/api/specimen-image/hooks/use-put-specimen-image-data-by-id';
import type { SpecimenImage } from '@/api/specimen-image/validation/specimen-image-schema';
import { usePredictionForm } from '@/features/review/hooks/use-prediction-form';
import { buildPredictionFromFormInput } from '@/features/review/utils/build-prediction-from-form-input';
import type { PredictionEditFormInput } from '@/features/review/validation/prediction-edit-form-schema';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

interface UsePredictionEditFormOptions {
    specimenId: number;
    image: SpecimenImage;
    onClose: () => void;
}

export function usePredictionEditForm({
    specimenId,
    image,
    onClose,
}: UsePredictionEditFormOptions) {
    const t = useTranslations('ReviewImage');
    const queryClient = useQueryClient();
    const { mutateAsync: putSpecimenImageDataAsync, isPending } =
        usePutSpecimenImageDataById();

    const predictionEditForm = usePredictionForm(image);

    async function handleFormSubmit(formInput: PredictionEditFormInput) {
        const prediction = buildPredictionFromFormInput(formInput);
        if (!prediction) return;

        const result = await putSpecimenImageDataAsync({
            specimenId,
            imageId: image.id,
            requestBody: prediction,
        });

        if (!result.ok) {
            toast.error(t('editError'));
            return;
        }

        toast.success(t('editSuccess'));
        queryClient.invalidateQueries({ queryKey: specimenKeys.root });
        queryClient.invalidateQueries({ queryKey: reviewLogKeys.root });
        onClose();
    }

    return {
        predictionEditForm,
        onSubmit: predictionEditForm.handleSubmit(handleFormSubmit),
        isPending,
    };
}
