import type { SpecimenImage } from '@/api/specimen-image/validation/specimen-image-schema';
import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import { useSpecimenPredictionLabel } from '@/features/review/specimens-table/hooks/use-specimen-prediction-label';
import {
    getAppPrediction,
    SPECIMEN_CLASSIFICATION_AXES,
} from '@/features/review/specimens-table/utils/get-app-prediction';
import { isThumbnailImage } from '@/lib/specimen/is-thumbnail-image';
import { Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment } from 'react';
import SpecimenReviewSection from './specimen-review-section';
import SpecimenSectionEditButton from './specimen-section-edit-button';
import VisualVerificationEditSection from './visual-verification-edit-section';
import type { SectionEditState } from '@/features/review/specimens-table/types/specimen-review';

interface VisualVerificationSectionProps {
    specimen: Specimen;
    image: SpecimenImage | null;
    editState: SectionEditState;
    onEditingChange: (isEditing: boolean) => void;
}

export default function VisualVerificationSection({
    specimen,
    image,
    editState,
    onEditingChange,
}: VisualVerificationSectionProps) {
    const t = useTranslations('ReviewImage');
    const tDialog = useTranslations('SpecimenReviewDialog');
    const getPredictionLabel = useSpecimenPredictionLabel();
    const visualVerifications = SPECIMEN_CLASSIFICATION_AXES.map(field => ({
        field,
        ...getAppPrediction(image, field),
    }));
    const isVerified = visualVerifications.some(
        visualVerification => visualVerification.isEdited,
    );
    const isCurrentImageThumbnail =
        image !== null && isThumbnailImage(specimen, image);
    if (editState === 'editing' && image) {
        return (
            <VisualVerificationEditSection
                specimenId={specimen.id}
                image={image}
                onClose={() => onEditingChange(false)}
            />
        );
    }
    return (
        <SpecimenReviewSection
            icon={Pencil}
            title={tDialog('visualVerification')}
            headerContent={
                <SpecimenSectionEditButton
                    sectionTitle={tDialog('visualVerification')}
                    editState={editState}
                    disabled={!isCurrentImageThumbnail}
                    onClick={() => onEditingChange(true)}
                />
            }
        >
            {editState !== 'readOnly' &&
                image !== null &&
                !isCurrentImageThumbnail && (
                    <p className="text-muted-foreground text-xs">
                        {t('thumbnailOnlyEditable')}
                    </p>
                )}
            {!isVerified ? (
                <p className="text-muted-foreground text-sm">
                    {tDialog('sameAsAppPrediction')}
                </p>
            ) : (
                <div className="space-y-1">
                    <p className="text-muted-foreground text-xs">
                        {tDialog('visualVerificationDescription')}
                    </p>
                    <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
                        {visualVerifications.map(visualVerification => (
                            <Fragment key={visualVerification.field}>
                                <dt className="text-muted-foreground">
                                    {t(visualVerification.field)}
                                </dt>
                                <dd>
                                    {getPredictionLabel(
                                        visualVerification.field,
                                        visualVerification.editedValue,
                                    )}
                                </dd>
                            </Fragment>
                        ))}
                    </dl>
                </div>
            )}
        </SpecimenReviewSection>
    );
}
