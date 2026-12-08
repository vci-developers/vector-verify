'use client';

import { reviewLogKeys } from '@/api/review-log/review-log-keys';
import { specimenKeys } from '@/api/specimen/specimen-keys';
import { usePutSpecimenImageDataById } from '@/api/specimen-image/hooks/use-put-specimen-image-data-by-id';
import type { SpecimenImage } from '@/api/specimen-image/validation/specimen-image-schema';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import PredictionFields from '@/features/review/components/prediction-fields';
import { usePredictionForm } from '@/features/review/hooks/use-prediction-form';
import type { PredictionEditFormInput } from '@/features/review/validation/prediction-edit-form-schema';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

interface PredictionEditFormProps {
    specimenId: number;
    image: SpecimenImage;
    onClose: () => void;
}

export default function PredictionEditForm({
    specimenId,
    image,
    onClose,
}: PredictionEditFormProps) {
    const t = useTranslations('ReviewImage');
    const tCommon = useTranslations('Common');
    const queryClient = useQueryClient();
    const { mutateAsync: putSpecimenImageDataAsync, isPending } =
        usePutSpecimenImageDataById();

    const predictionEditForm = usePredictionForm(image);

    async function handleFormSubmit(formInput: PredictionEditFormInput) {
        if (!formInput.genus) return;
        const isNonMosquito = formInput.genus === 'Non-Mosquito';
        const isMale = formInput.sex === 'Male';

        const result = await putSpecimenImageDataAsync({
            specimenId,
            imageId: image.id,
            requestBody: {
                species:
                    formInput.genus === 'Anopheles'
                        ? `Anopheles ${formInput.anophelesSpecies}`
                        : formInput.genus,
                sex: isNonMosquito ? null : (formInput.sex ?? null),
                abdomenStatus:
                    isNonMosquito || isMale
                        ? null
                        : (formInput.abdomenStatus ?? null),
            },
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

    return (
        <form
            onSubmit={predictionEditForm.handleSubmit(handleFormSubmit)}
            className="space-y-4"
        >
            <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                    <PredictionFields
                        predictionForm={predictionEditForm}
                        idPrefix="prediction-edit"
                    />
                </div>
            </FieldGroup>

            <div className="flex justify-end gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onClose}
                    disabled={isPending}
                >
                    {tCommon('cancel')}
                </Button>
                <Button type="submit" size="sm" disabled={isPending}>
                    {isPending ? tCommon('saving') : tCommon('save')}
                </Button>
            </div>
        </form>
    );
}
