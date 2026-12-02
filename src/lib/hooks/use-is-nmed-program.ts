import { useGetPrograms } from '@/api/program/hooks/use-get-programs';

export function useIsNmedProgram(programId: number | undefined) {
    const { data: getNmedProgramsResult } = useGetPrograms({
        name: 'National Malaria Elimination Division',
    });

    return (
        getNmedProgramsResult?.ok === true &&
        getNmedProgramsResult.data.programs.some(
            program => program.programId === programId,
        )
    );
}
