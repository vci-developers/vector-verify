import type { SpecimenClassificationAxis } from '@/api/specimen/validation/specimen-schema';
import {
    editableAbdomenStatusSchema,
    editableAnophelesSpeciesSchema,
    editableGenusSchema,
    editableSexSchema,
} from '@/features/review/validation/prediction-edit-form-schema';

export const ANOPHELES_PREFIX = 'Anopheles ';

export const PREDICTION_OPTIONS_BY_FIELD: Record<
    SpecimenClassificationAxis,
    readonly string[]
> = {
    species: editableGenusSchema.options.flatMap(genus =>
        genus === 'Anopheles'
            ? editableAnophelesSpeciesSchema.options.map(
                  anophelesSpecies => `${ANOPHELES_PREFIX}${anophelesSpecies}`,
              )
            : [genus],
    ),
    sex: editableSexSchema.options,
    abdomenStatus: editableAbdomenStatusSchema.options,
};
