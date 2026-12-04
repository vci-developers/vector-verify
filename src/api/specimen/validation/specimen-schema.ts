import { z } from 'zod';
import { specimenImageSchema } from '@/api/specimen-image/validation/specimen-image-schema';
import { sessionSchema } from '@/api/session/validation/session-schema';

export const specimenSchema = z.object({
    id: z.number(),
    specimenId: z.string(),
    sessionId: z.number(),
    sessionUnitId: z.number().nullable().optional(),
    thumbnailUrl: z.string().nullable(),
    thumbnailImageId: z.number().nullable(),
    shouldProcessFurther: z.boolean().optional(),
    images: z.array(specimenImageSchema).optional(),
    expectedImages: z.number().optional(),
    molecularSpecies: z.string().nullable().optional(),
    morphSpecies: z.string().nullable(),
    morphSex: z.string().nullable(),
    morphAbdomenStatus: z.string().nullable(),
    thumbnailImage: specimenImageSchema.nullable(),
    session: sessionSchema.optional(),
});

export type Specimen = z.infer<typeof specimenSchema>;
export type SpecimenClassificationAxis = 'species' | 'sex' | 'abdomenStatus';
