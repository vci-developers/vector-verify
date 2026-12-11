import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import { useSpecimenPredictionLabel } from '@/features/review/specimens-table/hooks/use-specimen-prediction-label';
import { Microscope } from 'lucide-react';
import { useTranslations } from 'next-intl';
import SpecimenReviewSection from './specimen-review-section';
import SpecimenSectionEditButton from './specimen-section-edit-button';
import MorphologicalEditSection from './morphological-edit-section';
import type { SectionEditState } from '@/features/review/specimens-table/types/specimen-review';

interface MorphologicalSectionProps {
    specimen: Specimen;
    editState: SectionEditState;
    onEditingChange: (isEditing: boolean) => void;
}

export default function MorphologicalSection({
    specimen,
    editState,
    onEditingChange,
}: MorphologicalSectionProps) {
    const t = useTranslations('ReviewImage');
    const tDialog = useTranslations('SpecimenReviewDialog');
    const getPredictionLabel = useSpecimenPredictionLabel();
    if (editState === 'editing') {
        return (
            <MorphologicalEditSection
                specimen={specimen}
                onClose={() => onEditingChange(false)}
            />
        );
    }
    return (
        <SpecimenReviewSection
            icon={Microscope}
            title={tDialog('morphological')}
            headerContent={
                <SpecimenSectionEditButton
                    sectionTitle={tDialog('morphological')}
                    editState={editState}
                    onClick={() => onEditingChange(true)}
                />
            }
        >
            <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
                <dt className="text-muted-foreground">{t('species')}</dt>
                <dd>{specimen.morphSpecies || '—'}</dd>
                <dt className="text-muted-foreground">{t('sex')}</dt>
                <dd>{getPredictionLabel('sex', specimen.morphSex)}</dd>
                <dt className="text-muted-foreground">{t('abdomenStatus')}</dt>
                <dd>
                    {getPredictionLabel(
                        'abdomenStatus',
                        specimen.morphAbdomenStatus,
                    )}
                </dd>
            </dl>
        </SpecimenReviewSection>
    );
}
