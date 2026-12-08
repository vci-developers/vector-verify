'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { FlaskConical } from 'lucide-react';
import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import { usePutSpecimenById } from '@/api/specimen/hooks/use-put-specimen-by-id';
import { specimenKeys } from '@/api/specimen/specimen-keys';
import { reviewLogKeys } from '@/api/review-log/review-log-keys';
import { Field, FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
    molecularSpeciesFormSchema,
    type MolecularSpeciesFormInput,
} from '@/features/review/specimens-table/validation/molecular-species-form-schema';
import SpecimenReviewSection from './specimen-review-section';
import SpecimenSectionFormActions from './specimen-section-form-actions';

interface MolecularEditSectionProps {
    specimen: Specimen;
    onClose: () => void;
}

export default function MolecularEditSection({
    specimen,
    onClose,
}: MolecularEditSectionProps) {
    const t = useTranslations('ReviewSpecimens');
    const tReviewImage = useTranslations('ReviewImage');
    const tDialog = useTranslations('SpecimenReviewDialog');
    const queryClient = useQueryClient();
    const { mutate: putSpecimenById, isPending: isPutSpecimenByIdPending } =
        usePutSpecimenById();
    const [isRefreshing, setIsRefreshing] = useState(false);
    const molecularSpeciesForm = useForm<MolecularSpeciesFormInput>({
        resolver: zodResolver(molecularSpeciesFormSchema),
        defaultValues: { molecularSpecies: specimen.molecularSpecies ?? '' },
    });
    const isSaving = isPutSpecimenByIdPending || isRefreshing;
    const isMolecularSpeciesInvalid =
        molecularSpeciesForm.formState.errors.molecularSpecies !== undefined;

    function handleSave({ molecularSpecies }: MolecularSpeciesFormInput) {
        putSpecimenById(
            {
                specimenId: specimen.id,
                requestBody: { molecularSpecies: molecularSpecies || null },
            },
            {
                onSuccess: async putSpecimenByIdResult => {
                    if (!putSpecimenByIdResult.ok) {
                        toast.error(t('molecularSpeciesSaveError'));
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
                    toast.success(t('molecularSpeciesSaveSuccess'));
                    onClose();
                },
                onError: () => toast.error(t('molecularSpeciesSaveError')),
            },
        );
    }

    return (
        <form onSubmit={molecularSpeciesForm.handleSubmit(handleSave)}>
            <SpecimenReviewSection
                icon={FlaskConical}
                title={tDialog('molecular')}
                headerContent={
                    <SpecimenSectionFormActions
                        isSaving={isSaving}
                        canSave
                        onCancel={onClose}
                    />
                }
            >
                <dl className="grid grid-cols-[8rem_1fr] items-center gap-y-1 text-sm">
                    <dt className="text-muted-foreground">
                        {tReviewImage('species')}
                    </dt>
                    <dd>
                        <Field data-invalid={isMolecularSpeciesInvalid}>
                            <Input
                                id="molecular-species-edit"
                                aria-label={t('molecularSpecies')}
                                aria-invalid={isMolecularSpeciesInvalid}
                                autoFocus
                                disabled={isSaving}
                                className="h-7"
                                {...molecularSpeciesForm.register(
                                    'molecularSpecies',
                                )}
                            />
                            {isMolecularSpeciesInvalid && (
                                <FieldError
                                    errors={[
                                        {
                                            message: t(
                                                'molecularSpeciesTooLong',
                                            ),
                                        },
                                    ]}
                                />
                            )}
                        </Field>
                    </dd>
                </dl>
            </SpecimenReviewSection>
        </form>
    );
}
