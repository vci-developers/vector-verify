import { Button } from '@/components/ui/button';
import { useTranslations } from 'next-intl';

interface SpecimenSectionFormActionsProps {
    isSaving: boolean;
    canSave: boolean;
    onCancel: () => void;
}

export default function SpecimenSectionFormActions({
    isSaving,
    canSave,
    onCancel,
}: SpecimenSectionFormActionsProps) {
    const tCommon = useTranslations('Common');
    return (
        <div className="ml-auto flex gap-2">
            <Button
                type="button"
                variant="outline"
                size="sm"
                className="cursor-pointer"
                disabled={isSaving}
                onClick={onCancel}
            >
                {tCommon('cancel')}
            </Button>
            <Button
                type="submit"
                size="sm"
                className="cursor-pointer"
                disabled={!canSave || isSaving}
            >
                {isSaving ? tCommon('saving') : tCommon('save')}
            </Button>
        </div>
    );
}
