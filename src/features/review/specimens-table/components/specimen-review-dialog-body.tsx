'use client';

import { Fragment, useState, type ReactNode } from 'react';
import type { Specimen } from '@/api/specimen/validation/specimen-schema';
import type { SpecimenImage } from '@/api/specimen-image/validation/specimen-image-schema';
import type { ReviewLog } from '@/api/review-log/validation/review-log-schema';
import SpecimenImageCarousel from '@/components/specimen/specimen-image-carousel';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { useTranslations } from 'next-intl';
import SpecimenIdSection from './specimen-id-section';
import ModelPredictionsSection from './model-predictions-section';
import VisualVerificationSection from './visual-verification-section';
import MorphologicalSection from './morphological-section';
import MolecularSection from './molecular-section';
import SpecimenChangelogHistory from './specimen-changelog-history';
import type { SpecimenChangelog } from '@/features/review/specimens-table/types/specimen-changelog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type {
    SectionEditState,
    SpecimenReviewTab,
} from '@/features/review/specimens-table/types/specimen-review';

type EditableSection =
    | 'specimenId'
    | 'visualVerification'
    | 'morphological'
    | 'molecular';

interface SpecimenReviewDialogBodyProps {
    specimen: Specimen;
    reviewLogs?: ReviewLog[];
    changelog?: SpecimenChangelog;
    tab: SpecimenReviewTab;
    onTabChange: (tab: SpecimenReviewTab) => void;
    readOnly: boolean;
    position: number;
    total: number;
    onNavigate: (direction: -1 | 1) => void;
    children: ReactNode;
}

export default function SpecimenReviewDialogBody({
    specimen,
    reviewLogs,
    changelog,
    tab,
    onTabChange,
    readOnly,
    position,
    total,
    onNavigate,
    children,
}: SpecimenReviewDialogBodyProps) {
    const t = useTranslations('SpecimenReviewDialog');
    const [currentImage, setCurrentImage] = useState<SpecimenImage | null>(
        null,
    );
    const [editingSection, setEditingSection] =
        useState<EditableSection | null>(null);
    const isEditing = editingSection !== null;

    function getSectionProps(section: EditableSection, isReadOnly: boolean) {
        const editState: SectionEditState = isReadOnly
            ? 'readOnly'
            : editingSection === section
              ? 'editing'
              : isEditing
                ? 'locked'
                : 'available';
        return {
            editState,
            onEditingChange: (isSectionEditing: boolean) =>
                setEditingSection(isSectionEditing ? section : null),
        };
    }
    return (
        <Fragment>
            <div className="flex flex-wrap items-start justify-between gap-4 pr-8">
                {children}
                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="cursor-pointer"
                        aria-label={t('previousSpecimen')}
                        disabled={isEditing || position <= 1}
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
                        disabled={isEditing || position >= total}
                        onClick={() => onNavigate(1)}
                    >
                        <ChevronRight aria-hidden="true" />
                    </Button>
                </div>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
                <Card className="py-0 lg:col-span-3">
                    <CardContent className="p-4">
                        <SpecimenImageCarousel
                            enableKeyboardNavigation
                            navigationDisabled={isEditing}
                            specimen={specimen}
                            onCurrentImageChange={setCurrentImage}
                        />
                    </CardContent>
                </Card>
                <Card className="py-0 lg:relative lg:col-span-2">
                    <CardContent className="flex flex-col p-4 lg:absolute lg:inset-0">
                        <Tabs
                            value={tab}
                            onValueChange={value =>
                                onTabChange(value as SpecimenReviewTab)
                            }
                            className="min-h-0 flex-1 gap-4"
                        >
                            <TabsList className="bg-muted/50 rounded-full p-1">
                                <TabsTrigger
                                    value="details"
                                    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full px-4 py-2 text-sm font-medium"
                                >
                                    {t('detailsTab')}
                                </TabsTrigger>
                                <TabsTrigger
                                    value="history"
                                    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full px-4 py-2 text-sm font-medium"
                                >
                                    {t('historyTab', {
                                        count: changelog?.edits.length ?? 0,
                                    })}
                                </TabsTrigger>
                            </TabsList>
                            <TabsContent
                                value="details"
                                className="-mr-3 min-h-0 space-y-3 overflow-y-auto pr-3"
                            >
                                <SpecimenIdSection
                                    specimen={specimen}
                                    image={currentImage}
                                    reviewLogs={reviewLogs}
                                    {...getSectionProps('specimenId', readOnly)}
                                />
                                <Separator />
                                <ModelPredictionsSection image={currentImage} />
                                <Separator />
                                <VisualVerificationSection
                                    specimen={specimen}
                                    image={currentImage}
                                    {...getSectionProps(
                                        'visualVerification',
                                        readOnly,
                                    )}
                                />
                                <Separator />
                                <MorphologicalSection
                                    specimen={specimen}
                                    {...getSectionProps('morphological', false)}
                                />
                                <Separator />
                                <MolecularSection
                                    specimen={specimen}
                                    {...getSectionProps('molecular', false)}
                                />
                            </TabsContent>
                            <TabsContent
                                value="history"
                                className="-mr-3 min-h-0 overflow-y-auto pr-3"
                            >
                                <SpecimenChangelogHistory
                                    changelog={changelog}
                                />
                            </TabsContent>
                        </Tabs>
                    </CardContent>
                </Card>
            </div>
        </Fragment>
    );
}
