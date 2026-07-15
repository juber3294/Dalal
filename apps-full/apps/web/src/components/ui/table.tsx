import { useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { Card } from "./card";
import { useT } from "../../lib/i18n";

const PAGE_SIZE = 10;

export function DataTable<T>({
  title,
  description,
  columns,
  rows,
  getKey
}: {
  title: string;
  description?: string;
  columns: { key: string; header: string; render: (row: T) => ReactNode }[];
  rows: T[];
  getKey: (row: T) => string;
}) {
  const t = useT();
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageRows = useMemo(
    () => rows.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE),
    [rows, currentPage]
  );

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-6 py-5">
        <div>
          <h3 className="font-display text-lg font-bold text-ink tracking-tightest">{title}</h3>
          {description ? <p className="mt-1 text-sm text-soil">{description}</p> : null}
        </div>
        <span className="rounded-full border border-line bg-field px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-soil">
          {rows.length} {rows.length === 1 ? "record" : "records"}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="bg-field/70 text-[11px] uppercase tracking-widest text-soil">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="px-6 py-3 font-bold">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line bg-white">
            {pageRows.length === 0 ? (
              <tr>
                <td className="px-6 py-16 text-center" colSpan={columns.length}>
                  <div className="mx-auto flex max-w-xs flex-col items-center gap-3 text-soil">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-leaf-soft text-leaf ring-1 ring-leaf/15">
                      <Inbox className="h-5 w-5" />
                    </span>
                    <span className="text-sm font-semibold text-ink">{t("noRecordsFound")}</span>
                  </div>
                </td>
              </tr>
            ) : (
              pageRows.map((row) => (
                <tr
                  className="transition-colors hover:bg-leaf-soft/60"
                  key={getKey(row)}
                >
                  {columns.map((column) => (
                    <td key={column.key} className="px-6 py-4 text-ink/90">
                      {column.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {rows.length > PAGE_SIZE ? (
        <div className="flex items-center justify-between border-t border-line bg-field/40 px-6 py-3 text-sm text-soil">
          <span className="font-medium">
            {t("page")} <span className="font-bold text-ink">{currentPage + 1}</span> {t("of")}{" "}
            <span className="font-bold text-ink">{pageCount}</span>
          </span>
          <div className="flex gap-2">
            <button
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink transition hover:bg-field disabled:opacity-40"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              {t("back")}
            </button>
            <button
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink transition hover:bg-field disabled:opacity-40"
              disabled={currentPage >= pageCount - 1}
              onClick={() => setPage(currentPage + 1)}
            >
              {t("next")}
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
