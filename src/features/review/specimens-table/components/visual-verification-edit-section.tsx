'use client';

import type { SpecimenImage } from '@/api/specimen-image/validation/specimen-image-schema';
import { usePredictionEditForm } from '@/features/review/workspace/image/hooks/use-prediction-edit-form';
import { Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';
import PredictionSelectRows from './prediction-select-rows';
import SpecimenReviewSection from './specimen-review-section';
import SpecimenSectionFormActions from './specimen-section-form-actions';

interface VisualVerificationEditSectionProps {
    specimenId: number;
    image: SpecimenImage;
    onClose: () => void;
}

export default function VisualVerificationEditSection({
    specimenId,
    image,
    onClose,
}: VisualVerificationEditSectionProps) {
    const tDialog = useTranslations('SpecimenReviewDialog');
    const { predictionEditForm, onSubmit, isPending } = usePredictionEditForm({
        specimenId,
        image,
        onClose,
    });

    return (
        <form onSubmit={onSubmit}>
            <SpecimenReviewSection
                icon={Pencil}
                title={tDialog('visualVerification')}
                headerContent={
                    <SpecimenSectionFormActions
                        isSaving={isPending}
                        canSave
                        onCancel={onClose}
                    />
                }
            >
                <p className="text-muted-foreground text-xs">
                    {tDialog('visualVerificationDescription')}
                </p>
                <dl className="grid grid-cols-[8rem_1fr] items-center gap-y-1 text-sm">
                    <PredictionSelectRows
                        predictionForm={predictionEditForm}
                        idPrefix="visual-verification"
                    />
                </dl>
            </SpecimenReviewSection>
        </form>
    );
}
