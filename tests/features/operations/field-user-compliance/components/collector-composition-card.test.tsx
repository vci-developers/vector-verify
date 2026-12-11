import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import CollectorCompositionCard from '@/features/operations/field-user-compliance/components/collector-composition-card';
import messages from '../../../../../messages/en.json';

test('shows one classification axis at a time, starting with species', async () => {
    const user = userEvent.setup();
    render(
        <NextIntlClientProvider locale="en" timeZone="UTC" messages={messages}>
            <CollectorCompositionCard
                sessionSpecimenCounts={[
                    {
                        sessionId: 1,
                        specimenCount: 2,
                        imageCount: 2,
                        groups: [
                            {
                                species: 'Anopheles',
                                sex: 'Female',
                                abdomenStatus: 'Fed',
                                count: 2,
                            },
                        ],
                    },
                ]}
            />
        </NextIntlClientProvider>,
    );

    expect(screen.getByText('Anopheles')).toBeInTheDocument();
    expect(screen.queryByText('Female')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Sex' }));

    expect(screen.getByText('Female')).toBeInTheDocument();
    expect(screen.queryByText('Anopheles')).not.toBeInTheDocument();
});
