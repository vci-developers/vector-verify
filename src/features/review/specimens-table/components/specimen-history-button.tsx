import { Button } from '@/components/ui/button';
import { History } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface SpecimenHistoryButtonProps {
    specimenId: string;
    changeCount: number;
    onClick: () => void;
}

export default function SpecimenHistoryButton({
    specimenId,
    changeCount,
    onClick,
}: SpecimenHistoryButtonProps) {
    const t = useTranslations('SpecimenChangelog');

    if (changeCount === 0) {
        return (
            <span>
                <span aria-hidden="true">—</span>
                <span className="sr-only">{t('noChanges')}</span>
            </span>
        );
    }

    return (
        <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={t('openChanges', { specimenId, count: changeCount })}
            onClick={onClick}
        >
            <History className="size-3.5" aria-hidden="true" />
            {changeCount}
        </Button>
    );
}
