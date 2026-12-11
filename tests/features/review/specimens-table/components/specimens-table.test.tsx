import { afterEach, expect, test, vi } from 'vitest';
import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
    within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { QueryClientProvider } from '@tanstack/react-query';
import { sessionSchema } from '@/api/session/validation/session-schema';
import { specimenSchema } from '@/api/specimen/validation/specimen-schema';
import { collectionCycleSchema } from '@/api/collection-cycle/validation/collection-cycle-schema';
import { siteSchema } from '@/api/site/validation/site-schema';
import { reviewLogKeys } from '@/api/review-log/review-log-keys';
import type { ReviewLog } from '@/api/review-log/validation/review-log-schema';
import { specimenKeys } from '@/api/specimen/specimen-keys';
import { createReviewLog } from '../../../../helpers/create-review-log';
import { ok, err } from '@/lib/result/result';
import SpecimensTable from '@/features/review/specimens-table/components/specimens-table';
import * as reviewLogGrouping from '@/features/review/specimens-table/utils/group-review-logs-by-specimen-id';
import messages from '../../../../../messages/en.json';
import { createTestQueryClient } from '../../../../helpers/create-query-client';
import { toast } from 'sonner';

vi.mock('sonner', () => ({
    toast: Object.assign(vi.fn(), {
        info: vi.fn(),
        success: vi.fn(),
        error: vi.fn(),
    }),
}));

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
    siteId: 89,
    deviceId: 1,
    type: 'SURVEILLANCE',
    state: 'NEEDS_REVIEW',
    latitude: null,
    longitude: null,
    collectionCycleId: 7,
});
const specimens = [7, 8, 9].map(id =>
    specimenSchema.parse({
        id,
        specimenId: `CMS00${id}`,
        sessionId: session.sessionId,
        thumbnailUrl: null,
        thumbnailImageId: null,
        morphSpecies: null,
        morphSex: null,
        morphAbdomenStatus: null,
        thumbnailImage: null,
        images: [],
    }),
);
const logs = [
    createReviewLog({ id: 1, specimenId: 7, createdAt: 1000 }),
    createReviewLog({ id: 2, fields: { specimenId: 7 }, createdAt: 2000 }),
    createReviewLog({
        id: 3,
        specimenId: 8,
        fields: { specimenId: 7 },
        createdAt: 3000,
    }),
    createReviewLog({ id: 4, specimenId: 100, createdAt: 4000 }),
    createReviewLog({
        id: 5,
        fields: { specimenId: 'CMS007' },
        createdAt: 5000,
    }),
];

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

