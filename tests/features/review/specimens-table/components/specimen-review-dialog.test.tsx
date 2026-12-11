import { expect, test, vi } from 'vitest';
import { useEffect, type ComponentProps } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { specimenSchema } from '@/api/specimen/validation/specimen-schema';
import { collectionCycleSchema } from '@/api/collection-cycle/validation/collection-cycle-schema';
import { siteSchema } from '@/api/site/validation/site-schema';
import type SpecimenImageCarousel from '@/components/specimen/specimen-image-carousel';
import SpecimenReviewDialog from '@/features/review/specimens-table/components/specimen-review-dialog';
import SpecimenReviewDialogBody from '@/features/review/specimens-table/components/specimen-review-dialog-body';
import SpecimenReviewDialogHeader from '@/features/review/specimens-table/components/specimen-review-dialog-header';
import { ok } from '@/lib/result/result';
import messages from '../../../../../messages/en.json';
import { createReviewLog } from '../../../../helpers/create-review-log';
import { createTestQueryClient } from '../../../../helpers/create-query-client';

vi.mock('@/components/specimen/specimen-image-carousel', () => ({
    default: function MockCarousel({
        specimen,
        onCurrentImageChange,
    }: ComponentProps<typeof SpecimenImageCarousel>) {
        useEffect(() => {
            onCurrentImageChange?.(specimen.images?.[0] ?? null);
        }, [specimen, onCurrentImageChange]);
        return null;
    },
}));

const image = {
    id: 99,
    url: 'image.jpg',
    species: 'Anopheles gambiae',
    sex: 'Female',
    abdomenStatus: 'Unfed',
    appSpecies: 'Anopheles gambiae',
    appSex: 'Female',
    appAbdomenStatus: 'Unfed',
};
const specimen = specimenSchema.parse({
    id: 7,
    specimenId: 'CMS007',
    sessionId: 1401,
    thumbnailUrl: null,
    thumbnailImageId: 99,
    morphSpecies: null,
    morphSex: null,
    morphAbdomenStatus: null,
    thumbnailImage: image,
    molecularSpecies: 'An. arabiensis',
    images: [image],
});
const site = siteSchema.parse({
    siteId: 90,
    programId: 1,
    locationHierarchy: { District: 'East' },
    name: 'AD 70',
    isActive: true,
});
const cycle = collectionCycleSchema.parse({
    id: 7,
    programId: 1,
    collectionScheduleId: 1,
    cycleNumber: 8,
    startDate: 0,
    endDate: 1,
    timezone: 'UTC',
    createdAt: 0,
    updatedAt: 0,
});

function renderDialog(
    props: Partial<ComponentProps<typeof SpecimenReviewDialogBody>> = {},
) {
    const onClose = vi.fn();
    render(
        <QueryClientProvider client={createTestQueryClient()}>
            <NextIntlClientProvider
                locale="en"
                timeZone="UTC"
                messages={messages}
            >
                <TooltipProvider>
                    <SpecimenReviewDialog onClose={onClose}>
                        <SpecimenReviewDialogBody
                            specimen={specimen}
                            reviewLogs={[]}
                            readOnly={false}
                            position={2}
                            total={3}
                            onNavigate={vi.fn()}
                            tab="details"
                            onTabChange={vi.fn()}
                            {...props}
                        >
                            <SpecimenReviewDialogHeader
                                specimen={props.specimen ?? specimen}
                                site={site}
                                collectionCycle={cycle}
                            />
                        </SpecimenReviewDialogBody>
                    </SpecimenReviewDialog>
                </TooltipProvider>
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    return onClose;
}

function getGroup(title: string) {
    const groupTitle = screen.queryByText(title, { selector: 'p' });
    return groupTitle?.parentElement ?? null;
}

test('shows the specimen, session, site and cycle in the header and closes', async () => {
    const onClose = renderDialog();
    const dialog = screen.getByRole('dialog', { name: 'Specimen CMS007' });
    expect(dialog).toHaveAccessibleDescription(
        `Session 1401 · ${site.name} · Cycle 8`,
    );
    await userEvent.setup().keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
});

test('shows the app predictions and no visual verification when nothing was edited', () => {
    renderDialog();
    const appGroup = getGroup('App');
    expect(appGroup).toHaveTextContent('Anopheles gambiae');
    expect(appGroup).toHaveTextContent('Female');
    expect(appGroup).toHaveTextContent('Unfed');
    expect(screen.getByText('Same as app prediction')).toBeInTheDocument();
});

test('keeps the app predictions and lists every visual verification field once one is edited', () => {
    const editedImage = { ...image, species: 'Culex', abdomenStatus: 'Gravid' };
    renderDialog({
        specimen: { ...specimen, images: [editedImage] },
    });
    expect(getGroup('App')).toHaveTextContent('Anopheles gambiae');
    const visualVerification = screen.getByText(
        'Used instead of the app prediction.',
    ).parentElement as HTMLElement;
    expect(visualVerification).toHaveTextContent('Culex');
    expect(visualVerification).toHaveTextContent('Gravid');
    expect(visualVerification).toHaveTextContent('Female');
});

test('shows the original Specimen ID after a rename', () => {
    renderDialog({
        reviewLogs: [
            createReviewLog({
                action: 'update_specimen_thumbnail_prediction',
                specimenId: 7,
                changes: { specimenId: { before: 'OLD-ID', after: 'CMS007' } },
            }),
        ],
    });
    expect(screen.getByText('Original: OLD-ID')).toBeInTheDocument();
    expect(screen.getByText('Edited')).toBeInTheDocument();
});

function getSection(title: string) {
    return screen.getByRole('heading', { name: title }).closest('section');
}

test('always shows the lab result fields with placeholders for empty values', () => {
    renderDialog({ specimen: { ...specimen, molecularSpecies: null } });
    expect(
        within(getSection('Morphological') as HTMLElement).getAllByText('—'),
    ).toHaveLength(3);
    expect(getSection('Molecular')).toHaveTextContent('Species—');
});

test('shows the morphological results when recorded', () => {
    renderDialog({
        specimen: {
            ...specimen,
            morphSpecies: 'An. funestus',
            morphSex: 'Female',
            morphAbdomenStatus: 'Gravid',
        },
    });
    expect(getSection('Morphological')).toHaveTextContent(
        'SpeciesAn. funestusSexFemaleAbdomen StatusGravid',
    );
});

test('shows the molecular species when recorded', () => {
    renderDialog();
    expect(getSection('Molecular')).toHaveTextContent('An. arabiensis');
});

const editButtonNames = [
    'Edit Specimen ID',
    'Edit Visual verification',
    'Edit Morphological',
    'Edit Molecular',
] as const;

test.each([
    { editButtonName: editButtonNames[0], formField: 'Specimen ID' },
    { editButtonName: editButtonNames[1], formField: 'Species' },
    { editButtonName: editButtonNames[2], formField: 'Abdomen Status' },
    { editButtonName: editButtonNames[3], formField: 'Molecular species' },
])(
    'opens one section form at a time and locks the others: $editButtonName',
    async ({ editButtonName, formField }) => {
        const user = userEvent.setup();
        renderDialog();
        await user.click(screen.getByRole('button', { name: editButtonName }));
        expect(screen.getByLabelText(formField)).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: editButtonName }),
        ).not.toBeInTheDocument();
        for (const otherButtonName of editButtonNames.filter(
            buttonName => buttonName !== editButtonName,
        )) {
            expect(
                screen.getByRole('button', { name: otherButtonName }),
            ).toBeDisabled();
        }
        await user.click(
            screen.getByRole('button', { name: messages.Common.cancel }),
        );
        expect(screen.queryByLabelText(formField)).not.toBeInTheDocument();
        for (const buttonName of editButtonNames) {
            expect(
                screen.getByRole('button', { name: buttonName }),
            ).toBeEnabled();
        }
    },
);

