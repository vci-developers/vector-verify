'use client';

import type { SpecimenImage } from '@/api/specimen-image/validation/specimen-image-schema';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import PredictionSelectField from '@/features/review/workspace/image/components/prediction-select-field';
import {
    editableAbdomenStatusSchema,
    editableAnophelesSpeciesSchema,
    editableGenusSchema,
    editableSexSchema,
    type PredictionEditFormInput,
} from '@/features/review/validation/prediction-edit-form-schema';
import { usePredictionEditForm } from '@/features/review/workspace/image/hooks/use-prediction-edit-form';
import { useTranslations } from 'next-intl';
import { Controller } from 'react-hook-form';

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
    const { predictionEditForm, onSubmit, isPending } = usePredictionEditForm({
        specimenId,
        image,
        onClose,
    });

    const watchGenus = predictionEditForm.watch('genus');
    const watchSex = predictionEditForm.watch('sex');

    const isNonMosquito = watchGenus === 'Non-Mosquito';
    const isAnopheles = watchGenus === 'Anopheles';
    const isMale = watchSex === 'Male';

    function handleGenusChange(
        value: NonNullable<PredictionEditFormInput['genus']>,
    ) {
        predictionEditForm.setValue('genus', value);
        predictionEditForm.setValue('anophelesSpecies', null);
        predictionEditForm.setValue('sex', null);
        predictionEditForm.setValue('abdomenStatus', null);
        predictionEditForm.clearErrors();
    }

    function handleSexChange(
        value: NonNullable<PredictionEditFormInput['sex']>,
    ) {
        predictionEditForm.setValue('sex', value);
        predictionEditForm.setValue('abdomenStatus', null);
        predictionEditForm.clearErrors(['sex', 'abdomenStatus']);
    }

    return (
        <form onSubmit={onSubmit} className="space-y-4">
            <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                    <Controller
                        name="genus"
                        control={predictionEditForm.control}
                        render={({ field, fieldState }) => (
                            <PredictionSelectField
                                id="prediction-edit-genus"
                                label={t('genus')}
                                options={editableGenusSchema.options}
                                value={field.value}
                                onValueChange={handleGenusChange}
                                isApplicable
                                error={fieldState.error}
                            />
                        )}
                    />

                    <Controller
                        name="anophelesSpecies"
                        control={predictionEditForm.control}
                        render={({ field, fieldState }) => (
                            <PredictionSelectField
                                id="prediction-edit-species"
                                label={t('species')}
                                options={editableAnophelesSpeciesSchema.options}
                                value={field.value}
                                onValueChange={field.onChange}
                                isApplicable={isAnopheles}
                                error={fieldState.error}
                            />
                        )}
                    />

                    <Controller
                        name="sex"
                        control={predictionEditForm.control}
                        render={({ field, fieldState }) => (
                            <PredictionSelectField
                                id="prediction-edit-sex"
                                label={t('sex')}
                                options={editableSexSchema.options}
                                value={field.value}
                                onValueChange={handleSexChange}
                                isApplicable={!isNonMosquito}
                                error={fieldState.error}
                            />
                        )}
                    />

                    <Controller
                        name="abdomenStatus"
                        control={predictionEditForm.control}
                        render={({ field, fieldState }) => (
                            <PredictionSelectField
                                id="prediction-edit-abdomen-status"
                                label={t('abdomenStatus')}
                                options={editableAbdomenStatusSchema.options}
                                value={field.value}
                                onValueChange={field.onChange}
                                isApplicable={!isNonMosquito && !isMale}
                                error={fieldState.error}
                            />
                        )}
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
