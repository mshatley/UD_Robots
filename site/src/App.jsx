import { useState } from "react";
import Header from "./components/Header";
import SearchForm from "./components/SearchForm";
import ResultsTable from "./components/ResultsTable";

export default function App() {
  const [results, setResults] = useState({});
  const [lastSearch, setLastSearch] = useState({
    query: "",
    fieldFilters: {},
  });

  // Demo search handler (keeps the shape your backend expects)
  const handleSearch = ({ query, sources, fieldFilters }) => {
    const demo = (s, i = 1) => ({
      id: i,
      query,
      example: `Example from ${s}`,
      date: "1944-03-01",
      macr: "1512",
      pilot: "Anderson",
      _filters: fieldFilters?.[s] || [],
    });

    const next = {};
    for (const s of sources || []) next[s] = [demo(s)];
    setResults(next);
    setLastSearch({ query: query || "", fieldFilters: fieldFilters || {} });
  };

  // Export URL generator (server-side export)
  const getExportUrl = (source) => {
    const params = new URLSearchParams();
    if (lastSearch.query) params.set("q", lastSearch.query);
    const ff = lastSearch.fieldFilters?.[source];
    if (ff && ff.length) params.set("filters", JSON.stringify(ff));
    params.set("size", "10000"); // server enforces cap
    return `/api/export/${encodeURIComponent(source)}?${params.toString()}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <div className="mx-auto max-w-6xl p-6 sm:p-8">
        <Header />

        <main className="mt-6 rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
          <div className="p-6 sm:p-8 space-y-8">
            <SearchForm onSubmit={handleSearch} />

            <section className="space-y-6">
              {Object.entries(results).length === 0 ? (
                <div className="text-sm text-gray-500">No results yet.</div>
              ) : (
                Object.entries(results).map(([source, rows]) => (
                  <ResultsTable
                    key={source}
                    source={source}
                    rows={rows || []}
                    getExportUrl={getExportUrl}
                  />
                ))
              )}
            </section>
          </div>
        </main>

        <footer className="mt-6 text-xs text-gray-500">
          {new Date().getFullYear()} — UD CEOE Search Tool
        </footer>
      </div>
    </div>
  );
}
