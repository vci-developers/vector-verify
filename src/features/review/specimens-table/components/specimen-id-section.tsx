import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import type { SpecimenImage } from '@/api/specimen-image/validation/specimen-image-schema';
import type { ReviewLog } from '@/api/review-log/validation/review-log-schema';
import { Badge } from '@/components/ui/badge';
import { getSpecimenIdEditHistory } from '@/features/review/workspace/image/utils/get-specimen-id-edit-history';
import { isThumbnailImage } from '@/lib/specimen/is-thumbnail-image';
import { Tag } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment } from 'react';
import SpecimenReviewSection from './specimen-review-section';
import SpecimenSectionEditButton from './specimen-section-edit-button';
import SpecimenIdEditSection from './specimen-id-edit-section';
import type { SectionEditState } from '@/features/review/specimens-table/types/specimen-review';

interface SpecimenIdSectionProps {
    specimen: Specimen;
    image: SpecimenImage | null;
    reviewLogs?: ReviewLog[];
    editState: SectionEditState;
    onEditingChange: (isEditing: boolean) => void;
}

export default function SpecimenIdSection({
    specimen,
    image,
    reviewLogs,
    editState,
    onEditingChange,
}: SpecimenIdSectionProps) {
    const t = useTranslations('ReviewImage');
    const specimenIdEditHistory = reviewLogs
        ? getSpecimenIdEditHistory(reviewLogs, specimen.id)
        : undefined;
    const isCurrentImageThumbnail =
        image !== null && isThumbnailImage(specimen, image);
    if (editState === 'editing') {
        return (
            <SpecimenIdEditSection
                specimen={specimen}
                canSave={isCurrentImageThumbnail}
                onClose={() => onEditingChange(false)}
            />
        );
    }
    return (
        <SpecimenReviewSection
            icon={Tag}
            title={t('specimenId')}
            headerContent={
                <Fragment>
                    {specimenIdEditHistory && (
                        <Badge variant="secondary">{t('edited')}</Badge>
                    )}
                    {isCurrentImageThumbnail && (
                        <span className="ml-auto">
                            <SpecimenSectionEditButton
                                sectionTitle={t('specimenId')}
                                editState={editState}
                                onClick={() => onEditingChange(true)}
                            />
                        </span>
                    )}
                </Fragment>
            }
        >
            <div className="space-y-1">
                <p className="text-lg font-semibold">
                    {specimen.specimenId.trim() || '—'}
                </p>
                {specimenIdEditHistory && (
                    <p className="text-muted-foreground text-xs">
                        {t('originalSpecimenId', {
                            value: specimenIdEditHistory.originalValue,
                        })}
                    </p>
                )}
            </div>
        </SpecimenReviewSection>
    );
}
