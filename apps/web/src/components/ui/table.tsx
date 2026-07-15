import { useMemo, useState, type ReactNode } from "react";
import { Inbox } from "lucide-react";
import { Card } from "./card";
import { Button } from "./button";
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
    <Card className="overflow-hidden shadow-panel">
      <div className="border-b border-line p-5">
        <h3 className="text-lg font-bold text-ink">{title}</h3>
        {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="bg-field text-xs text-soil">
            <tr>{columns.map((column) => <th key={column.key} className="px-5 py-3 font-semibold">{column.header}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line bg-white">
            {pageRows.length === 0 ? (
              <tr>
                <td className="px-5 py-12 text-center" colSpan={columns.length}>
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <Inbox className="h-8 w-8" />
                    <span className="text-sm font-medium text-slate-500">{t("noRecordsFound")}</span>
                  </div>
                </td>
              </tr>
            ) : pageRows.map((row) => (
              <tr className="transition hover:bg-field/70" key={getKey(row)}>{columns.map((column) => <td key={column.key} className="px-5 py-4">{column.render(row)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > PAGE_SIZE ? (
        <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-slate-600">
          <span>{t("page")} {currentPage + 1} {t("of")} {pageCount}</span>
          <div className="flex gap-2">
            <Button
              className="h-8 bg-white px-3 text-xs text-ink ring-1 ring-line hover:bg-field disabled:opacity-40"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
            >
              {t("back")}
            </Button>
            <Button
              className="h-8 bg-white px-3 text-xs text-ink ring-1 ring-line hover:bg-field disabled:opacity-40"
              disabled={currentPage >= pageCount - 1}
              onClick={() => setPage(currentPage + 1)}
            >
              {t("next")}
            </Button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
