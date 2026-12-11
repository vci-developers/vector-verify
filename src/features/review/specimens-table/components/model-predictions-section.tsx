import type { SpecimenImage } from '@/api/specimen-image/validation/specimen-image-schema';
import { Bot } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment } from 'react';
import { useSpecimenPredictionLabel } from '@/features/review/specimens-table/hooks/use-specimen-prediction-label';
import {
    getAppPrediction,
    SPECIMEN_CLASSIFICATION_AXES,
} from '@/features/review/specimens-table/utils/get-app-prediction';
import SpecimenReviewSection from './specimen-review-section';

export default function ModelPredictionsSection({
    image,
}: {
    image: SpecimenImage | null;
}) {
    const t = useTranslations('ReviewImage');
    const tDialog = useTranslations('SpecimenReviewDialog');
    const getPredictionLabel = useSpecimenPredictionLabel();
    return (
        <SpecimenReviewSection icon={Bot} title={t('modelPredictions')}>
            <div className="bg-muted/40 space-y-1 rounded-md border px-3 py-2">
                <p className="text-xs font-semibold">{tDialog('app')}</p>
                <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
                    {SPECIMEN_CLASSIFICATION_AXES.map(field => (
                        <Fragment key={field}>
                            <dt className="text-muted-foreground">
                                {t(field)}
                            </dt>
                            <dd>
                                {getPredictionLabel(
                                    field,
                                    getAppPrediction(image, field).appValue,
                                )}
                            </dd>
                        </Fragment>
                    ))}
                </dl>
            </div>
        </SpecimenReviewSection>
    );
}
