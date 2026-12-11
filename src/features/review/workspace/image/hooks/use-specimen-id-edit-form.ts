'use client';

import { reviewLogKeys } from '@/api/review-log/review-log-keys';
import { usePutSpecimenById } from '@/api/specimen/hooks/use-put-specimen-by-id';
import { specimenKeys } from '@/api/specimen/specimen-keys';
import {
    putSpecimenByIdRequestSchema,
    type PutSpecimenByIdRequestBody,
} from '@/api/specimen/validation/put-specimen-by-id-schema';
import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { toast } from 'sonner';

interface UseSpecimenIdEditFormOptions {
    specimen: Specimen;
    canSave: boolean;
    onClose: () => void;
}

export function useSpecimenIdEditForm({
    specimen,
    canSave,
    onClose,
}: UseSpecimenIdEditFormOptions) {
    const t = useTranslations('ReviewImage');
    const queryClient = useQueryClient();
    const { mutate: putSpecimen, isPending } = usePutSpecimenById();
    const [isRefreshing, setIsRefreshing] = useState(false);
    const isSaving = isPending || isRefreshing;
    const form = useForm<PutSpecimenByIdRequestBody>({
        resolver: zodResolver(putSpecimenByIdRequestSchema),
        defaultValues: { specimenId: specimen.specimenId },
    });

    function handleSubmit(requestBody: PutSpecimenByIdRequestBody) {
        if (!canSave || isSaving) return;
        putSpecimen(
            { specimenId: specimen.id, requestBody },
            {
                onSuccess: async result => {
                    if (!result.ok) {
                        if (result.error.status === 409) {
                            form.setError('specimenId', {
                                type: 'server',
                                message: t('duplicateSpecimenId'),
                            });
                        } else {
                            toast.error(t('specimenIdEditError'));
                        }
                        return;
                    }

                    setIsRefreshing(true);
                    await Promise.all([
                        queryClient.invalidateQueries({
                            queryKey: specimenKeys.root,
                        }),
                        queryClient.invalidateQueries({
                            queryKey: reviewLogKeys.root,
                        }),
                    ]);
                    toast.success(t('specimenIdEditSuccess'));
                    onClose();
                },
                onError: () => toast.error(t('specimenIdEditError')),
            },
        );
    }

    return { form, onSubmit: form.handleSubmit(handleSubmit), isSaving };
}