test('hides review edits but keeps the lab result edits for View-Only Access', () => {
    renderDialog({ readOnly: true });
    expect(
        screen.queryByRole('button', { name: editButtonNames[0] }),
    ).not.toBeInTheDocument();
    expect(
        screen.queryByRole('button', { name: editButtonNames[1] }),
    ).not.toBeInTheDocument();
    expect(
        screen.getByRole('button', { name: editButtonNames[2] }),
    ).toBeEnabled();
    expect(
        screen.getByRole('button', { name: editButtonNames[3] }),
    ).toBeEnabled();
});

test('only allows prediction and Specimen ID edits on the thumbnail image', () => {
    renderDialog({
        specimen: { ...specimen, thumbnailImageId: 100, thumbnailImage: null },
    });
    expect(
        screen.queryByRole('button', { name: editButtonNames[0] }),
    ).not.toBeInTheDocument();
    expect(
        screen.getByRole('button', { name: editButtonNames[1] }),
    ).toBeDisabled();
    expect(
        screen.getByText(messages.ReviewImage.thumbnailOnlyEditable),
    ).toBeInTheDocument();
});

test('steps to the adjacent specimens and disables stepping while editing', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    renderDialog({ onNavigate });
    expect(screen.getByText('2 of 3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous specimen' }));
    await user.click(screen.getByRole('button', { name: 'Next specimen' }));
    expect(onNavigate.mock.calls).toEqual([[-1], [1]]);
    await user.click(screen.getByRole('button', { name: editButtonNames[3] }));
    expect(
        screen.getByRole('button', { name: 'Previous specimen' }),
    ).toBeDisabled();
    expect(
        screen.getByRole('button', { name: 'Next specimen' }),
    ).toBeDisabled();
});

test.each([
    { position: 1, disabledButtonName: 'Previous specimen' },
    { position: 3, disabledButtonName: 'Next specimen' },
])(
    'disables stepping past the ends of the filtered set: $disabledButtonName',
    ({ position, disabledButtonName }) => {
        renderDialog({ position });
        expect(
            screen.getByRole('button', { name: disabledButtonName }),
        ).toBeDisabled();
    },
);

test('saves a visual verification picked from the combined species list without resetting sex', async () => {
    const fetchMock = vi.fn(async () =>
        Response.json(ok({ message: '', specimenImage: image })),
    );
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    renderDialog();
    await user.click(
        screen.getByRole('button', { name: 'Edit Visual verification' }),
    );
    screen.getByRole('combobox', { name: 'Species' }).focus();
    await user.keyboard('{Enter}');
    await user.click(
        screen.getByRole('option', { name: 'Anopheles funestus' }),
    );
    expect(screen.getByRole('combobox', { name: 'Sex' })).toHaveTextContent(
        'Female',
    );
    await user.click(
        screen.getByRole('button', { name: messages.Common.save }),
    );
    await waitFor(() =>
        expect(fetchMock).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({
                method: 'PUT',
                body: JSON.stringify({
                    species: 'Anopheles funestus',
                    sex: 'Female',
                    abdomenStatus: 'Unfed',
                }),
            }),
        ),
    );
});
