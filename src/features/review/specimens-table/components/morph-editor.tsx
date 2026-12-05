'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Pencil } from 'lucide-react';
import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import MorphEditForm from './morph-edit-form';

export default function MorphEditor({ specimen }: { specimen: Specimen }) {
    const t = useTranslations('ReviewSpecimens');
    const [isEditing, setIsEditing] = useState(false);

    return (
        <Popover open={isEditing} onOpenChange={setIsEditing}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t('editMorph', {
                        specimenId: specimen.specimenId,
                    })}
                >
                    <Pencil className="size-4" aria-hidden="true" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64">
                <MorphEditForm
                    specimen={specimen}
                    onClose={() => setIsEditing(false)}
                />
            </PopoverContent>
        </Popover>
    );
}
