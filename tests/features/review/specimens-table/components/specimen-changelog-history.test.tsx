import { expect, test } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { SpecimenChangelog } from '@/features/review/specimens-table/types/specimen-changelog';
import SpecimenChangelogHistory from '@/features/review/specimens-table/components/specimen-changelog-history';
import defaultMessages from '../../../../../messages/en.json';

const messages = {
    ...defaultMessages,
    ReviewSpecimens: {
        ...defaultMessages.ReviewSpecimens,
        abdomenStatusValues: {
            ...defaultMessages.ReviewSpecimens.abdomenStatusValues,
            Gravid: 'Translated gravid',
            Unfed: 'Translated unfed',
        },
    },
};

function renderChangelog(changelog?: SpecimenChangelog) {
    return render(
        <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
            <SpecimenChangelogHistory changelog={changelog} />
        </NextIntlClientProvider>,
    );
}

test('renders mixed history newest-first with specimen labels and raw ID values', () => {
    renderChangelog({
        specimenId: 'Gravid',
        sessionId: 1401,
        siteId: 89,
        timezone: 'UTC',
        edits: [
            {
                id: 1,
                scope: 'image',
                reviewerName: 'Image reviewer',
                createdAt: 1000,
                imageNumber: 1,
                changes: [
                    {
                        field: 'abdomenStatus',
                        previousValue: 'Gravid',
                        value: 'Unfed',
                    },
                    {
                        field: 'sex',
                        previousValue: 'Male',
                        value: 'Female',
                    },
                ],
            },
            {
                id: 2,
                scope: 'specimen',
                reviewerName: null,
                createdAt: 1000,
                changes: [
                    {
                        field: 'specimenId',
                        previousValue: 'Gravid',
                        value: 'Unfed',
                    },
                ],
            },
            {
                id: 3,
                scope: 'specimen',
                reviewerName: 'Latest reviewer',
                createdAt: 1000,
                changes: [
                    {
                        field: 'specimenId',
                        previousValue: 'Unfed',
                        value: 'Gravid',
                    },
                ],
            },
        ],
    });
    expect(
        screen
            .getAllByRole('heading', { level: 3 })
            .map(heading => heading.textContent),
    ).toEqual(['Specimen ID', 'Visual verification']);
    const entries = screen.getAllByRole('listitem');
    expect(
        entries.map(entry => entry.querySelector('p > span')?.textContent),
    ).toEqual(['Latest reviewer', 'Unknown reviewer', 'Image reviewer']);
    expect(screen.queryByText('Image unavailable')).not.toBeInTheDocument();
    expect(screen.getByText('Image 1')).toBeInTheDocument();
    const newest = within(entries[0]!).getByRole('definition');
    expect(newest.firstElementChild).toHaveTextContent(/^Unfed$/);
    expect(newest.lastElementChild).toHaveTextContent(/^Gravid$/);
    expect(screen.getByText('Translated gravid')).toBeInTheDocument();
    expect(screen.getByText('Translated unfed')).toBeInTheDocument();
});

test.each([undefined, 123])(
    'retains prediction fallback labels for image ID %s',
    imageId => {
        renderChangelog({
            specimenId: 'CMS007',
            sessionId: 1401,
            siteId: 89,
            timezone: 'UTC',
            edits: [
                {
                    id: 1,
                    scope: 'image',
                    reviewerName: null,
                    createdAt: 1000,
                    imageNumber: null,
                    imageId,
                    changes: [],
                },
            ],
        });
        expect(
            screen.getByText(
                imageId === undefined ? 'Image unavailable' : 'Image ID 123',
            ),
        ).toBeInTheDocument();
        expect(
            screen.getByText(messages.SpecimenChangelog.unavailableChanges),
        ).toBeInTheDocument();
    },
);

test.each([
    ['Gravid', '', 'Translated gravid', '—'],
    ['', 'Unfed', '—', 'Translated unfed'],
    ['', '', '—', '—'],
    [null, null, '—', '—'],
    ['Unfed', 'Gravid', 'Translated unfed', 'Translated gravid'],
] as const)(
    'displays empty and populated change values: %s to %s',
    (previousValue, value, expectedPreviousValue, expectedValue) => {
        const changelog: SpecimenChangelog = {
            specimenId: 'CMS007',
            sessionId: 1401,
            siteId: 89,
            timezone: 'UTC',
            edits: [
                {
                    id: 1,
                    scope: 'image',
                    reviewerName: 'Reviewer',
                    createdAt: 1000,
                    imageNumber: 1,
                    changes: [{ field: 'abdomenStatus', previousValue, value }],
                },
            ],
        };
        renderChangelog(changelog);
        const definition = screen.getByRole('definition');
        expect(definition.firstElementChild).toHaveTextContent(
            expectedPreviousValue,
        );
        expect(definition.lastElementChild).toHaveTextContent(expectedValue);
    },
);

test('shows an empty state when the specimen has no changes', () => {
    renderChangelog({
        specimenId: 'CMS007',
        sessionId: 1401,
        siteId: 89,
        timezone: 'UTC',
        edits: [],
    });
    expect(
        screen.getByText(messages.SpecimenChangelog.noHistory),
    ).toBeInTheDocument();
});

test('shows no history entries while the changelog is loading', () => {
    renderChangelog();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(
        screen.queryByText(messages.SpecimenChangelog.noHistory),
    ).not.toBeInTheDocument();
});
