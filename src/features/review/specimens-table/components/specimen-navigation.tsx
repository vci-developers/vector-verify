import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface SpecimenNavigationProps {
    position: number;
    total: number;
    disabled: boolean;
    onNavigate: (direction: -1 | 1) => void;
}

export default function SpecimenNavigation({
    position,
    total,
    disabled,
    onNavigate,
}: SpecimenNavigationProps) {
    const t = useTranslations('SpecimenReviewDialog');
    return (
        <div className="flex items-center gap-2">
            <Button
                type="button"
                variant="outline"
                size="icon"
                className="cursor-pointer"
                aria-label={t('previousSpecimen')}
                disabled={disabled || position <= 1}
                onClick={() => onNavigate(-1)}
            >
                <ChevronLeft aria-hidden="true" />
            </Button>
            <span className="text-muted-foreground text-sm">
                {t('positionOfTotal', { position, total })}
            </span>
            <Button
                type="button"
                variant="outline"
                size="icon"
                className="cursor-pointer"
                aria-label={t('nextSpecimen')}
                disabled={disabled || position >= total}
                onClick={() => onNavigate(1)}
            >
                <ChevronRight aria-hidden="true" />
            </Button>
        </div>
    );
}
