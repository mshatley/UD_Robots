// src/components/ResultsTable.jsx
import React from "react";

function escapeCsvCell(value) {
  if (value === null || value === undefined) return "";
  const s = String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function rowsToCsv(cols, rows) {
  const header = cols.map((c) => escapeCsvCell(c)).join(",");
  const body = rows
    .map((r) => cols.map((c) => escapeCsvCell(r[c] ?? "")).join(","))
    .join("\n");
  return header + "\n" + body;
}

export default function ResultsTable({ source, rows, getExportUrl }) {
  if (!rows?.length) return null;

  const cols = Object.keys(rows[0] ?? {});
  const exportHref = getExportUrl ? getExportUrl(source) : null;

  const downloadClientCsv = () => {
    try {
      const csv = rowsToCsv(cols, rows);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${source.replace(/\s+/g, "_")}_results.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("CSV export failed", error);
    }
  };

  const tryServerThenClient = async () => {
    if (!exportHref) return downloadClientCsv();
    try {
      window.open(exportHref, "_blank", "noopener");
    } catch (error) {
      console.error("Server export failed, falling back to client export", error);
      downloadClientCsv();
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-card border border-gray-100 p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-primary">{source}</h2>

        <div className="flex items-center gap-2">
          <button
            onClick={downloadClientCsv}
            className="text-xs sm:text-sm px-3 py-1.5 rounded-md border border-gray-200 text-gray-800 hover:bg-gray-50"
            title="Download CSV (client-side)"
          >
            Download CSV
          </button>

          {exportHref && (
            <button
              onClick={tryServerThenClient}
              className="text-xs sm:text-sm px-3 py-1.5 rounded-md bg-primary text-white hover:bg-blue-600"
              title="Open server export (if available)"
            >
              Server Export
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-xs sm:text-sm">
          <thead className="bg-gray-50">
            <tr className="text-gray-600">
              {cols.map((c) => (
                <th
                  key={c}
                  className="px-3 py-2 text-left font-medium border-b border-gray-200"
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="text-gray-800">
            {rows.map((r, i) => (
              <tr key={i} className={i % 2 ? "bg-white" : "bg-gray-50/60"}>
                {cols.map((c) => (
                  <td
                    key={c}
                    className="px-3 py-2 border-b border-gray-100 whitespace-nowrap"
                  >
                    {r[c] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
