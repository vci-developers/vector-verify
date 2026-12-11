'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { GetSessionSpecimensCountSuccessPayload } from '@/api/specimen/validation/get-session-specimens-count-schema';
import type { SpecimenClassificationAxis } from '@/api/specimen/validation/specimen-schema';
import {
    Card,
    CardAction,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import EmptyBanner from '@/components/ui/empty-banner';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import CompositionBreakdown from '@/features/operations/specimen-composition/components/composition-breakdown';
import { buildSpecimenChartConfig } from '@/features/operations/specimen-composition/utils/specimen-composition-helpers';
import { sumSessionSpecimenCountsByClass } from '@/features/operations/field-user-compliance/utils/collector-sheet-helpers';

const SPECIMEN_CLASSIFICATION_AXES: SpecimenClassificationAxis[] = [
    'species',
    'sex',
    'abdomenStatus',
];

interface CollectorCompositionCardProps {
    sessionSpecimenCounts: GetSessionSpecimensCountSuccessPayload['sessions'];
}

export default function CollectorCompositionCard({
    sessionSpecimenCounts,
}: CollectorCompositionCardProps) {
    const t = useTranslations('OperationsFieldTeamPerformance');
    const tComposition = useTranslations('OperationsSpecimenComposition');
    const [selectedAxis, setSelectedAxis] =
        useState<SpecimenClassificationAxis>('species');
    const specimenCountsByClass = sumSessionSpecimenCountsByClass(
        selectedAxis,
        sessionSpecimenCounts,
    );
    const totalSpecimenCount = specimenCountsByClass.reduce(
        (total, { specimenCount }) => total + specimenCount,
        0,
    );

    return (
        <Card className="border-border/50 gap-4 py-4">
            <CardHeader className="px-4">
                <CardTitle className="text-sm">{t('composition')}</CardTitle>
                <CardAction>
                    <Tabs
                        value={selectedAxis}
                        onValueChange={axis =>
                            setSelectedAxis(axis as SpecimenClassificationAxis)
                        }
                    >
                        <TabsList className="bg-muted/50 rounded-full p-1">
                            {SPECIMEN_CLASSIFICATION_AXES.map(
                                specimenClassificationAxis => (
                                    <TabsTrigger
                                        key={specimenClassificationAxis}
                                        value={specimenClassificationAxis}
                                        className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full px-4 py-2 text-sm font-medium"
                                    >
                                        {t('classificationAxis', {
                                            axis: specimenClassificationAxis,
                                        })}
                                    </TabsTrigger>
                                ),
                            )}
                        </TabsList>
                    </Tabs>
                </CardAction>
            </CardHeader>
            <CardContent className="px-4">
                {totalSpecimenCount === 0 ? (
                    <EmptyBanner message={tComposition('noSpecimenData')} />
                ) : (
                    <CompositionBreakdown
                        specimenCountsByClass={specimenCountsByClass}
                        totalSpecimenCount={totalSpecimenCount}
                        specimenChartConfig={buildSpecimenChartConfig(
                            selectedAxis,
                            specimenCountsByClass.map(
                                ({ specimenClass }) => specimenClass,
                            ),
                        )}
                    />
                )}
            </CardContent>
        </Card>
    );
}
