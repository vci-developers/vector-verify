import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import { FlaskConical } from 'lucide-react';
import { useTranslations } from 'next-intl';
import SpecimenReviewSection from './specimen-review-section';
import SpecimenSectionEditButton from './specimen-section-edit-button';
import MolecularEditSection from './molecular-edit-section';
import type { SectionEditState } from '@/features/review/specimens-table/types/specimen-review';

interface MolecularSectionProps {
    specimen: Specimen;
    editState: SectionEditState;
    onEditingChange: (isEditing: boolean) => void;
}

export default function MolecularSection({
    specimen,
    editState,
    onEditingChange,
}: MolecularSectionProps) {
    const t = useTranslations('ReviewImage');
    const tDialog = useTranslations('SpecimenReviewDialog');
    if (editState === 'editing') {
        return (
            <MolecularEditSection
                specimen={specimen}
                onClose={() => onEditingChange(false)}
            />
        );
    }
    return (
        <SpecimenReviewSection
            icon={FlaskConical}
            title={tDialog('molecular')}
            headerContent={
                // TODO: remove edit function once Kenya is taken off read-only, read-only views should not be able to add lab results
                <SpecimenSectionEditButton
                    sectionTitle={tDialog('molecular')}
                    editState={editState}
                    onClick={() => onEditingChange(true)}
                />
            }
        >
            <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
                <dt className="text-muted-foreground">{t('species')}</dt>
                <dd>{specimen.molecularSpecies || '—'}</dd>
            </dl>
        </SpecimenReviewSection>
    );
}
