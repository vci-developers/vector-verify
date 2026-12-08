import type { PredictionEditFormInput } from '@/features/review/validation/prediction-edit-form-schema';

export function buildPredictionFromFormInput(
    formInput: PredictionEditFormInput,
) {
    if (!formInput.genus) return null;
    const isNonMosquito = formInput.genus === 'Non-Mosquito';
    const isMale = formInput.sex === 'Male';
    return {
        species:
            formInput.genus === 'Anopheles'
                ? `Anopheles ${formInput.anophelesSpecies}`
                : formInput.genus,
        sex: isNonMosquito ? null : (formInput.sex ?? null),
        abdomenStatus:
            isNonMosquito || isMale ? null : (formInput.abdomenStatus ?? null),
    };
}
