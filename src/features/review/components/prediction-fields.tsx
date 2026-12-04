import PredictionSelectField from '@/features/review/components/prediction-select-field';
import {
    editableAbdomenStatusSchema,
    editableAnophelesSpeciesSchema,
    editableGenusSchema,
    editableSexSchema,
    type PredictionEditFormInput,
} from '@/features/review/validation/prediction-edit-form-schema';
import { useTranslations } from 'next-intl';
import { Fragment } from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';

interface PredictionFieldsProps {
    predictionForm: UseFormReturn<PredictionEditFormInput>;
    idPrefix: string;
}

export default function PredictionFields({
    predictionForm,
    idPrefix,
}: PredictionFieldsProps) {
    const t = useTranslations('ReviewImage');
    const watchGenus = predictionForm.watch('genus');
    const watchSex = predictionForm.watch('sex');

    const isNonMosquito = watchGenus === 'Non-Mosquito';
    const isAnopheles = watchGenus === 'Anopheles';
    const isMale = watchSex === 'Male';

    function handleGenusChange(
        value: NonNullable<PredictionEditFormInput['genus']>,
    ) {
        predictionForm.setValue('genus', value);
        predictionForm.setValue('anophelesSpecies', null);
        predictionForm.setValue('sex', null);
        predictionForm.setValue('abdomenStatus', null);
        predictionForm.clearErrors();
    }

    function handleSexChange(
        value: NonNullable<PredictionEditFormInput['sex']>,
    ) {
        predictionForm.setValue('sex', value);
        predictionForm.setValue('abdomenStatus', null);
        predictionForm.clearErrors(['sex', 'abdomenStatus']);
    }

    return (
        <Fragment>
            <Controller
                name="genus"
                control={predictionForm.control}
                render={({ field, fieldState }) => (
                    <PredictionSelectField
                        id={`${idPrefix}-genus`}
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
                control={predictionForm.control}
                render={({ field, fieldState }) => (
                    <PredictionSelectField
                        id={`${idPrefix}-species`}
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
                control={predictionForm.control}
                render={({ field, fieldState }) => (
                    <PredictionSelectField
                        id={`${idPrefix}-sex`}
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
                control={predictionForm.control}
                render={({ field, fieldState }) => (
                    <PredictionSelectField
                        id={`${idPrefix}-abdomen-status`}
                        label={t('abdomenStatus')}
                        options={editableAbdomenStatusSchema.options}
                        value={field.value}
                        onValueChange={field.onChange}
                        isApplicable={!isNonMosquito && !isMale}
                        error={fieldState.error}
                    />
                )}
            />
        </Fragment>
    );
}
