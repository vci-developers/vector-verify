import type { SpecimenImage } from '@/api/specimen-image/validation/specimen-image-schema';
import type { SpecimenClassificationAxis } from '@/api/specimen/validation/specimen-schema';

export const SPECIMEN_CLASSIFICATION_AXES = [
    'species',
    'sex',
    'abdomenStatus',
] as const satisfies readonly SpecimenClassificationAxis[];

const appFieldByPredictionField = {
    species: 'appSpecies',
    sex: 'appSex',
    abdomenStatus: 'appAbdomenStatus',
} as const;

export function getAppPrediction(
    image: SpecimenImage | null,
    field: SpecimenClassificationAxis,
) {
    const editedValue = image?.[field] || null;
    const appValue = image?.[appFieldByPredictionField[field]] || editedValue;
    return { appValue, editedValue, isEdited: appValue !== editedValue };
}