function renderTable(
    {
        empty = false,
        failed = false,
        pending = false,
        missingSession = false,
        failedIdLogs = false,
        pendingIdLogs = false,
        throwIdLogs = false,
        total = 60,
        selectedCycleIds = [7],
        queryClient = createTestQueryClient(),
    } = {},
    specimenIdLogs: ReviewLog[] = [],
) {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
        const url = new URL(String(input), 'https://example.test');
        if (url.pathname === '/api/specimens') {
            return Response.json(
                ok({
                    specimens: empty
                        ? []
                        : url.searchParams.get('sortOrder') === 'desc'
                          ? [...specimens].reverse()
                          : specimens,
                    total: empty ? 0 : total,
                    limit: 20,
                    offset: Number(url.searchParams.get('offset') ?? 0),
                    hasMore:
                        !empty &&
                        Number(url.searchParams.get('offset') ?? 0) + 20 <
                            total,
                }),
            );
        }
        if (url.pathname === '/api/sessions/all') {
            return Response.json(
                ok({ message: '', sessions: missingSession ? [] : [session] }),
            );
        }
        if (url.pathname === '/api/sessions/review/logs/all') {
            const isIdAction =
                url.searchParams.get('action') ===
                'update_specimen_thumbnail_prediction';
            if (isIdAction && throwIdLogs) throw new Error('Offline');
            if (pending || (isIdAction && pendingIdLogs))
                return new Promise<Response>(() => {});
            return Response.json(
                failed || (isIdAction && failedIdLogs)
                    ? err({ kind: 'server', message: 'Failed' })
                    : ok({
                          message: '',
                          logs: isIdAction ? specimenIdLogs : logs,
                      }),
            );
        }
        throw new Error(`Unexpected request: ${url.pathname}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    render(
        <QueryClientProvider client={queryClient}>
            <NextIntlClientProvider
                locale="en"
                timeZone="UTC"
                messages={messages}
            >
                <SpecimensTable
                    programId={1}
                    sites={[
                        siteSchema.parse({
                            siteId: 90,
                            programId: 1,
                            locationHierarchy: { District: 'East' },
                            name: 'AD 70',
                            isActive: true,
                        }),
                    ]}
                    collectionCycles={[
                        collectionCycleSchema.parse({
                            id: 7,
                            programId: 1,
                            collectionScheduleId: 1,
                            cycleNumber: 8,
                            startDate: Date.parse('2026-10-01T00:00:00Z'),
                            endDate: Date.parse('2026-10-31T00:00:00Z'),
                            timezone: 'UTC',
                            createdAt: 0,
                            updatedAt: 0,
                        }),
                    ]}
                    selectedCycleIds={selectedCycleIds}
                    locationQueryParam={{ siteId: 89 }}
                    startMonth={new Date('2026-10-01T00:00:00Z')}
                    endMonth={new Date('2026-10-01T00:00:00Z')}
                />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    return fetchMock;
}

test.each([
    [0, '0 specimens'],
    [1, '1 specimen'],
    [2, '2 specimens'],
] as const)(
    'pluralizes the footer total for %i specimens',
    async (total, label) => {
        renderTable({ empty: total === 0, total });
        expect(await screen.findByText(label)).toBeInTheDocument();
    },
);

test('debounces typing and clearing while resetting pagination with the search query', async () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryDefaults(specimenKeys.root, { staleTime: 0 });
    const fetchMock = renderTable({ queryClient });
    await screen.findByText('CMS007');
    await userEvent
        .setup()
        .click(screen.getByRole('link', { name: 'Go to page 2' }));
    await screen.findByText('Page 2 of 3');
    vi.useFakeTimers();
    const search = screen.getByRole('textbox', {
        name: messages.ReviewSpecimens.search,
    });
    fetchMock.mockClear();
    fireEvent.change(search, { target: { value: 'CMS' } });
    await act(() => vi.advanceTimersByTimeAsync(200));
    fireEvent.change(search, { target: { value: 'CMS007' } });
    expect(search).toHaveValue('CMS007');
    await act(() => vi.advanceTimersByTimeAsync(299));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1));
    const searchRequests = fetchMock.mock.calls.map(
        ([input]) => new URL(String(input), 'https://example.test'),
    );
    expect(searchRequests).toHaveLength(1);
    expect(searchRequests[0]?.searchParams.get('specimenId')).toBe('CMS007');
    expect(searchRequests[0]?.searchParams.get('offset')).toBe('0');

    fetchMock.mockClear();
    fireEvent.change(
        screen.getByRole('textbox', { name: messages.ReviewSpecimens.search }),
        { target: { value: '' } },
    );
    expect(
        screen.getByRole('textbox', { name: messages.ReviewSpecimens.search }),
    ).toHaveValue('');
    await act(() => vi.advanceTimersByTimeAsync(299));
    expect(fetchMock).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(1));
    const clearedRequests = fetchMock.mock.calls.map(
        ([input]) => new URL(String(input), 'https://example.test'),
    );
    expect(clearedRequests).toHaveLength(1);
    expect(clearedRequests[0]?.searchParams.has('specimenId')).toBe(false);
    expect(clearedRequests[0]?.searchParams.get('offset')).toBe('0');
});

test('reuses grouped logs while typing and regroups when log data changes', async () => {
    const groupLogs = vi.spyOn(
        reviewLogGrouping,
        'groupReviewLogsBySpecimenId',
    );
    const queryClient = createTestQueryClient();
    renderTable({ queryClient });
    await screen.findByRole('button', { name: /CMS007.*2|2.*CMS007/ });
    groupLogs.mockClear();
    fireEvent.change(
        screen.getByRole('textbox', { name: messages.ReviewSpecimens.search }),
        { target: { value: 'CMS' } },
    );
    expect(groupLogs).not.toHaveBeenCalled();

    act(() => {
        queryClient.setQueryData(
            reviewLogKeys.allReviewLogs({
                siteId: 89,
                collectionCycleId: 7,
                action: 'update_specimen_image_prediction',
                hasChanges: 'true',
            }),
            ok({
                message: '',
                logs: [...logs, createReviewLog({ id: 6, specimenId: 7 })],
            }),
        );
    });
    await screen.findByRole('button', { name: /CMS007.*3|3.*CMS007/ });
    expect(groupLogs).toHaveBeenCalledTimes(1);
});

test('cancels a pending search when the table unmounts', async () => {
    const fetchMock = renderTable();
    await screen.findByText('CMS007');
    vi.useFakeTimers();
    fireEvent.change(
        screen.getByRole('textbox', { name: messages.ReviewSpecimens.search }),
        { target: { value: 'CMS007' } },
    );
    cleanup();
    fetchMock.mockClear();
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(fetchMock).not.toHaveBeenCalled();
});

test('refreshes the shared log cache after a prediction edit when returning within its fresh-cache window', async () => {
    const queryClient = createTestQueryClient();
    const logQueryKey = reviewLogKeys.allReviewLogs({
        siteId: 89,
        collectionCycleId: 7,
        action: 'update_specimen_image_prediction',
        hasChanges: 'true',
    });
    const idLogQueryKey = reviewLogKeys.allReviewLogs({
        siteId: 89,
        collectionCycleId: 7,
        action: 'update_specimen_thumbnail_prediction',
        hasChanges: 'true',
    });
    for (const key of [logQueryKey, idLogQueryKey]) {
        queryClient.setQueryDefaults(key, { staleTime: 60_000 });
        queryClient.setQueryData(key, ok({ message: '', logs: [] }));
    }
    const initialFetch = renderTable({ queryClient });
    expect(
        await screen.findAllByText(messages.SpecimenChangelog.noChanges),
    ).toHaveLength(3);
    expect(
        initialFetch.mock.calls.filter(([url]) =>
            String(url).includes('/review/logs/all'),
        ),
    ).toHaveLength(0);

    cleanup();
    await queryClient.invalidateQueries({ queryKey: reviewLogKeys.root });
    expect(queryClient.getQueryState(logQueryKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(idLogQueryKey)?.isInvalidated).toBe(true);
    const returnFetch = renderTable({ queryClient });
    expect(
        await screen.findByRole('button', { name: /CMS007.*2|2.*CMS007/ }),
    ).toBeInTheDocument();
    expect(
        returnFetch.mock.calls.filter(([url]) =>
            String(url).includes('/review/logs/all'),
        ),
    ).toHaveLength(2);
    expect(queryClient.getQueryData(logQueryKey)).toEqual(
        ok({ message: '', logs }),
    );
});

test('keeps rows visible without review links when the session lookup has no match', async () => {
    renderTable({ missingSession: true });
    await screen.findByText('CMS007');
    const rows = screen.getAllByRole('row').slice(2);
    expect(rows).toHaveLength(3);
    for (const row of rows) {
        expect(within(row).getByText('1401')).toBeInTheDocument();
        expect(within(row).queryByRole('link')).not.toBeInTheDocument();
        expect(
            within(row).getByText(messages.ReviewSpecimens.accessError),
        ).toBeInTheDocument();
    }
});

test('opens the review dialog for the clicked row and closes it', async () => {
    const user = userEvent.setup();
    renderTable();
    const rows = (await screen.findAllByRole('row')).slice(2);
    await user.click(within(rows[1]!).getAllByRole('cell')[3]!);
    const dialog = screen.getByRole('dialog', { name: 'Specimen CMS008' });
    expect(dialog).toHaveAccessibleDescription('Session 1401 · 89 · Cycle 8');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('expands and collapses the lab results columns', async () => {
    const user = userEvent.setup();
    renderTable();
    await screen.findByText('CMS007');
    const toggle = screen.getByRole('button', { name: 'Lab results' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(
        screen.getByRole('columnheader', { name: 'Morph species' }),
    ).toBeInTheDocument();
    expect(
        screen.queryByRole('columnheader', { name: 'Morph sex' }),
    ).not.toBeInTheDocument();
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(
        screen.getByRole('columnheader', { name: 'Morph sex' }),
    ).toBeInTheDocument();
    expect(
        screen.getByRole('columnheader', { name: 'Morph abdomen' }),
    ).toBeInTheDocument();
    for (const row of screen.getAllByRole('row').slice(2)) {
        expect(within(row).getAllByRole('cell')).toHaveLength(13);
    }
    await user.click(toggle);
    expect(
        screen.queryByRole('columnheader', { name: 'Morph sex' }),
    ).not.toBeInTheDocument();
});

test('steps across a page edge through the table pagination', async () => {
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();
    const fetchMock = renderTable({ queryClient });
    await screen.findByText('CMS007');
    const defaultFetch = fetchMock.getMockImplementation();
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
        const url = new URL(String(input), 'https://example.test');
        if (url.pathname !== '/api/specimens') return defaultFetch!(input);
        const offset = Number(url.searchParams.get('offset'));
        return Response.json(
            ok({
                specimens: Array.from({ length: 20 }, (_, index) =>
                    specimenSchema.parse({
                        ...specimens[0],
                        id: offset + index + 1,
                        specimenId: `CMS${offset + index + 1}`,
                    }),
                ),
                total: 60,
                limit: 20,
                offset,
                hasMore: offset + 20 < 60,
            }),
        );
    });
    await act(() =>
        queryClient.invalidateQueries({ queryKey: specimenKeys.root }),
    );
    await screen.findByText('CMS20');
    const rows = screen.getAllByRole('row').slice(2);
    await user.click(within(rows[19]!).getAllByRole('cell')[3]!);
    expect(screen.getByText('20 of 60')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next specimen' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(await screen.findByText('21 of 60')).toBeInTheDocument();
    expect(
        screen.getByRole('dialog', { name: 'Specimen CMS21' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous specimen' }));
    expect(await screen.findByText('20 of 60')).toBeInTheDocument();
    expect(
        screen.getByRole('dialog', { name: 'Specimen CMS20' }),
    ).toBeInTheDocument();
});

async function openFirstSpecimenThenDropItFromFilters({
    specimenByIdFailed = false,
} = {}) {
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();
    const fetchMock = renderTable({ queryClient, total: 3 });
    const rows = (await screen.findAllByRole('row')).slice(2);
    await user.click(within(rows[0]!).getAllByRole('cell')[3]!);
    expect(
        screen.getByRole('dialog', { name: 'Specimen CMS007' }),
    ).toBeInTheDocument();
    const defaultFetch = fetchMock.getMockImplementation();
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
        const url = new URL(String(input), 'https://example.test');
        if (url.pathname === '/api/specimens/7') {
            return Response.json(
                specimenByIdFailed
                    ? err({ kind: 'server', message: 'Failed' })
                    : ok(specimens[0]),
            );
        }
        if (url.pathname !== '/api/specimens') return defaultFetch!(input);
        return Response.json(
            ok({
                specimens: specimens.slice(1),
                total: 2,
                limit: 20,
                offset: 0,
                hasMore: false,
            }),
        );
    });
    await act(() =>
        queryClient.invalidateQueries({ queryKey: specimenKeys.root }),
    );
    await screen.findByText('2 specimens');
    return { user, fetchMock };
}

test('keeps the edited specimen open after a refetch drops it from the filters', async () => {
    const { fetchMock } = await openFirstSpecimenThenDropItFromFilters();
    expect(
        await screen.findByRole('dialog', { name: 'Specimen CMS007' }),
    ).toBeInTheDocument();
    expect(
        fetchMock.mock.calls.some(([input]) =>
            String(input).endsWith('/api/specimens/7'),
        ),
    ).toBe(true);
});

test('moving on from a dropped specimen toasts a link back to it', async () => {
    const { user } = await openFirstSpecimenThenDropItFromFilters();
    await screen.findByRole('dialog', { name: 'Specimen CMS007' });
    await user.click(screen.getByRole('button', { name: 'Next specimen' }));
    expect(
        await screen.findByRole('dialog', { name: 'Specimen CMS008' }),
    ).toBeInTheDocument();
    expect(toast).toHaveBeenCalledWith(
        messages.ReviewSpecimens.specimenOutsideFilters,
        expect.objectContaining({
            action: expect.objectContaining({
                label: messages.ReviewSpecimens.viewSpecimen,
            }),
        }),
    );
    const viewSpecimenAction = vi.mocked(toast).mock.lastCall?.[1]?.action;
    if (
        typeof viewSpecimenAction !== 'object' ||
        viewSpecimenAction === null ||
        !('onClick' in viewSpecimenAction)
    )
        throw new Error('Expected a View specimen toast action');
    act(() =>
        viewSpecimenAction.onClick(
            new MouseEvent('click') as unknown as React.MouseEvent<
                HTMLButtonElement,
                MouseEvent
            >,
        ),
    );
    expect(
        await screen.findByRole('dialog', { name: 'Specimen CMS007' }),
    ).toBeInTheDocument();
});

test('shows an error in the dialog when the dropped specimen fails to load', async () => {
    await openFirstSpecimenThenDropItFromFilters({ specimenByIdFailed: true });
    expect(
        await screen.findByRole('dialog', {
            name: messages.ReviewSpecimens.error,
        }),
    ).toBeInTheDocument();
});

test.each([true, false])(
    'keeps the specimen page and session lookup in the same scope (cycle selected: %s)',
    async hasSelectedCycle => {
        const fetchMock = renderTable({
            selectedCycleIds: hasSelectedCycle ? [7] : [],
        });
        expect(
            await screen.findAllByRole('link', { name: '1401' }),
        ).toHaveLength(3);
        const urls = fetchMock.mock.calls.map(
            ([input]) => new URL(String(input), 'https://example.test'),
        );
        const specimenQuery = urls.find(
            url => url.pathname === '/api/specimens',
        )?.searchParams;
        const sessionQuery = urls.find(
            url => url.pathname === '/api/sessions/all',
        )?.searchParams;
        expect(specimenQuery?.get('collectionCycleId')).toBe(
            hasSelectedCycle ? '7' : null,
        );
        expect(sessionQuery?.get('collectionCycleIds')).toBe(
            hasSelectedCycle ? '7' : null,
        );
        for (const query of [specimenQuery, sessionQuery]) {
            expect(query?.get('startDate')).toBe(
                hasSelectedCycle ? null : '2026-10-01',
            );
            expect(query?.get('endDate')).toBe(
                hasSelectedCycle ? null : '2026-10-31',
            );
        }
    },
);

test('shows cycle numbers and default filter labels', async () => {
    renderTable();
    expect(await screen.findAllByText('Cycle 8')).toHaveLength(3);
    expect(screen.getAllByRole('link', { name: '1401' })).toHaveLength(3);
    for (const field of ['species', 'sex', 'abdomenStatus'] as const) {
        expect(
            screen.getByRole('combobox', {
                name: messages.ReviewSpecimens[field],
            }),
        ).toHaveTextContent(messages.ReviewSpecimens.allFilters[field]);
    }
});

test('fetches each action once for the table scope and groups numeric specimen IDs including legacy fields', async () => {
    const fetchMock = renderTable();
    expect(
        await screen.findByRole('button', { name: /CMS007.*2|2.*CMS007/ }),
    ).toBeInTheDocument();
    expect(
        screen.getByRole('button', { name: /CMS008.*1|1.*CMS008/ }),
    ).toBeInTheDocument();
    expect(
        screen.getByText(messages.SpecimenChangelog.noChanges),
    ).toBeInTheDocument();
    const logCalls = fetchMock.mock.calls.filter(([url]) =>
        String(url).includes('/review/logs/all'),
    );
    expect(logCalls).toHaveLength(2);
    const urls = logCalls.map(
        ([input]) => new URL(String(input), 'https://example.test'),
    );
    expect(urls.map(url => url.searchParams.get('action')).sort()).toEqual([
        'update_specimen_image_prediction',
        'update_specimen_thumbnail_prediction',
    ]);
    for (const url of urls) {
        expect(url.searchParams.get('siteId')).toBe('89');
        expect(url.searchParams.get('collectionCycleId')).toBe('7');
        expect(url.searchParams.get('hasChanges')).toBe('true');
        expect(url.searchParams.has('specimenId')).toBe(false);
    }

    await userEvent
        .setup()
        .click(
            screen.getByRole('button', { name: messages.ReviewSpecimens.next }),
        );
    await waitFor(() =>
        expect(
            fetchMock.mock.calls.some(([url]) =>
                String(url).includes('offset=20'),
            ),
        ).toBe(true),
    );
    expect(
        fetchMock.mock.calls.filter(([url]) =>
            String(url).includes('/review/logs/all'),
        ),
    ).toHaveLength(2);
});

test.each([
    {
        field: 'site',
        term: 'AD 70',
        label: 'AD 70',
        queryParam: 'siteId',
        value: '90',
    },
    {
        field: 'species',
        term: 'gambiae',
        label: 'Anopheles gambiae',
        queryParam: 'species',
        value: 'Anopheles gambiae',
    },
    {
        field: 'sex',
        term: 'Female',
        label: 'Female',
        queryParam: 'sex',
        value: 'Female',
    },
    {
        field: 'abdomenStatus',
        term: 'Gravid',
        label: 'Gravid',
        queryParam: 'abdomenStatus',
        value: 'Gravid',
    },
] as const)(
    'searching and selecting $field sends its backend value and resets pagination',
    async ({ field, term, label, queryParam, value }) => {
        const fetchMock = renderTable();
        const user = userEvent.setup();
        await screen.findByText('CMS007');
        await user.click(
            screen.getByRole('button', { name: messages.ReviewSpecimens.next }),
        );
        await waitFor(() =>
            expect(
                fetchMock.mock.calls.some(([url]) =>
                    String(url).includes('offset=20'),
                ),
            ).toBe(true),
        );
        await user.click(
            screen.getByRole('combobox', {
                name: messages.ReviewSpecimens[field],
            }),
        );
        await user.type(
            screen.getByPlaceholderText(
                messages.ReviewSpecimens.filterSearch[field],
            ),
            term,
        );
        await user.click(screen.getByRole('option', { name: label }));
        await waitFor(() =>
            expect(
                fetchMock.mock.calls.some(([input]) => {
                    const url = new URL(String(input), 'https://example.test');
                    return (
                        url.pathname === '/api/specimens' &&
                        url.searchParams.get(queryParam) === value &&
                        url.searchParams.get('offset') === '0'
                    );
                }),
            ).toBe(true),
        );
        expect(
            screen.getByRole('button', {
                name: messages.ReviewSpecimens.previous,
            }),
        ).toBeDisabled();
    },
);

test('sorts the specimen column through the backend and supports ascending, descending, and off', async () => {
    const fetchMock = renderTable();
    const user = userEvent.setup();
    await screen.findByText('CMS007');
    expect(
        screen.getByRole('columnheader', { name: 'Specimen' }),
    ).toHaveAttribute('aria-sort', 'none');
    for (const header of screen.getAllByRole('columnheader')) {
        if (!['Specimen', 'Lab results'].includes(header.textContent ?? ''))
            expect(
                within(header).queryByRole('button'),
            ).not.toBeInTheDocument();
    }
    const initialRequest = fetchMock.mock.calls.find(
        ([input]) =>
            new URL(String(input), 'https://example.test').pathname ===
            '/api/specimens',
    );
    const initialUrl = new URL(
        String(initialRequest?.[0]),
        'https://example.test',
    );
    expect(initialUrl.searchParams.has('sortBy')).toBe(false);
    expect(initialUrl.searchParams.has('sortOrder')).toBe(false);

    screen.getByRole('button', { name: 'Specimen' }).focus();
    await user.keyboard('{Enter}');
    await waitFor(() =>
        expect(
            fetchMock.mock.calls.some(([input]) => {
                const url = new URL(String(input), 'https://example.test');
                return (
                    url.searchParams.get('sortBy') === 'specimenId' &&
                    url.searchParams.get('sortOrder') === 'asc'
                );
            }),
        ).toBe(true),
    );
    expect(
        await screen.findByRole('columnheader', { name: 'Specimen' }),
    ).toHaveAttribute('aria-sort', 'ascending');

    await user.click(screen.getByRole('button', { name: 'Specimen' }));
    await waitFor(() =>
        expect(
            screen.getByRole('columnheader', { name: 'Specimen' }),
        ).toHaveAttribute('aria-sort', 'descending'),
    );
    expect(
        screen
            .getAllByRole('row')
            .slice(2)
            .map(row => within(row).getAllByRole('cell')[0]?.textContent),
    ).toEqual(['CMS009', 'CMS008', 'CMS007']);
    expect(
        fetchMock.mock.calls.some(([input]) => {
            const url = new URL(String(input), 'https://example.test');
            return (
                url.searchParams.get('sortBy') === 'specimenId' &&
                url.searchParams.get('sortOrder') === 'desc'
            );
        }),
    ).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Specimen' }));
    expect(
        await screen.findByRole('columnheader', { name: 'Specimen' }),
    ).toHaveAttribute('aria-sort', 'none');
    expect(
        screen
            .getAllByRole('row')
            .slice(2)
            .map(row => within(row).getAllByRole('cell')[0]?.textContent),
    ).toEqual(['CMS007', 'CMS008', 'CMS009']);
});

test('resets pagination on sorting and preserves the server sort across pages and filters', async () => {
    const fetchMock = renderTable();
    const user = userEvent.setup();
    await screen.findByText('CMS007');
    await user.click(
        screen.getByRole('button', { name: messages.ReviewSpecimens.next }),
    );
    await waitFor(() =>
        expect(
            screen.getByRole('button', {
                name: messages.ReviewSpecimens.previous,
            }),
        ).toBeEnabled(),
    );
    await user.click(screen.getByRole('button', { name: 'Specimen' }));
    await waitFor(() =>
        expect(
            fetchMock.mock.calls.some(([input]) => {
                const url = new URL(String(input), 'https://example.test');
                return (
                    url.searchParams.get('sortBy') === 'specimenId' &&
                    url.searchParams.get('sortOrder') === 'asc' &&
                    url.searchParams.get('offset') === '0'
                );
            }),
        ).toBe(true),
    );
    expect(
        await screen.findByRole('button', {
            name: messages.ReviewSpecimens.previous,
        }),
    ).toBeDisabled();
    await user.click(
        screen.getByRole('button', { name: messages.ReviewSpecimens.next }),
    );
    await waitFor(() =>
        expect(
            fetchMock.mock.calls.some(([input]) => {
                const url = new URL(String(input), 'https://example.test');
                return (
                    url.searchParams.get('sortBy') === 'specimenId' &&
                    url.searchParams.get('sortOrder') === 'asc' &&
                    url.searchParams.get('offset') === '20'
                );
            }),
        ).toBe(true),
    );
    await user.click(
        screen.getByRole('combobox', { name: messages.ReviewSpecimens.sex }),
    );
    await user.type(
        screen.getByPlaceholderText(messages.ReviewSpecimens.filterSearch.sex),
        'Female',
    );
    await user.click(screen.getByRole('option', { name: 'Female' }));
    await waitFor(() =>
        expect(
            fetchMock.mock.calls.some(([input]) => {
                const url = new URL(String(input), 'https://example.test');
                return (
                    url.pathname === '/api/specimens' &&
                    url.searchParams.get('sex') === 'Female' &&
                    url.searchParams.get('sortBy') === 'specimenId' &&
                    url.searchParams.get('sortOrder') === 'asc' &&
                    url.searchParams.get('offset') === '0'
                );
            }),
        ).toBe(true),
    );
    expect(
        await screen.findByRole('columnheader', { name: 'Specimen' }),
    ).toHaveAttribute('aria-sort', 'ascending');
    expect(
        fetchMock.mock.calls.filter(([url]) =>
            String(url).includes('/review/logs/all'),
        ),
    ).toHaveLength(2);
});

test('supports direct page links, keyboard navigation, and disabled first/last controls', async () => {
    const fetchMock = renderTable();
    const user = userEvent.setup();
    expect(await screen.findByText('Page 1 of 3')).toBeInTheDocument();
    expect(
        screen.getByRole('button', { name: messages.ReviewSpecimens.previous }),
    ).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Go to page 1' })).toHaveAttribute(
        'aria-current',
        'page',
    );
    await user.click(screen.getByRole('link', { name: 'Go to page 3' }));
    expect(await screen.findByText('Page 3 of 3')).toBeInTheDocument();
    expect(
        fetchMock.mock.calls.some(
            ([input]) =>
                new URL(String(input), 'https://example.test').searchParams.get(
                    'offset',
                ) === '40',
        ),
    ).toBe(true);
    const next = screen.getByRole('button', {
        name: messages.ReviewSpecimens.next,
    });
    expect(next).toBeDisabled();
    const requestCount = fetchMock.mock.calls.length;
    await user.click(next);
    expect(fetchMock).toHaveBeenCalledTimes(requestCount);
    screen.getByRole('link', { name: 'Go to page 2' }).focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByText('Page 2 of 3')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to page 2' })).toHaveAttribute(
        'aria-current',
        'page',
    );
    expect(
        fetchMock.mock.calls.some(
            ([input]) =>
                new URL(String(input), 'https://example.test').searchParams.get(
                    'offset',
                ) === '20',
        ),
    ).toBe(true);
    await user.click(
        screen.getByRole('button', { name: messages.ReviewSpecimens.previous }),
    );
    expect(await screen.findByText('Page 1 of 3')).toBeInTheDocument();
    expect(
        fetchMock.mock.calls.filter(([url]) =>
            String(url).includes('/review/logs/all'),
        ),
    ).toHaveLength(2);
});

test('uses ellipses for large page counts and updates neighboring page links', async () => {
    const fetchMock = renderTable({ total: 400 });
    const user = userEvent.setup();
    expect(await screen.findByText('Page 1 of 20')).toBeInTheDocument();
    const pagination = screen.getByRole('navigation', {
        name: messages.ReviewSpecimens.paginationLabel,
    });
    expect(
        pagination.querySelector('[data-slot="pagination-ellipsis"]'),
    ).toBeInTheDocument();
    expect(within(pagination).getAllByRole('link').length).toBeLessThanOrEqual(
        7,
    );
    await user.click(screen.getByRole('link', { name: 'Go to page 20' }));
    expect(await screen.findByText('Page 20 of 20')).toBeInTheDocument();
    expect(
        screen.getByRole('link', { name: 'Go to page 19' }),
    ).toBeInTheDocument();
    expect(
        fetchMock.mock.calls.some(
            ([input]) =>
                new URL(String(input), 'https://example.test').searchParams.get(
                    'offset',
                ) === '380',
        ),
    ).toBe(true);
});

test.each([false, true])(
    'handles single-page and empty results without invalid page navigation: empty=%s',
    async empty => {
        renderTable({ empty, total: 3 });
        expect(await screen.findByText('Page 1 of 1')).toBeInTheDocument();
        expect(
            screen.getByRole('button', {
                name: messages.ReviewSpecimens.previous,
            }),
        ).toBeDisabled();
        expect(
            screen.getByRole('button', { name: messages.ReviewSpecimens.next }),
        ).toBeDisabled();
        expect(
            screen.getByRole('link', { name: 'Go to page 1' }),
        ).toHaveAttribute('aria-current', 'page');
        expect(
            screen.queryByRole('link', { name: 'Go to page 2' }),
        ).not.toBeInTheDocument();
    },
);

test('does not fetch logs for an empty specimen list', async () => {
    const fetchMock = renderTable({ empty: true });
    expect(
        await screen.findByText(messages.ReviewSpecimens.empty),
    ).toBeInTheDocument();
    expect(
        fetchMock.mock.calls.filter(([url]) =>
            String(url).includes('/review/logs/all'),
        ),
    ).toHaveLength(0);
});

test('combines ID and prediction edits, ignores unrelated changes, and follows numeric identity after a rename', async () => {
    const queryClient = createTestQueryClient();
    const idLog = createReviewLog({
        id: 10,
        action: 'update_specimen_thumbnail_prediction',
        fields: { specimenId: 7 },
        changes: { specimenId: { before: 'OLD-ID', after: 'CMS007' } },
    });
    renderTable({ queryClient }, [
        idLog,
        createReviewLog({
            id: 11,
            action: 'update_specimen_thumbnail_prediction',
            fields: { specimenId: 7 },
            changes: { expectedImages: { before: 1, after: 2 } },
        }),
    ]);
    await screen.findByRole('button', {
        name: 'View 3 review changes for specimen CMS007',
    });
    act(() => {
        queryClient.setQueriesData(
            { queryKey: specimenKeys.root },
            ok({
                specimens: specimens.map(specimen =>
                    specimen.id === 7
                        ? { ...specimen, specimenId: 'RENAMED' }
                        : specimen,
                ),
                total: 60,
                limit: 20,
                offset: 0,
                hasMore: true,
            }),
        );
    });
    await userEvent.setup().click(
        await screen.findByRole('button', {
            name: 'View 3 review changes for specimen RENAMED',
        }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByRole('tab', { name: 'History (3)' })).toHaveAttribute(
        'aria-selected',
        'true',
    );
    expect(
        dialog.getByRole('heading', { name: 'Specimen ID' }),
    ).toBeInTheDocument();
    expect(dialog.getByText('OLD-ID')).toBeInTheDocument();
    expect(dialog.getByText('CMS007')).toBeInTheDocument();
});

test('shows ID-only history and refreshes when the ID log cache changes', async () => {
    const queryClient = createTestQueryClient();
    const idLog = createReviewLog({
        id: 10,
        action: 'update_specimen_thumbnail_prediction',
        fields: { specimenId: 9 },
        changes: { specimenId: { before: 'OLD-ID', after: 'CMS009' } },
    });
    renderTable({ queryClient }, [idLog]);
    await screen.findByRole('button', {
        name: 'View 1 review change for specimen CMS009',
    });
    act(() => {
        queryClient.setQueryData(
            reviewLogKeys.allReviewLogs({
                siteId: 89,
                collectionCycleId: 7,
                action: 'update_specimen_thumbnail_prediction',
                hasChanges: 'true',
            }),
            ok({
                message: '',
                logs: [
                    idLog,
                    {
                        ...idLog,
                        id: 11,
                        changes: {
                            specimenId: { before: 'CMS009', after: 'OLD-ID' },
                        },
                    },
                ],
            }),
        );
    });
    expect(
        await screen.findByRole('button', {
            name: 'View 2 review changes for specimen CMS009',
        }),
    ).toBeInTheDocument();
});

test('does not show partial change counts while only ID logs are pending', async () => {
    renderTable({ pendingIdLogs: true });
    await screen.findByText('CMS007');
    await waitFor(() =>
        expect(
            document.querySelectorAll('tbody [data-slot="skeleton"]'),
        ).toHaveLength(3),
    );
    expect(
        screen.queryByRole('button', {
            name: /View .*review changes? for specimen/,
        }),
    ).not.toBeInTheDocument();
});

test.each([false, true])(
    'shows a translated row error when only ID logs fail (network: %s)',
    async useNetworkError => {
        renderTable({
            failedIdLogs: !useNetworkError,
            throwIdLogs: useNetworkError,
        });
        expect(await screen.findAllByRole('alert')).toHaveLength(3);
        expect(screen.getByText('CMS007')).toBeInTheDocument();
        for (const alert of screen.getAllByRole('alert'))
            expect(alert).toHaveTextContent(messages.ReviewSpecimens.logsError);
        expect(
            screen.queryByRole('button', {
                name: /View .*review changes? for specimen/,
            }),
        ).not.toBeInTheDocument();
    },
);

test('keeps specimen rows visible while shared logs are loading', async () => {
    renderTable({ pending: true });
    expect(await screen.findByText('CMS007')).toBeInTheDocument();
    expect(
        document.querySelectorAll('tbody [data-slot="skeleton"]'),
    ).toHaveLength(3);
    expect(
        screen.queryByText(messages.SpecimenChangelog.noChanges),
    ).not.toBeInTheDocument();
});

test('shows the shared log failure in each row without hiding specimens', async () => {
    renderTable({ failed: true });
    expect(await screen.findAllByRole('alert')).toHaveLength(3);
    expect(screen.getByText('CMS007')).toBeInTheDocument();
    for (const alert of screen.getAllByRole('alert')) {
        expect(alert).toHaveTextContent(messages.ReviewSpecimens.logsError);
    }
});
