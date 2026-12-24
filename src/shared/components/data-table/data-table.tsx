import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table";
import { Inbox } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { Card } from "../ui/card";
import { cn } from "../../lib/cn";
import { DataTablePagination } from "./data-table-pagination";
import { DataTableToolbar } from "./data-table-toolbar";

type DataTableColumnMeta = {
  sticky?: "left" | "right";
  align?: "left" | "center" | "right";
};

export type DataTableSelectionContext<TData> = {
  selectedRows: TData[];
  selectedCount: number;
  clearSelection: () => void;
};

type DataTableProps<TData> = {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  title?: string;
  description?: string;
  totalLabel?: string;
  searchPlaceholder?: string;
  globalFilterFn?: (row: TData, search: string) => boolean;
  pageSizeOptions?: number[];
  initialPageSize?: number;
  toolbarActions?: ReactNode;
  /** Stage or queue tabs, on their own row between the title and search. */
  toolbarTabs?: ReactNode;
  /** Renders above the title/search header row (e.g. list filters). */
  toolbarFilters?: ReactNode;
  emptyMessage?: string;
  /** Enables vertical scrolling with sticky headers. */
  maxHeight?: number | string;
  /** Pass a function to make only some rows selectable. */
  enableRowSelection?: boolean | ((row: Row<TData>) => boolean);
  getRowId?: (originalRow: TData, index: number) => string;
  selectionToolbar?: (ctx: DataTableSelectionContext<TData>) => ReactNode;
  className?: string;
  /** `soft`: borderless white card on the grey canvas, for the refreshed pages. */
  variant?: "default" | "glass" | "soft";
  /** `pill` matches Steadi-style capsule search inputs. */
  searchVariant?: "default" | "pill";
};

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50];
const CHECKBOX_CLASS =
  "size-4 rounded border-slate-300 text-brand-500 focus:ring-brand-500/40";

const coreRowModel = getCoreRowModel();
const sortedRowModel = getSortedRowModel();
const filteredRowModel = getFilteredRowModel();
const paginationRowModel = getPaginationRowModel();

function getStickyClassName(
  sticky: DataTableColumnMeta["sticky"] | undefined,
  variant: "header" | "cell",
) {
  // Pinned only from tablet up: on a phone a pinned column covers the row.
  if (!sticky) {
    return variant === "header" ? "sm:sticky sm:top-0 sm:z-20" : "";
  }

  if (sticky === "right") {
    return variant === "header"
      ? "sm:sticky sm:top-0 sm:right-0 sm:z-30 sm:shadow-[-8px_0_12px_-10px_rgba(15,23,42,0.35)]"
      : "sm:sticky sm:right-0 sm:z-10 sm:shadow-[-8px_0_12px_-10px_rgba(15,23,42,0.25)]";
  }

  return variant === "header"
    ? "sm:sticky sm:top-0 sm:left-0 sm:z-30 sm:shadow-[8px_0_12px_-10px_rgba(15,23,42,0.35)]"
    : "sm:sticky sm:left-0 sm:z-10 sm:shadow-[8px_0_12px_-10px_rgba(15,23,42,0.25)]";
}

function SelectionCheckbox({
  checked,
  indeterminate,
  onChange,
  ariaLabel,
  disabled,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  ariaLabel: string;
  disabled?: boolean;
}) {
  return (
    <input
      type="checkbox"
      className={CHECKBOX_CLASS}
      checked={checked}
      ref={(element) => {
        if (element) {
          element.indeterminate = Boolean(indeterminate);
        }
      }}
      onChange={onChange}
      onClick={(event) => event.stopPropagation()}
      aria-label={ariaLabel}
      disabled={disabled}
    />
  );
}

