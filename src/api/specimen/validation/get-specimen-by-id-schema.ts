import { z } from 'zod';
import { specimenSchema } from '@/api/specimen/validation/specimen-schema';

export const getSpecimenByIdParamsSchema = z.object({
    specimenId: z.coerce.number().int().positive(),
});

export const getSpecimenByIdResponseSchema = specimenSchema.omit({
    session: true,
});

export type GetSpecimenByIdResponseBody = z.infer<
    typeof getSpecimenByIdResponseSchema
>;

export type GetSpecimenByIdSuccessPayload = GetSpecimenByIdResponseBody;
