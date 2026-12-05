import { z } from 'zod';
import { specimenSchema } from '@/api/specimen/validation/specimen-schema';

export const putSpecimenByIdParamsSchema = z.object({
    specimenId: z.coerce.number().int().positive(),
});

export const putSpecimenByIdRequestSchema = z
    .object({
        specimenId: z.string().trim().min(1),
        molecularSpecies: z.string().trim().max(255).nullable(),
        morphSpecies: z.string().trim().max(255).nullable(),
        morphSex: z.string().trim().max(50).nullable(),
        morphAbdomenStatus: z.string().trim().max(100).nullable(),
    })
    .partial()
    .refine(
        requestBody =>
            requestBody.specimenId !== undefined ||
            requestBody.molecularSpecies !== undefined ||
            requestBody.morphSpecies !== undefined ||
            requestBody.morphSex !== undefined ||
            requestBody.morphAbdomenStatus !== undefined,
        {
            message:
                'One of specimenId, molecularSpecies, morphSpecies, morphSex or morphAbdomenStatus must be provided',
        },
    );

export const putSpecimenByIdResponseSchema = z.object({
    message: z.string(),
    specimen: specimenSchema,
});

export type PutSpecimenByIdRequestBody = z.infer<
    typeof putSpecimenByIdRequestSchema
>;
export type PutSpecimenByIdSuccessPayload = z.infer<
    typeof putSpecimenByIdResponseSchema
>;
