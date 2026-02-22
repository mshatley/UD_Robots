// src/components/ResultsTable.jsx
import React from "react";

/**
 * ResultsTable.jsx
 *
 * Reusable table component for displaying API results with CSV export functionality.
 *
 * Features:
 * - Dynamically generates columns based on row object keys
 * - Client-side CSV generation and download
 * - Optional server-side export support
 * - Graceful fallback to client export if server export fails
 * - Horizontal scrolling
 *
 * Props:
 * @param {string} source - Name of the data source (used in heading and filename)
 * @param {Array<Object>} rows - Array of objects representing table rows
 * @param {Function} [getExportUrl] - Optional function that returns a server export URL for the given source
 *
 * Behavior:
 * - If rows is empty or undefined, the component renders null
 * - If getExportUrl is provided, an export button is shown
 * - CSV export always available via client-side generation
 */


/**
 * Escapes values for safe inclusion in a CSV cell.
 *
 * - Converts null/undefined to empty string
 * - Wraps values containing quotes, commas, or newlines in double quotes
 * - Escapes internal double quotes by doubling them
 *
 * @param {*} value - The cell value to escape
 * @returns {string} CSV-safe string
 */
function escapeCsvCell(value) {
  if (value === null || value === undefined) return "";
  const s = String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}


/**
 * Converts an array of row objects into a CSV string.
 *
 * @param {Array<string>} cols - Array of column names
 * @param {Array<Object>} rows - Array of row objects
 * @returns {string} CSV formatted string (header + rows)
 */
function rowsToCsv(cols, rows) {
  const header = cols.map((c) => escapeCsvCell(c)).join(",");
  const body = rows
    .map((r) => cols.map((c) => escapeCsvCell(r[c] ?? "")).join(","))
    .join("\n");
  return header + "\n" + body;
}


/**
 * ResultsTable Component
 *
 * Renders a styled table of results and provides CSV export options.
 *
 * Export Options:
 * 1. Client-side CSV download (generated in browser)
 * 2. Optional server-side export (opens in new tab)
 *    - Falls back to client export if server export fails
 */
export default function ResultsTable({ source, rows, getExportUrl }) {
  if (!rows?.length) return null;

  const cols = Object.keys(rows[0] ?? {});
  const exportHref = getExportUrl ? getExportUrl(source) : null;

  const downloadClientCsv = () => {
    // Generates CSV file from current rows and triggers browser download.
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
