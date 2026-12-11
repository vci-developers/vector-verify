import { expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { siteSchema } from '@/api/site/validation/site-schema';
import { sessionSchema } from '@/api/session/validation/session-schema';
import { NextIntlClientProvider } from 'next-intl';
import { specimenSchema } from '@/api/specimen/validation/specimen-schema';
import { collectionCycleSchema } from '@/api/collection-cycle/validation/collection-cycle-schema';
import { Table, TableBody } from '@/components/ui/table';
import { TooltipProvider } from '@/components/ui/tooltip';
import SpecimensTableRow from '@/features/review/specimens-table/components/specimens-table-row';
import { buildSpecimenChangelog } from '@/features/review/specimens-table/utils/build-specimen-changelog';
import defaultMessages from '../../../../../messages/en.json';
import { createReviewLog } from '../../../../helpers/create-review-log';
import { createTestQueryClient } from '../../../../helpers/create-query-client';
import { QueryClientProvider } from '@tanstack/react-query';

const cycle = collectionCycleSchema.parse({
    id: 7,
    programId: 1,
    collectionScheduleId: 1,
    cycleNumber: 8,
    startDate: 0,
    endDate: 1,
    timezone: 'Africa/Kampala',
    createdAt: 0,
    updatedAt: 0,
});

const messages = {
    ...defaultMessages,
    ReviewSpecimens: {
        ...defaultMessages.ReviewSpecimens,
        sexValues: {
            ...defaultMessages.ReviewSpecimens.sexValues,
            Male: 'Translated male',
        },
        abdomenStatusValues: {
            ...defaultMessages.ReviewSpecimens.abdomenStatusValues,
            Unfed: 'Translated unfed',
        },
    },
};

test.each(['', null, undefined, 'populated'] as const)(
    'renders consistent placeholders without hiding populated values: %s',
    value => {
        const populated = value === 'populated';
        const specimen = specimenSchema.parse({
            id: 7,
            specimenId: populated ? 'CMS007' : value === '' ? '   ' : '',
            sessionId: 1401,
            thumbnailUrl: null,
            thumbnailImageId: null,
            morphSpecies: null,
            morphSex: null,
            morphAbdomenStatus: null,
            thumbnailImage:
                value === undefined
                    ? null
                    : {
                          id: 99,
                          url: 'image.jpg',
                          species: populated ? 'Aedes' : value,
                          sex: populated ? 'Male' : value,
                          abdomenStatus: populated ? 'Unfed' : value,
                          appSpecies: null,
                          appSex: null,
                          appAbdomenStatus: null,
                      },
            images: [],
        });
        render(
            <QueryClientProvider client={createTestQueryClient()}>
                <NextIntlClientProvider
                    locale="en"
                    timeZone="UTC"
                    messages={messages}
                >
                    <Table>
                        <TableBody>
                            <SpecimensTableRow
                                specimen={specimen}
                                changelog={buildSpecimenChangelog(
                                    specimen,
                                    90,
                                    'UTC',
                                    [],
                                )}
                                reviewLogsError={false}
                                hasCollectionCycles={false}
                                isLabResultsExpanded={false}
                                onOpen={vi.fn()}
                            />
                        </TableBody>
                    </Table>
                </NextIntlClientProvider>
            </QueryClientProvider>,
        );
        const cells = screen.getAllByRole('cell');
        expect(cells[1]).toHaveTextContent(
            messages.ReviewSessionsTable.unassigned,
        );
        expect(cells[0]).toHaveTextContent(populated ? 'CMS007' : '\u2014');
        expect(cells[3]).toHaveTextContent('—');
        expect(cells[4]).toHaveTextContent(populated ? 'Aedes' : '—');
        expect(cells[5]).toHaveTextContent(populated ? 'Translated male' : '—');
        expect(cells[6]).toHaveTextContent(
            populated ? 'Translated unfed' : '—',
        );
        expect(cells[9]).toHaveTextContent('0');
        expect(cells[8]).toHaveTextContent('—');
        expect(
            screen.queryByRole('link', { name: '1401' }),
        ).not.toBeInTheDocument();
    },
);

test.each(['modern', 'legacy', 'missing', 'unnamed'] as const)(
    'shows the site label and opens history for a %s site',
    async kind => {
        const session = sessionSchema.parse({
            sessionId: 1401,
            frontendId: 'session-1401',
            collectorName: 'Collector',
            collectorTitle: 'Officer',
            collectionDate: 0,
            collectionMethod: 'Trap',
            specimenCondition: '',
            createdAt: 0,
            completedAt: null,
            submittedAt: 0,
            notes: '',
            siteId: 90,
            deviceId: 1,
            type: 'SURVEILLANCE',
            state: 'NEEDS_REVIEW',
            latitude: null,
            longitude: null,
            collectionCycleId: 7,
        });
        const specimen = specimenSchema.parse({
            id: 7,
            specimenId: 'CMS007',
            sessionId: session.sessionId,
            thumbnailUrl: null,
            thumbnailImageId: null,
            morphSpecies: null,
            morphSex: null,
            morphAbdomenStatus: null,
            thumbnailImage: null,
            images: [],
        });
        const site =
            kind === 'missing'
                ? undefined
                : siteSchema.parse({
                      siteId: 90,
                      programId: 1,
                      isActive: true,
                      locationHierarchy:
                          kind === 'modern' ? { District: 'East' } : {},
                      name: 'AD 70',
                      houseNumber: kind === 'unnamed' ? null : 'House 12',
                  });
        const expectedSiteLabel =
            kind === 'modern'
                ? 'AD 70'
                : kind === 'legacy'
                  ? 'House 12'
                  : kind === 'missing'
                    ? '90'
                    : '—';
        const onOpen = vi.fn();
        render(
            <QueryClientProvider client={createTestQueryClient()}>
                <NextIntlClientProvider
                    locale="en"
                    timeZone="UTC"
                    messages={messages}
                >
                    <Table>
                        <TableBody>
                            <SpecimensTableRow
                                specimen={specimen}
                                session={session}
                                site={site}
                                changelog={buildSpecimenChangelog(
                                    specimen,
                                    90,
                                    'UTC',
                                    [
                                        createReviewLog({
                                            specimenId: 7,
                                            siteId: 90,
                                            createdAt: 0,
                                        }),
                                    ],
                                )}
                                reviewLogsError={false}
                                hasCollectionCycles
                                isLabResultsExpanded={false}
                                onOpen={onOpen}
                            />
                        </TableBody>
                    </Table>
                </NextIntlClientProvider>
            </QueryClientProvider>,
        );
        expect(screen.getAllByRole('cell')[3]).toHaveTextContent(
            expectedSiteLabel,
        );
        await userEvent.setup().click(
            screen.getByRole('button', {
                name: /^View .* for specimen CMS007$/,
            }),
        );
        expect(onOpen).toHaveBeenCalledExactlyOnceWith('history');
    },
);

test.each(['assigned', 'month-based', 'unassigned'] as const)(
    'uses Sessions cycle labels and scoped session links for %s review',
    kind => {
        const session = sessionSchema.parse({
            sessionId: 1401,
            frontendId: 'session-1401',
            collectorName: 'Collector',
            collectorTitle: 'Officer',
            collectionDate: Date.parse('2024-02-29T23:30:00Z'),
            collectionMethod: 'Trap',
            specimenCondition: '',
            createdAt: 0,
            completedAt: null,
            submittedAt: 0,
            notes: '',
            siteId: 90,
            deviceId: 1,
            type: 'SURVEILLANCE',
            state: 'NEEDS_REVIEW',
            latitude: null,
            longitude: null,
            collectionCycleId: kind === 'assigned' ? 7 : null,
        });
        const specimen = specimenSchema.parse({
            id: 7,
            specimenId: 'CMS007',
            sessionId: session.sessionId,
            thumbnailUrl: null,
            thumbnailImageId: null,
            morphSpecies: null,
            morphSex: null,
            morphAbdomenStatus: null,
            thumbnailImage: null,
            images: [],
        });
        render(
            <QueryClientProvider client={createTestQueryClient()}>
                <NextIntlClientProvider
                    locale="en"
                    timeZone="UTC"
                    messages={messages}
                >
                    <TooltipProvider>
                        <Table>
                            <TableBody>
                                <SpecimensTableRow
                                    specimen={specimen}
                                    session={session}
                                    changelog={buildSpecimenChangelog(
                                        specimen,
                                        90,
                                        'UTC',
                                        [],
                                    )}
                                    reviewLogsError={false}
                                    hasCollectionCycles={kind !== 'month-based'}
                                    isLabResultsExpanded={false}
                                    onOpen={vi.fn()}
                                    collectionCycle={
                                        kind === 'assigned' ? cycle : undefined
                                    }
                                />
                            </TableBody>
                        </Table>
                    </TooltipProvider>
                </NextIntlClientProvider>
            </QueryClientProvider>,
        );
        expect(screen.getAllByRole('cell')[1]).toHaveTextContent(
            kind === 'assigned' ? /^Cycle 8$/ : /^Unassigned$/,
        );
        if (kind === 'unassigned') {
            expect(screen.getAllByRole('cell')[2]).toHaveTextContent('1401');
            expect(screen.queryByRole('link')).not.toBeInTheDocument();
            return;
        }
        const link = screen.getByRole('link', { name: '1401' });
        const url = new URL(
            link.getAttribute('href') ?? '',
            'https://example.test',
        );
        expect(url.pathname).toBe('/review/90');
        expect(url.searchParams.get('timezone')).toBe(
            kind === 'assigned' ? 'Africa/Kampala' : null,
        );
        expect(url.searchParams.has('step')).toBe(false);
        expect(url.searchParams.has('specimenId')).toBe(false);
        if (kind === 'assigned') {
            expect(url.searchParams.get('collectionCycleId')).toBe('7');
            expect(url.searchParams.has('startDate')).toBe(false);
            expect(url.searchParams.has('endDate')).toBe(false);
        } else {
            expect(url.searchParams.has('collectionCycleId')).toBe(false);
            expect(url.searchParams.get('startDate')).toBe('2024-02-01');
            expect(url.searchParams.get('endDate')).toBe('2024-02-29');
        }
    },
);

test('shows the molecular species read-only', () => {
    const specimen = specimenSchema.parse({
        id: 7,
        specimenId: 'CMS007',
        sessionId: 1401,
        thumbnailUrl: null,
        thumbnailImageId: null,
        thumbnailImage: null,
        molecularSpecies: 'An. arabiensis',
        morphSpecies: 'An. funestus',
        morphSex: null,
        morphAbdomenStatus: null,
        images: [],
    });
    render(
        <QueryClientProvider client={createTestQueryClient()}>
            <NextIntlClientProvider
                locale="en"
                timeZone="UTC"
                messages={messages}
            >
                <Table>
                    <TableBody>
                        <SpecimensTableRow
                            specimen={specimen}
                            changelog={buildSpecimenChangelog(
                                specimen,
                                90,
                                'UTC',
                                [],
                            )}
                            reviewLogsError={false}
                            hasCollectionCycles={false}
                            isLabResultsExpanded={false}
                            onOpen={vi.fn()}
                        />
                    </TableBody>
                </Table>
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    expect(screen.getAllByRole('cell')[7]).toHaveTextContent('An. funestus');
    expect(screen.getAllByRole('cell')[8]).toHaveTextContent('An. arabiensis');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
});

test('opens from the row or the Specimen ID but not from the session link', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const session = sessionSchema.parse({
        sessionId: 1401,
        frontendId: 'session-1401',
        collectorName: 'Collector',
        collectorTitle: 'Officer',
        collectionDate: 0,
        collectionMethod: 'Trap',
        specimenCondition: '',
        createdAt: 0,
        completedAt: null,
        submittedAt: 0,
        notes: '',
        siteId: 90,
        deviceId: 1,
        type: 'SURVEILLANCE',
        state: 'NEEDS_REVIEW',
        latitude: null,
        longitude: null,
        collectionCycleId: 7,
    });
    const specimen = specimenSchema.parse({
        id: 7,
        specimenId: 'CMS007',
        sessionId: session.sessionId,
        thumbnailUrl: null,
        thumbnailImageId: null,
        morphSpecies: null,
        morphSex: null,
        morphAbdomenStatus: null,
        thumbnailImage: null,
        images: [],
    });
    render(
        <QueryClientProvider client={createTestQueryClient()}>
            <NextIntlClientProvider
                locale="en"
                timeZone="UTC"
                messages={messages}
            >
                <TooltipProvider>
                    <Table>
                        <TableBody>
                            <SpecimensTableRow
                                specimen={specimen}
                                session={session}
                                changelog={buildSpecimenChangelog(
                                    specimen,
                                    90,
                                    'UTC',
                                    [],
                                )}
                                reviewLogsError={false}
                                hasCollectionCycles
                                isLabResultsExpanded={false}
                                collectionCycle={cycle}
                                onOpen={onOpen}
                            />
                        </TableBody>
                    </Table>
                </TooltipProvider>
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    await user.click(screen.getByRole('link', { name: '1401' }));
    expect(onOpen).not.toHaveBeenCalled();
    await user.click(screen.getAllByRole('cell')[3]!);
    expect(onOpen).toHaveBeenCalledTimes(1);
    screen.getByRole('button', { name: 'CMS007' }).focus();
    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledTimes(2);
});

test('marks visual verification with the app value in a tooltip', async () => {
    const user = userEvent.setup();
    const specimen = specimenSchema.parse({
        id: 7,
        specimenId: 'CMS007',
        sessionId: 1401,
        thumbnailUrl: null,
        thumbnailImageId: 99,
        morphSpecies: null,
        morphSex: null,
        morphAbdomenStatus: null,
        thumbnailImage: {
            id: 99,
            url: 'image.jpg',
            species: 'Culex',
            sex: 'Female',
            abdomenStatus: 'Unfed',
            appSpecies: 'Anopheles gambiae',
            appSex: 'Female',
            appAbdomenStatus: null,
        },
        images: [],
    });
    render(
        <QueryClientProvider client={createTestQueryClient()}>
            <NextIntlClientProvider
                locale="en"
                timeZone="UTC"
                messages={messages}
            >
                <TooltipProvider>
                    <Table>
                        <TableBody>
                            <SpecimensTableRow
                                specimen={specimen}
                                changelog={buildSpecimenChangelog(
                                    specimen,
                                    90,
                                    'UTC',
                                    [],
                                )}
                                reviewLogsError={false}
                                hasCollectionCycles={false}
                                isLabResultsExpanded={false}
                                onOpen={vi.fn()}
                            />
                        </TableBody>
                    </Table>
                </TooltipProvider>
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    const appPredictionLabel = 'App prediction: Anopheles gambiae';
    await user.hover(screen.getByRole('cell', { name: /^Culex/ }));
    expect(
        await screen.findByRole('tooltip', {
            name: appPredictionLabel,
        }),
    ).toBeInTheDocument();
});
