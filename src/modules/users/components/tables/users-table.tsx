"use client";

import {
  type DragEndEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  type UniqueIdentifier,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import {
  ColumnFiltersState,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useQueryStates } from "nuqs";
import * as React from "react";
import { Tabs, TabsContent } from "@/core/ui/tabs";
import { DataTable } from "@/shared/components/data-table/data-table";
import { usersSearchParams } from "@/shared/lib/searchparams";
import type { UserData } from "../../schemas";
import { columns } from "./users-columns";
import { UsersTableToolbar } from "./users-table-toolbar";

interface UsersTableProps {
  initialData: UserData[];
  totalCount: number;
  pageCount: number;
}

export function UsersTable({
  initialData,
  totalCount,
  pageCount,
}: UsersTableProps) {
  const [data, setData] = React.useState(() => initialData);

  React.useEffect(() => {
    setData(initialData);
  }, [initialData]);

  // NUQS State
  const [queryParams, setQueryParams] = useQueryStates(usersSearchParams, {
    shallow: false,
  });

  const { page, pageSize, search, role } = queryParams;

  const setPage = (newPage: number) =>
    setQueryParams({ page: Math.max(1, newPage) });
  const setPageSize = (newPageSize: number) =>
    setQueryParams({ pageSize: Math.max(1, newPageSize) });

  // Derived state for table
  const pagination = React.useMemo(
    () => ({
      pageIndex: page - 1,
      pageSize,
    }),
    [page, pageSize],
  );

  const columnFilters = React.useMemo(() => {
    const filters = [];
    if (search.trim()) filters.push({ id: "name", value: search.trim() });
    if (role && role !== "all") filters.push({ id: "role", value: role });
    return filters;
  }, [search, role]);

  const [sorting, setSorting] = React.useState<SortingState>([]);

  // DnD sensors (required by generic DataTable even if not used)
  const sensors = useSensors(
    useSensor(MouseSensor, {}),
    useSensor(TouchSensor, {}),
    useSensor(KeyboardSensor, {}),
  );
  const sortableId = React.useId();
  const dataIds = React.useMemo<UniqueIdentifier[]>(
    () => data?.map(({ id }) => id) || [],
    [data],
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (active && over && active.id !== over.id) {
      setData((data) => {
        const oldIndex = dataIds.indexOf(active.id);
        const newIndex = dataIds.indexOf(over.id);
        return arrayMove(data, oldIndex, newIndex);
      });
    }
  }

  const table = useReactTable({
    data,
    columns,
    pageCount: pageCount,
    state: {
      sorting,
      columnFilters,
      pagination,
    },
    onSortingChange: setSorting,
    manualPagination: true,
    manualFiltering: true,
    onPaginationChange: (updater) => {
      if (typeof updater === "function") {
        const newState = updater({
          pageIndex: page - 1,
          pageSize,
        });
        setPage(newState.pageIndex + 1);
        setPageSize(newState.pageSize);
      } else {
        setPage(updater.pageIndex + 1);
        setPageSize(updater.pageSize);
      }
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getRowId: (row) => row.id,
  });

  return (
    <Tabs defaultValue="all" className="w-full flex-col justify-start gap-6">
      <UsersTableToolbar table={table} />
      <TabsContent
        value="all"
        className="relative flex flex-col gap-4 overflow-auto px-4 lg:px-6"
      >
        <DataTable
          table={table}
          columns={columns}
          dataIds={dataIds}
          handleDragEnd={handleDragEnd}
          sensors={sensors}
          sortableId={sortableId}
        />
      </TabsContent>
    </Tabs>
  );
}
