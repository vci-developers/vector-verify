'use client';

import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import type { SpecimenChangelog } from '@/features/review/specimens-table/types/specimen-changelog';
import { Microscope, Pencil, Tag, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import SpecimenChangelogTimeline from './specimen-changelog-timeline';

interface SpecimenChangelogDrawerProps {
    changelog: SpecimenChangelog;
    siteDisplayName: string;
}

export default function SpecimenChangelogDrawer({
    changelog,
    siteDisplayName,
}: SpecimenChangelogDrawerProps) {
    const t = useTranslations('SpecimenChangelog');
    const tCommon = useTranslations('Common');
    const editsNewestFirst = [...changelog.edits].sort(
        (first, second) =>
            second.createdAt - first.createdAt || second.id - first.id,
    );
    const groups = [
        {
            scope: 'specimen' as const,
            label: 'specimenId',
            Icon: Tag,
            edits: editsNewestFirst.filter(edit => edit.scope === 'specimen'),
        },
        {
            scope: 'image' as const,
            label: 'predictions',
            Icon: Microscope,
            edits: editsNewestFirst.filter(edit => edit.scope === 'image'),
        },
    ].filter(group => group.edits.length > 0);

    if (editsNewestFirst.length === 0) {
        return (
            <span>
                <span aria-hidden="true">—</span>
                <span className="sr-only">{t('noChanges')}</span>
            </span>
        );
    }

    return (
        <Sheet>
            <SheetTrigger asChild>
                <Button
                    variant="ghost"
                    size="sm"
                    aria-label={t('openChanges', {
                        specimenId: changelog.specimenId,
                        count: editsNewestFirst.length,
                    })}
                >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    {editsNewestFirst.length}
                </Button>
            </SheetTrigger>
            <SheetContent
                side="right"
                showCloseButton={false}
                className="w-full gap-0 sm:max-w-xl"
            >
                <SheetHeader className="border-b pr-16">
                    <SheetTitle>
                        {t('title', { specimenId: changelog.specimenId })}
                    </SheetTitle>
                    <SheetDescription>
                        {t('context', {
                            sessionId: changelog.sessionId,
                            siteDisplayName,
                        })}
                    </SheetDescription>
                </SheetHeader>
                <SheetClose asChild>
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        className="absolute top-3 right-3"
                        aria-label={tCommon('close')}
                    >
                        <X className="size-4" aria-hidden="true" />
                    </Button>
                </SheetClose>
                <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
                    <div className="space-y-1">
                        <h2 className="text-sm font-semibold">
                            {t('reviewChanges', {
                                count: editsNewestFirst.length,
                            })}
                        </h2>
                        <p className="text-muted-foreground text-xs">
                            {t('timezone', { timezone: changelog.timezone })}
                        </p>
                    </div>
                    <div className="space-y-8">
                        {groups.map(({ scope, label, Icon, edits }) => (
                            <SpecimenChangelogTimeline
                                key={scope}
                                scope={scope}
                                title={t(label)}
                                Icon={Icon}
                                edits={edits}
                                timezone={changelog.timezone}
                            />
                        ))}
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}