export function DataTable<TData>({
  columns,
  data,
  title,
  description,
  totalLabel = "data",
  searchPlaceholder = "Search...",
  globalFilterFn,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  initialPageSize = 10,
  toolbarActions,
  toolbarTabs,
  toolbarFilters,
  emptyMessage = "No data found",
  maxHeight = "65vh",
  enableRowSelection = false,
  getRowId,
  selectionToolbar,
  className,
  variant = "default",
  searchVariant = "default",
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [search, setSearch] = useState("");
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: initialPageSize,
  });

  const filteredData = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return data;
    }

    if (globalFilterFn) {
      return data.filter((row) => globalFilterFn(row, query));
    }

    return data.filter((row) =>
      Object.values(row as Record<string, unknown>).some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(query),
      ),
    );
  }, [data, globalFilterFn, search]);

  const selectionColumn = useMemo<ColumnDef<TData, unknown> | null>(() => {
    if (!enableRowSelection) {
      return null;
    }

    return {
      id: "__select",
      size: 48,
      enableSorting: false,
      header: ({ table }) => (
        <SelectionCheckbox
          checked={table.getIsAllPageRowsSelected()}
          indeterminate={table.getIsSomePageRowsSelected()}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
          ariaLabel="Select all rows on this page"
        />
      ),
      cell: ({ row }) => (
        <SelectionCheckbox
          checked={row.getIsSelected()}
          indeterminate={row.getIsSomeSelected()}
          onChange={row.getToggleSelectedHandler()}
          ariaLabel="Select row"
          disabled={!row.getCanSelect()}
        />
      ),
    };
  }, [enableRowSelection]);

  const tableColumns = useMemo(() => {
    if (!selectionColumn) {
      return columns;
    }
    return [selectionColumn, ...columns];
  }, [columns, selectionColumn]);

  // TanStack Table returns non-memoizable functions; React Compiler skips this
  // component, which is expected and safe.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filteredData,
    columns: tableColumns,
    state: {
      sorting,
      pagination,
      rowSelection,
    },
    enableRowSelection,
    getRowId,
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: coreRowModel,
    getSortedRowModel: sortedRowModel,
    getFilteredRowModel: filteredRowModel,
    getPaginationRowModel: paginationRowModel,
  });

  // Every table uses the soft look; `glass` and `default` are kept as aliases.
  const isSoft = true;
  const selectedRows = table
    .getSelectedRowModel()
    .rows.map((row) => row.original);
  const selectedCount = selectedRows.length;

  function clearSelection() {
    setRowSelection({});
  }

  // Phones show each row as a card: the first column is the card's heading,
  // the rest are labelled values, and the header row becomes sort chips.
  const headers = table.getFlatHeaders();
  const leadColumnId = headers.find((h) => h.column.id !== "__select")?.column
    .id;
  const hasSortChips = headers.some(
    (h) => h.column.getCanSort() || h.column.id === "__select",
  );

  return (
    <Card
      className={cn(
        "overflow-hidden",
        isSoft &&
          "rounded-[1.75rem] border-0 shadow-[0_1px_2px_rgba(20,27,58,0.04)]",
        className,
      )}
    >
      <DataTableToolbar
        title={title}
        description={description}
        totalCount={filteredData.length}
        totalLabel={totalLabel}
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPagination((current) => ({ ...current, pageIndex: 0 }));
        }}
        searchPlaceholder={searchPlaceholder}
        actions={toolbarActions}
        tabs={toolbarTabs}
        filters={toolbarFilters}
        variant={variant}
        searchVariant={searchVariant}
      />

      {enableRowSelection && selectedCount > 0 && selectionToolbar
        ? selectionToolbar({
            selectedRows,
            selectedCount,
            clearSelection,
          })
        : null}

      <div
        className="sm:max-h-(--table-max-height) sm:overflow-auto sm:overscroll-contain"
        style={{
          ["--table-max-height" as string]:
            typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight,
        }}
      >
        <table className="min-w-full border-collapse max-sm:block">
          <thead className={hasSortChips ? "max-sm:block" : "max-sm:hidden"}>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className={cn(
                  "border-b max-sm:flex max-sm:items-center max-sm:gap-2 max-sm:overflow-x-auto max-sm:px-4 max-sm:py-3",
                  isSoft ? "border-slate-100" : "border-slate-200",
                )}
              >
                {headerGroup.headers.map((header) => {
                  const meta = header.column.columnDef.meta as
                    DataTableColumnMeta | undefined;

                  return (
                    <th
                      key={header.id}
                      className={cn(
                        "px-4 py-3 text-left sm:px-6",
                        isSoft ? "bg-white" : "bg-[#F8FAFC]",
                        header.column.id === "__select"
                          ? "max-sm:w-auto! max-sm:shrink-0 max-sm:p-0 max-sm:pr-1"
                          : header.column.getCanSort()
                            ? "max-sm:w-auto! max-sm:shrink-0 max-sm:rounded-full max-sm:bg-canvas max-sm:px-3.5 max-sm:py-2.5 max-sm:whitespace-nowrap"
                            : "max-sm:hidden",
                        getStickyClassName(meta?.sticky, "header"),
                      )}
                      style={{
                        width:
                          header.getSize() !== 150
                            ? header.getSize()
                            : undefined,
                      }}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="max-sm:block">
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    "group border-b border-slate-100 transition-colors max-sm:flex max-sm:flex-wrap max-sm:gap-x-4 max-sm:gap-y-3 max-sm:bg-white max-sm:px-4 max-sm:py-4",
                    isSoft ? "hover:bg-canvas/60" : "hover:bg-brand-50",
                    row.getIsSelected() && "bg-brand-50",
                  )}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                >
                  {row.getVisibleCells().map((cell) => {
                    const meta = cell.column.columnDef.meta as
                      DataTableColumnMeta | undefined;
                    const columnId = cell.column.id;
                    const header = headers.find(
                      (h) => h.column.id === columnId,
                    );
                    // Heading, actions and the checkbox take the card's full width.
                    const isWide =
                      columnId === leadColumnId ||
                      columnId === "__select" ||
                      columnId === "actions" ||
                      Boolean(meta?.sticky);

                    return (
                      <td
                        key={cell.id}
                        className={cn(
                          "bg-white px-4 py-4 align-middle sm:px-6",
                          // Two values a line; one too wide for half the card takes its own line.
                          "max-sm:block max-sm:p-0! max-sm:*:mx-0! max-sm:*:justify-start! max-sm:*:text-left!",
                          // The checkbox shares the heading's line.
                          columnId === "__select"
                            ? "max-sm:flex-none max-sm:self-center"
                            : columnId === leadColumnId && selectionColumn
                              ? "max-sm:flex-1"
                              : isWide
                                ? "max-sm:basis-full max-sm:*:flex-wrap max-sm:[&_a]:min-h-10 max-sm:[&_a]:min-w-10 max-sm:[&_button]:min-h-10 max-sm:[&_button]:min-w-10"
                                : "max-sm:flex-[1_1_40%]",
                          isSoft
                            ? "py-3.5 group-hover:bg-[#F7F8F9]"
                            : "group-hover:bg-brand-50",
                          row.getIsSelected() && "bg-brand-50",
                          getStickyClassName(meta?.sticky, "cell"),
                        )}
                      >
                        {!isWide && header ? (
                          <span
                            inert
                            className="mb-1 block sm:hidden [&_button]:justify-start! [&_span]:text-left! [&_svg]:hidden"
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                          </span>
                        ) : null}
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={tableColumns.length}
                  className="px-6 py-16 text-center"
                >
                  <div className="mx-auto flex max-w-xs flex-col items-center gap-3">
                    <span className="inline-flex size-14 items-center justify-center rounded-full bg-canvas text-brand-gray">
                      <Inbox className="size-6" strokeWidth={1.6} />
                    </span>
                    <p className="text-sm font-semibold text-ink">
                      {emptyMessage}
                    </p>
                    <p className="text-xs text-slate-500">
                      Try a different search or clear the filters.
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <DataTablePagination table={table} pageSizeOptions={pageSizeOptions} />
    </Card>
  );
}

export function DataTableBadge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "info" | "success" | "danger" | "neutral" | "primary" | "warning";
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit max-w-full whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold",
        tone === "info" && "bg-brand-50 text-brand-600",
        tone === "primary" && "bg-brand-100 text-brand-700",
        tone === "success" && "bg-emerald-50 text-emerald-700",
        tone === "danger" && "bg-rose-50 text-rose-700",
        tone === "warning" && "bg-amber-50 text-amber-700",
        tone === "neutral" && "bg-brand-gray-soft/70 text-slate-600",
      )}
    >
      {children}
    </span>
  );
}
