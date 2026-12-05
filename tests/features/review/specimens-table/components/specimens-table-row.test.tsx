import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { siteSchema } from '@/api/site/validation/site-schema';
import { sessionSchema } from '@/api/session/validation/session-schema';
import { NextIntlClientProvider } from 'next-intl';
import { specimenSchema } from '@/api/specimen/validation/specimen-schema';
import { Table, TableBody } from '@/components/ui/table';
import { TooltipProvider } from '@/components/ui/tooltip';
import SpecimensTableRow from '@/features/review/specimens-table/components/specimens-table-row';
import defaultMessages from '../../../../../messages/en.json';
import { createReviewLog } from '../../../../helpers/create-review-log';
import { createTestQueryClient } from '../../../../helpers/create-query-client';
import { QueryClientProvider } from '@tanstack/react-query';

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
                                reviewLogs={[]}
                                reviewLogsError={false}
                                hasCollectionCycles={false}
                            />
                        </TableBody>
                    </Table>
                </NextIntlClientProvider>
            </QueryClientProvider>,
        );
        const cells = screen.getAllByRole('cell');
        expect(cells[0]).toHaveTextContent(
            messages.ReviewSessionsTable.unassigned,
        );
        expect(cells[1]).toHaveTextContent(populated ? 'CMS007' : '\u2014');
        expect(cells[3]).toHaveTextContent('—');
        expect(cells[4]).toHaveTextContent(populated ? 'Aedes' : '—');
        expect(cells[5]).toHaveTextContent(populated ? 'Translated male' : '—');
        expect(cells[6]).toHaveTextContent(
            populated ? 'Translated unfed' : '—',
        );
        expect(cells[7]).toHaveTextContent('0');
        expect(cells[9]).toHaveTextContent('—');
        expect(
            screen.queryByRole('link', { name: '1401' }),
        ).not.toBeInTheDocument();
    },
);

test.each(['modern', 'legacy', 'missing', 'unnamed'] as const)(
    'uses the same site label in the table and drawer for a %s site',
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
                                reviewLogs={[
                                    createReviewLog({
                                        specimenId: 7,
                                        siteId: 90,
                                        createdAt: 0,
                                    }),
                                ]}
                                reviewLogsError={false}
                                hasCollectionCycles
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
        expect(screen.getByRole('dialog')).toHaveAccessibleDescription(
            `Session 1401 · ${expectedSiteLabel}`,
        );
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
                                    reviewLogs={[]}
                                    reviewLogsError={false}
                                    hasCollectionCycles={kind !== 'month-based'}
                                    cycleNumber={
                                        kind === 'assigned' ? 8 : undefined
                                    }
                                    timezone="Africa/Kampala"
                                />
                            </TableBody>
                        </Table>
                    </TooltipProvider>
                </NextIntlClientProvider>
            </QueryClientProvider>,
        );
        expect(screen.getAllByRole('cell')[0]).toHaveTextContent(
            kind === 'assigned' ? /^Cycle 8$/ : /^Unassigned$/,
        );
        if (kind === 'unassigned') {
            expect(screen.getAllByRole('cell')[2]).toHaveTextContent('1401');
            expect(screen.queryByRole('link')).not.toBeInTheDocument();
            expect(
                screen.getByRole('button', {
                    name: messages.ReviewSpecimens.review,
                }),
            ).toBeDisabled();
            return;
        }
        const link = screen.getByRole('link', { name: '1401' });
        const url = new URL(
            link.getAttribute('href') ?? '',
            'https://example.test',
        );
        expect(url.pathname).toBe('/review/90');
        expect(url.searchParams.get('timezone')).toBe('Africa/Kampala');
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

test('shows the lab results with edit buttons', () => {
    const specimen = specimenSchema.parse({
        id: 7,
        specimenId: 'CMS007',
        sessionId: 1401,
        thumbnailUrl: null,
        thumbnailImageId: null,
        morphSpecies: 'Anopheles funestus',
        morphSex: 'Female',
        morphAbdomenStatus: 'Gravid',
        thumbnailImage: null,
        molecularSpecies: 'An. arabiensis',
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
                            reviewLogs={[]}
                            reviewLogsError={false}
                            hasCollectionCycles={false}
                        />
                    </TableBody>
                </Table>
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    const cells = screen.getAllByRole('cell');
    expect(cells[9]).toHaveTextContent('Anopheles funestus');
    expect(cells[10]).toHaveTextContent('Female');
    expect(cells[11]).toHaveTextContent('Gravid');
    expect(
        screen.getByRole('button', { name: 'Edit morph for specimen CMS007' }),
    ).toBeInTheDocument();
    expect(cells[13]).toHaveTextContent('An. arabiensis');
    expect(
        screen.getByRole('button', {
            name: 'Edit molecular species for specimen CMS007',
        }),
    ).toBeInTheDocument();
});
