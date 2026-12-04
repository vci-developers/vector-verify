import { afterEach, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import ReviewSitesListPageClient from '@/features/review/sites-list/components/review-sites-list-page-client';
import { err, ok } from '@/lib/result/result';
import messages from '../../../../../messages/en.json';
import { createTestQueryClient } from '../../../../helpers/create-query-client';

afterEach(() => vi.unstubAllGlobals());

function renderSpecimens(
    cycleFilter: string,
    { cyclesUnavailable = false } = {},
) {
    const specimenRequests: URLSearchParams[] = [];
    vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL) => {
            const url = new URL(String(input), 'https://example.test');
            switch (url.pathname) {
                case '/api/users/permissions':
                    return Response.json(
                        ok({
                            programId: 1,
                            permissions: { sites: { canAccessSites: [] } },
                        }),
                    );
                case '/api/programs':
                    return Response.json(ok({ programs: [] }));
                case '/api/programs/1/collection-cycles':
                    return cyclesUnavailable
                        ? Response.json(
                              err({
                                  kind: 'server',
                                  message: 'Cycles unavailable',
                              }),
                              { status: 503 },
                          )
                        : Response.json(ok({ collectionCycles: [] }));
                case '/api/sessions/all':
                    return Response.json(ok({ message: '', sessions: [] }));
                case '/api/specimens':
                    specimenRequests.push(url.searchParams);
                    return Response.json(
                        ok({
                            specimens: [],
                            total: 0,
                            limit: 20,
                            offset: 0,
                            hasMore: false,
                        }),
                    );
                default:
                    throw new Error(`Unexpected request: ${url.pathname}`);
            }
        }),
    );
    render(
        <NuqsTestingAdapter
            searchParams={`?tab=specimens&startMonth=2026-10&endMonth=2026-10${cycleFilter}`}
        >
            <QueryClientProvider client={createTestQueryClient()}>
                <NextIntlClientProvider
                    locale="en"
                    timeZone="UTC"
                    messages={messages}
                >
                    <ReviewSitesListPageClient />
                </NextIntlClientProvider>
            </QueryClientProvider>
        </NuqsTestingAdapter>,
    );
    return specimenRequests;
}

test('rejects a stale specimen cycle from the URL and lets the user clear it', async () => {
    const specimenRequests = renderSpecimens('&cycles=7');
    expect(await screen.findByRole('alert')).toHaveTextContent(
        messages.Review.specimenCycleOutsideRange,
    );
    expect(specimenRequests).toHaveLength(0);

    await userEvent
        .setup()
        .click(
            screen.getByRole('button', {
                name: messages.Review.clearCycleFilter,
            }),
        );
    expect(await screen.findByText('0 specimens')).toBeInTheDocument();
    expect(specimenRequests[0]?.get('collectionCycleId')).toBeNull();
    expect(specimenRequests[0]?.get('startDate')).toBe('2026-10-01');
    expect(specimenRequests[0]?.get('endDate')).toBe('2026-10-31');
});

test('loads calendar-month specimens when the cycle lookup is unavailable', async () => {
    const specimenRequests = renderSpecimens('', { cyclesUnavailable: true });
    expect(await screen.findByText('0 specimens')).toBeInTheDocument();
    expect(
        screen.getByRole('combobox', {
            name: messages.CollectionCycle.filterByCycle,
        }),
    ).toBeDisabled();
    expect(specimenRequests[0]?.get('collectionCycleId')).toBeNull();
    expect(specimenRequests[0]?.get('startDate')).toBe('2026-10-01');
    expect(specimenRequests[0]?.get('endDate')).toBe('2026-10-31');
});
