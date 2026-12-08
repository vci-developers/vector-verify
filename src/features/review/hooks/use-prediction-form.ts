import type { SpecimenImage } from '@/api/specimen-image/validation/specimen-image-schema';
import {
    editableAbdomenStatusSchema,
    editableAnophelesSpeciesSchema,
    editableGenusSchema,
    editableSexSchema,
    predictionEditFormSchema,
    type PredictionEditFormInput,
} from '@/features/review/validation/prediction-edit-form-schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

export function usePredictionForm({
    species,
    sex,
    abdomenStatus,
}: Pick<SpecimenImage, 'species' | 'sex' | 'abdomenStatus'>) {
    const genus = editableGenusSchema.options.find(genusOption =>
        species?.startsWith(genusOption),
    );
    const anophelesSpecies = editableAnophelesSpeciesSchema.options.find(
        anophelesSpeciesOption => species?.endsWith(anophelesSpeciesOption),
    );
    return useForm<PredictionEditFormInput>({
        resolver: zodResolver(predictionEditFormSchema),
        defaultValues: {
            genus,
            anophelesSpecies,
            sex: editableSexSchema.safeParse(sex).data,
            abdomenStatus:
                editableAbdomenStatusSchema.safeParse(abdomenStatus).data,
        },
    });
}
