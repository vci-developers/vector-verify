import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { QueryClientProvider } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
    specimenSchema,
    type Specimen,
} from '@/api/specimen/validation/specimen-schema';
import { err, ok } from '@/lib/result/result';
import MorphEditor from '@/features/review/specimens-table/components/morph-editor';
import messages from '../../../../../messages/en.json';
import { createTestQueryClient } from '../../../../helpers/create-query-client';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeEach(() => {
    Element.prototype.hasPointerCapture = vi.fn(() => false);
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

const genusLabel = /^Genus/;
const speciesLabel = /^Species/;
const sexLabel = /^Sex/;
const abdomenStatusLabel = /^Abdomen Status/;

const specimen = specimenSchema.parse({
    id: 7,
    specimenId: 'CMS007',
    sessionId: 1401,
    thumbnailUrl: null,
    thumbnailImageId: null,
    thumbnailImage: null,
    morphSpecies: 'Anopheles gambiae',
    morphSex: 'Female',
    morphAbdomenStatus: 'Gravid',
});

function renderEditor(savedSpecimen: Specimen = specimen, saveSucceeds = true) {
    const fetchMock = vi.fn(async () =>
        Response.json(
            saveSucceeds
                ? ok({ message: '', specimen: savedSpecimen })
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
                <MorphEditor specimen={savedSpecimen} />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    return fetchMock;
}

async function openEditor() {
    const user = userEvent.setup();
    await user.click(
        screen.getByRole('button', { name: 'Edit morph for specimen CMS007' }),
    );
    return user;
}

function getSelect(label: RegExp) {
    return screen.getByRole('combobox', { name: label });
}

async function choose(
    user: ReturnType<typeof userEvent.setup>,
    label: RegExp,
    option: string,
) {
    await user.click(getSelect(label));
    await user.click(screen.getByRole('option', { name: option }));
}

test('opens with the saved morph values', async () => {
    renderEditor();
    await openEditor();
    expect(getSelect(genusLabel)).toHaveTextContent('Anopheles');
    expect(getSelect(speciesLabel)).toHaveTextContent('gambiae');
    expect(getSelect(sexLabel)).toHaveTextContent('Female');
    expect(getSelect(abdomenStatusLabel)).toHaveTextContent('Gravid');
});

test('changing the genus clears the fields that depend on it', async () => {
    const fetchMock = renderEditor();
    const user = await openEditor();
    await choose(user, genusLabel, 'Non-Mosquito');
    expect(getSelect(speciesLabel)).toBeDisabled();
    expect(getSelect(sexLabel)).toBeDisabled();
    expect(getSelect(abdomenStatusLabel)).toBeDisabled();
    await user.click(
        screen.getByRole('button', { name: messages.Common.save }),
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith(
        '/api/specimens/7',
        expect.objectContaining({
            body: JSON.stringify({
                morphSpecies: 'Non-Mosquito',
                morphSex: null,
                morphAbdomenStatus: null,
            }),
        }),
    );
});

test('saves the morph values with the species joined to the genus', async () => {
    const fetchMock = renderEditor();
    const user = await openEditor();
    await choose(user, speciesLabel, 'funestus');
    await user.click(
        screen.getByRole('button', { name: messages.Common.save }),
    );
    await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(
            messages.ReviewSpecimens.morphSaveSuccess,
        ),
    );
    expect(fetchMock).toHaveBeenCalledWith(
        '/api/specimens/7',
        expect.objectContaining({
            method: 'PUT',
            body: JSON.stringify({
                morphSpecies: 'Anopheles funestus',
                morphSex: 'Female',
                morphAbdomenStatus: 'Gravid',
            }),
        }),
    );
});

test('saves a male specimen without an abdomen status', async () => {
    const fetchMock = renderEditor({
        ...specimen,
        morphSpecies: null,
        morphSex: null,
        morphAbdomenStatus: null,
    });
    const user = await openEditor();
    await choose(user, genusLabel, 'Culex');
    await choose(user, sexLabel, 'Male');
    expect(getSelect(abdomenStatusLabel)).toBeDisabled();
    await user.click(
        screen.getByRole('button', { name: messages.Common.save }),
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith(
        '/api/specimens/7',
        expect.objectContaining({
            body: JSON.stringify({
                morphSpecies: 'Culex',
                morphSex: 'Male',
                morphAbdomenStatus: null,
            }),
        }),
    );
});

test('drops a stale sex and abdomen status saved on a non-mosquito', async () => {
    const fetchMock = renderEditor({
        ...specimen,
        morphSpecies: 'Non-Mosquito',
        morphSex: 'Female',
        morphAbdomenStatus: 'Gravid',
    });
    const user = await openEditor();
    await user.click(
        screen.getByRole('button', { name: messages.Common.save }),
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith(
        '/api/specimens/7',
        expect.objectContaining({
            body: JSON.stringify({
                morphSpecies: 'Non-Mosquito',
                morphSex: null,
                morphAbdomenStatus: null,
            }),
        }),
    );
});

test('blocks saving until the required fields are chosen', async () => {
    const fetchMock = renderEditor();
    const user = await openEditor();
    await choose(user, genusLabel, 'Aedes');
    await user.click(
        screen.getByRole('button', { name: messages.Common.save }),
    );
    expect(await screen.findByText('Sex is required.')).toBeInTheDocument();
    expect(screen.getByText('Abdomen status is required.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
});

test('shows an error toast and keeps the editor open when saving fails', async () => {
    const fetchMock = renderEditor(specimen, false);
    const user = await openEditor();
    await user.click(
        screen.getByRole('button', { name: messages.Common.save }),
    );
    await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
            messages.ReviewSpecimens.morphSaveError,
            expect.objectContaining({ description: expect.any(String) }),
        ),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getSelect(genusLabel)).toBeInTheDocument();
});
