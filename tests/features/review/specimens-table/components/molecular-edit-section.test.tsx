import { afterEach, expect, test, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { QueryClientProvider } from '@tanstack/react-query';
import { toast } from 'sonner';
import { specimenSchema } from '@/api/specimen/validation/specimen-schema';
import { err, ok } from '@/lib/result/result';
import MolecularEditSection from '@/features/review/specimens-table/components/molecular-edit-section';
import messages from '../../../../../messages/en.json';
import { createTestQueryClient } from '../../../../helpers/create-query-client';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

const fieldLabel = messages.ReviewSpecimens.molecularSpecies;

const specimen = specimenSchema.parse({
    id: 7,
    specimenId: 'CMS007',
    sessionId: 1401,
    thumbnailUrl: null,
    thumbnailImageId: null,
    morphSpecies: null,
    morphSex: null,
    morphAbdomenStatus: null,
    thumbnailImage: null,
    molecularSpecies: 'An. gambiae',
});

function renderForm(saveSucceeds = true) {
    const onClose = vi.fn();
    const fetchMock = vi.fn(async () =>
        Response.json(
            saveSucceeds
                ? ok({ message: '', specimen })
                : err({ kind: 'server', message: 'Failed' }),
        ),
    );
    vi.stubGlobal('fetch', fetchMock);
    render(
        <QueryClientProvider client={createTestQueryClient()}>
            <NextIntlClientProvider
                locale="en"
                timeZone="UTC"
                messages={messages}
            >
                <MolecularEditSection specimen={specimen} onClose={onClose} />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    return { fetchMock, onClose };
}

function getInput() {
    return screen.getByRole('textbox', { name: fieldLabel });
}

test('cancel closes the form without saving', async () => {
    const { fetchMock, onClose } = renderForm();
    const user = userEvent.setup();
    expect(getInput()).toHaveValue('An. gambiae');
    await user.type(getInput(), ' changed');
    await user.click(
        screen.getByRole('button', { name: messages.Common.cancel }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
});

test.each([
    [' An. arabiensis ', 'An. arabiensis'],
    ['   ', null],
])(
    'saves the trimmed molecular species and sends null when empty: %j',
    async (typedValue, savedValue) => {
        const { fetchMock, onClose } = renderForm();
        const user = userEvent.setup();
        await user.clear(getInput());
        await user.type(getInput(), typedValue);
        await user.click(
            screen.getByRole('button', { name: messages.Common.save }),
        );
        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
        expect(fetchMock).toHaveBeenCalledWith(
            '/api/specimens/7',
            expect.objectContaining({
                method: 'PUT',
                body: JSON.stringify({ molecularSpecies: savedValue }),
            }),
        );
    },
);

test('keeps the form open when saving fails', async () => {
    const { fetchMock, onClose } = renderForm(false);
    const user = userEvent.setup();
    await user.click(
        screen.getByRole('button', { name: messages.Common.save }),
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(getInput()).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
});

test.each([
    ['the request is rejected', () => Promise.reject(new Error('Offline'))],
    [
        'the response is not JSON',
        async () => new Response('<html>Bad Gateway</html>', { status: 502 }),
    ],
])(
    'shows an error toast and keeps the draft when %s',
    async (_failure, fetchImplementation) => {
        renderForm();
        const fetchMock = vi.fn(fetchImplementation);
        vi.stubGlobal('fetch', fetchMock);
        const user = userEvent.setup();
        await user.clear(getInput());
        await user.type(getInput(), 'An. funestus');
        await user.click(
            screen.getByRole('button', { name: messages.Common.save }),
        );
        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith(
                messages.ReviewSpecimens.molecularSpeciesSaveError,
            ),
        );
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(getInput()).toHaveValue('An. funestus');
        expect(
            screen.getByRole('button', { name: messages.Common.save }),
        ).toBeEnabled();
    },
);

test('shows an error and does not save when the molecular species is too long', async () => {
    const { fetchMock } = renderForm();
    const user = userEvent.setup();
    await user.clear(getInput());
    await user.click(getInput());
    await user.paste('a'.repeat(256));
    await user.click(
        screen.getByRole('button', { name: messages.Common.save }),
    );
    expect(
        await screen.findByText(
            messages.ReviewSpecimens.molecularSpeciesTooLong,
        ),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
});
