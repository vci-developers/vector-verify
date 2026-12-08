import { Button } from '@/components/ui/button';
import type { SectionEditState } from '@/features/review/specimens-table/types/specimen-review';
import { Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface SpecimenSectionEditButtonProps {
    sectionTitle: string;
    editState: SectionEditState;
    disabled?: boolean;
    onClick: () => void;
}

export default function SpecimenSectionEditButton({
    sectionTitle,
    editState,
    disabled = false,
    onClick,
}: SpecimenSectionEditButtonProps) {
    const t = useTranslations('SpecimenReviewDialog');
    const tReviewImage = useTranslations('ReviewImage');
    if (editState !== 'available' && editState !== 'locked') return null;
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={t('editSection', { section: sectionTitle })}
            disabled={editState === 'locked' || disabled}
            className="ml-auto cursor-pointer"
            onClick={onClick}
        >
            <Pencil aria-hidden="true" />
            {tReviewImage('edit')}
        </Button>
    );
}
