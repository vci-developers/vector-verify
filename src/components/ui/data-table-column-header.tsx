'use client';

import type { Column } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

interface DataTableColumnHeaderProps<TData, TValue> {
    column: Column<TData, TValue>;
    title: string;
}

export function DataTableColumnHeader<TData, TValue>({
    column,
    title,
}: DataTableColumnHeaderProps<TData, TValue>) {
    const sortDirection = column.getIsSorted();

    return (
        <button
            type="button"
            onClick={column.getToggleSortingHandler()}
            className="flex cursor-pointer items-center gap-1"
        >
            {title}
            {sortDirection === 'asc' ? (
                <ArrowUp className="size-3.5" />
            ) : sortDirection === 'desc' ? (
                <ArrowDown className="size-3.5" />
            ) : (
                <ArrowUpDown className="size-3.5 opacity-40" />
            )}
        </button>
    );
}
