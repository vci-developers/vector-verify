'use client';

import {
    editableAbdomenStatusSchema,
    editableAnophelesSpeciesSchema,
    editableGenusSchema,
    editableSexSchema,
    type PredictionEditFormInput,
} from '@/features/review/validation/prediction-edit-form-schema';
import { useTranslations } from 'next-intl';
import { Fragment } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import PredictionSelect from './prediction-select';

const ANOPHELES_PREFIX = 'Anopheles ';
const speciesOptions = editableGenusSchema.options.flatMap(genus =>
    genus === 'Anopheles'
        ? editableAnophelesSpeciesSchema.options.map(
              anophelesSpecies => `${ANOPHELES_PREFIX}${anophelesSpecies}`,
          )
        : [genus],
);

interface PredictionSelectRowsProps {
    predictionForm: UseFormReturn<PredictionEditFormInput>;
    idPrefix: string;
}

export default function PredictionSelectRows({
    predictionForm,
    idPrefix,
}: PredictionSelectRowsProps) {
    const t = useTranslations('ReviewImage');
    const { genus, anophelesSpecies, sex, abdomenStatus } =
        predictionForm.watch();
    const { errors } = predictionForm.formState;
    const isNonMosquito = genus === 'Non-Mosquito';
    const isMale = sex === 'Male';
    const speciesValue =
        genus === 'Anopheles'
            ? anophelesSpecies && `${ANOPHELES_PREFIX}${anophelesSpecies}`
            : genus;

    function handleSpeciesChange(value: string) {
        const selectedAnophelesSpecies = value.startsWith(ANOPHELES_PREFIX)
            ? editableAnophelesSpeciesSchema.parse(
                  value.slice(ANOPHELES_PREFIX.length),
              )
            : null;
        const selectedGenus = selectedAnophelesSpecies
            ? 'Anopheles'
            : editableGenusSchema.parse(value);
        if (selectedGenus !== genus) {
            predictionForm.setValue('genus', selectedGenus);
            predictionForm.setValue('sex', null);
            predictionForm.setValue('abdomenStatus', null);
            predictionForm.clearErrors();
        }
        predictionForm.setValue('anophelesSpecies', selectedAnophelesSpecies);
        predictionForm.clearErrors(['genus', 'anophelesSpecies']);
    }

    function handleSexChange(value: string) {
        predictionForm.setValue('sex', editableSexSchema.parse(value));
        predictionForm.setValue('abdomenStatus', null);
        predictionForm.clearErrors(['sex', 'abdomenStatus']);
    }

    function handleAbdomenStatusChange(value: string) {
        predictionForm.setValue(
            'abdomenStatus',
            editableAbdomenStatusSchema.parse(value),
        );
        predictionForm.clearErrors('abdomenStatus');
    }

    return (
        <Fragment>
            <dt className="text-muted-foreground">{t('species')}</dt>
            <dd>
                <PredictionSelect
                    id={`${idPrefix}-species`}
                    field="species"
                    options={speciesOptions}
                    value={speciesValue}
                    onValueChange={handleSpeciesChange}
                    isApplicable
                    error={errors.genus ?? errors.anophelesSpecies}
                />
            </dd>
            <dt className="text-muted-foreground">{t('sex')}</dt>
            <dd>
                <PredictionSelect
                    id={`${idPrefix}-sex`}
                    field="sex"
                    options={editableSexSchema.options}
                    value={sex}
                    onValueChange={handleSexChange}
                    isApplicable={!isNonMosquito}
                    error={errors.sex}
                />
            </dd>
            <dt className="text-muted-foreground">{t('abdomenStatus')}</dt>
            <dd>
                <PredictionSelect
                    id={`${idPrefix}-abdomenStatus`}
                    field="abdomenStatus"
                    options={editableAbdomenStatusSchema.options}
                    value={abdomenStatus}
                    onValueChange={handleAbdomenStatusChange}
                    isApplicable={!isNonMosquito && !isMale}
                    error={errors.abdomenStatus}
                />
            </dd>
        </Fragment>
    );
}
