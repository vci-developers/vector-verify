import { expect, test } from 'vitest';
import {
    putSpecimenByIdRequestSchema,
    putSpecimenByIdResponseSchema,
} from '@/api/specimen/validation/put-specimen-by-id-schema';

test('trims the ID and sends only the editable field', () => {
    expect(
        putSpecimenByIdRequestSchema.parse({
            specimenId: '  URJ206 \n',
            thumbnailImageId: 99,
        }),
    ).toEqual({ specimenId: 'URJ206' });
});

test.each(['', ' ', '\t\n', null, undefined, 123])(
    'rejects an empty or non-string ID: %s',
    specimenId => {
        expect(
            putSpecimenByIdRequestSchema.safeParse({ specimenId }).success,
        ).toBe(false);
    },
);

test.each([
    [' An. arabiensis ', 'An. arabiensis'],
    [null, null],
])(
    'accepts a trimmed or null molecular species: %j',
    (molecularSpecies, expected) => {
        expect(
            putSpecimenByIdRequestSchema.parse({ molecularSpecies }),
        ).toEqual({
            molecularSpecies: expected,
        });
    },
);

test('rejects a molecular species over 255 characters', () => {
    expect(
        putSpecimenByIdRequestSchema.safeParse({
            molecularSpecies: 'a'.repeat(256),
        }).success,
    ).toBe(false);
});

test('accepts morph values on their own', () => {
    expect(
        putSpecimenByIdRequestSchema.parse({
            morphSpecies: 'Anopheles gambiae',
            morphSex: 'Female',
            morphAbdomenStatus: null,
        }),
    ).toEqual({
        morphSpecies: 'Anopheles gambiae',
        morphSex: 'Female',
        morphAbdomenStatus: null,
    });
});

test.each([
    ['morphSpecies', 255],
    ['morphSex', 50],
    ['morphAbdomenStatus', 100],
])('rejects %s over %i characters', (field, maxLength) => {
    expect(
        putSpecimenByIdRequestSchema.safeParse({
            [field]: 'a'.repeat(maxLength),
        }).success,
    ).toBe(true);
    expect(
        putSpecimenByIdRequestSchema.safeParse({
            [field]: 'a'.repeat(maxLength + 1),
        }).success,
    ).toBe(false);
});

test('validates the documented message and specimen response', () => {
    const response = {
        message: 'Specimen updated',
        specimen: {
            id: 12,
            specimenId: 'URJ206',
            sessionId: 4,
            thumbnailUrl: null,
            thumbnailImageId: null,
            morphSpecies: null,
            morphSex: null,
            morphAbdomenStatus: null,
            thumbnailImage: null,
            molecularSpecies: null,
        },
    };
    expect(putSpecimenByIdResponseSchema.parse(response)).toMatchObject({
        message: response.message,
        specimen: { id: 12, specimenId: 'URJ206' },
    });
    expect(
        putSpecimenByIdResponseSchema.safeParse({
            ...response,
            specimen: { ...response.specimen, id: '12' },
        }).success,
    ).toBe(false);
    expect(
        putSpecimenByIdResponseSchema.safeParse({ message: 'Updated' }).success,
    ).toBe(false);
});
