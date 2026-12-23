import { Button } from '@boilerplate/ui/components/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@boilerplate/ui/components/table';
import { Translation } from '@boilerplate/ui/i18n/Translation';
import { cn } from '@boilerplate/ui/lib/utils';
import {
    type ColumnDef,
    createPaginatedRowModel,
    createSortedRowModel,
    flexRender,
    type PaginationState,
    type RowData,
    rowPaginationFeature,
    rowSortingFeature,
    type SortingState,
    sortFn_alphanumeric,
    sortFn_basic,
    sortFn_datetime,
    sortFn_text,
    tableFeatures,
    useTable,
} from '@tanstack/react-table';
import { useState } from 'react';

const dataTableFeatures = tableFeatures({
    rowSortingFeature,
    rowPaginationFeature,
    sortedRowModel: createSortedRowModel(),
    paginatedRowModel: createPaginatedRowModel(),
    // The table picks one of these automatically, depending on the values of the column
    sortFns: {
        alphanumeric: sortFn_alphanumeric,
        basic: sortFn_basic,
        datetime: sortFn_datetime,
        text: sortFn_text,
    },
});

export type DataTableColumnDef<T extends RowData> = ColumnDef<typeof dataTableFeatures, T>;

interface DataTableProps<T extends RowData> {
    data: T[];
    columns: DataTableColumnDef<T>[];
    pageSize?: number;
    initialSorting?: SortingState;
    onRowClick?: (row: T) => void;
}

export const DataTable = <T extends RowData>({
    columns,
    data,
    pageSize = 10,
    initialSorting = [],
    onRowClick,
}: DataTableProps<T>) => {
    const [sorting, setSorting] = useState<SortingState>(initialSorting);
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: pageSize,
    });

    // Preferred over an effect: https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
    if (pagination.pageSize !== pageSize) {
        setPagination({ pageIndex: 0, pageSize });
    }

    const table = useTable({
        features: dataTableFeatures,
        data: data,
        columns: columns,
        onSortingChange: setSorting,
        onPaginationChange: setPagination,
        state: {
            sorting,
            pagination,
        },
    });

    return (
        <div className="flex h-full w-full flex-col overflow-auto">
            <div className="h-full w-full flex-auto overflow-auto rounded-md border">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    return (
                                        <TableHead key={header.id}>
                                            {header.isPlaceholder
                                                ? null
                                                : flexRender(header.column.columnDef.header, header.getContext())}
                                        </TableHead>
                                    );
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    onClick={() => onRowClick?.(row.original)}
                                    className={cn({ 'cursor-pointer': Boolean(onRowClick) })}
                                >
                                    {row.getAllCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={columns.length} className="h-24 text-center">
                                    No results.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            <div className="shrink-0 grow-0 items-center justify-end space-x-2 py-4">
                <div className="space-x-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => table.previousPage()}
                        disabled={!table.getCanPreviousPage()}
                    >
                        <Translation>previous</Translation>
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            table.nextPage();
                        }}
                        disabled={!table.getCanNextPage()}
                    >
                        <Translation>next</Translation>
                    </Button>
                </div>
            </div>
        </div>
    );
};
