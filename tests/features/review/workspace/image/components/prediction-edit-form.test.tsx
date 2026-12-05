import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { QueryClientProvider } from '@tanstack/react-query';
import { toast } from 'sonner';
import { specimenImageSchema } from '@/api/specimen-image/validation/specimen-image-schema';
import { err, ok } from '@/lib/result/result';
import PredictionEditForm from '@/features/review/workspace/image/components/prediction-edit-form';
import messages from '../../../../../../messages/en.json';
import { createTestQueryClient } from '../../../../../helpers/create-query-client';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeEach(() => {
    Element.prototype.hasPointerCapture = vi.fn(() => false);
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

const image = specimenImageSchema.parse({
    id: 101,
    url: '/specimens/7/images/101',
    species: 'Anopheles gambiae',
    sex: 'Female',
    abdomenStatus: 'Gravid',
    appSpecies: 'Anopheles gambiae',
    appSex: 'Female',
    appAbdomenStatus: 'Gravid',
});

function renderForm(saveSucceeds = true) {
    const fetchMock = vi.fn(async () =>
        Response.json(
            saveSucceeds
                ? ok({ message: '' })
                : err({ kind: 'server', message: 'Failed' }),
        ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const onClose = vi.fn();
    render(
        <QueryClientProvider client={createTestQueryClient()}>
            <NextIntlClientProvider
                locale="en"
                timeZone="UTC"
                messages={messages}
            >
                <PredictionEditForm
                    specimenId={7}
                    image={image}
                    onClose={onClose}
                />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    return { fetchMock, onClose };
}

async function choose(
    user: ReturnType<typeof userEvent.setup>,
    label: RegExp,
    option: string,
) {
    await user.click(screen.getByRole('combobox', { name: label }));
    await user.click(screen.getByRole('option', { name: option }));
}

async function save(user: ReturnType<typeof userEvent.setup>) {
    await user.click(
        screen.getByRole('button', { name: messages.Common.save }),
    );
}

test('opens with the current prediction', () => {
    renderForm();
    expect(screen.getByRole('combobox', { name: /^Genus/ })).toHaveTextContent(
        'Anopheles',
    );
    expect(
        screen.getByRole('combobox', { name: /^Species/ }),
    ).toHaveTextContent('gambiae');
    expect(screen.getByRole('combobox', { name: /^Sex/ })).toHaveTextContent(
        'Female',
    );
    expect(
        screen.getByRole('combobox', { name: /^Abdomen Status/ }),
    ).toHaveTextContent('Gravid');
});

test('saves a changed species joined to the genus', async () => {
    const { fetchMock, onClose } = renderForm();
    const user = userEvent.setup();
    await choose(user, /^Species/, 'funestus');
    await save(user);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
        '/api/specimens/7/images/data/101',
        expect.objectContaining({
            method: 'PUT',
            body: JSON.stringify({
                species: 'Anopheles funestus',
                sex: 'Female',
                abdomenStatus: 'Gravid',
            }),
        }),
    );
});

test('changing the genus to Non-Mosquito clears sex and abdomen status', async () => {
    const { fetchMock } = renderForm();
    const user = userEvent.setup();
    await choose(user, /^Genus/, 'Non-Mosquito');
    expect(screen.getByRole('combobox', { name: /^Sex/ })).toBeDisabled();
    await save(user);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith(
        '/api/specimens/7/images/data/101',
        expect.objectContaining({
            body: JSON.stringify({
                species: 'Non-Mosquito',
                sex: null,
                abdomenStatus: null,
            }),
        }),
    );
});

test('requires the fields the genus needs before saving', async () => {
    const { fetchMock } = renderForm();
    const user = userEvent.setup();
    await choose(user, /^Genus/, 'Culex');
    await save(user);
    expect(await screen.findByText('Sex is required.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
});

test('shows an error toast and stays open when saving fails', async () => {
    const { onClose } = renderForm(false);
    const user = userEvent.setup();
    await save(user);
    await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
            messages.ReviewImage.editError,
        ),
    );
    expect(onClose).not.toHaveBeenCalled();
});
