// src/components/SearchForm.jsx
import React, { useState } from "react";


/**
 * SearchForm.jsx
 *
 * Multi-database search form with per-database filter builders.
 *
 * Features:
 * - Multi-select database querying (none selected by default)
 * - Free-text search input
 * - Per-database structured filter builder
 * - Type-aware operators (text, number, date)
 * - Search button disabled until at least one database is selected
 *
 * Behavior:
 * - User must select one or more databases before searching
 * - Filters are scoped to individual databases
 * - Empty filters are automatically excluded from submission
 *
 * Props:
 * @param {Function} onSubmit - Callback fired when search is submitted
 *   Receives:
 *     {
 *       query: string,
 *       sources: string[],
 *       fieldFilters: {
 *         [databaseName]: Array<{
 *           field: string,
 *           op: string,
 *           value: string|number,
 *           value2?: string|number
 *         }>
 *       }
 *     }
 *
 * @param {Object} [dbFields] - Optional override for database field definitions
 * @param {string[]} [databases] - Optional override for database list
 */


// Searchable databases
const DEFAULT_DATABASES = [
  "AAIR_Macr",
  "ABMC",
  "Accident Report.com",
  "DPAA Missing",
  "USAAF Aircraft",
  "USAAF Personnel",
  "USN/USCG/USMC",
];

// Field definitions per database
const DEFAULT_DB_FIELDS = {
  AAIR_Macr: [
    { name: "result", type: "text" },
    { name: "id", type: "text" },
    { name: "macr", type: "text" },
    { name: "number", type: "text" },
    { name: "date", type: "date" },
    { name: "type", type: "text" },
    { name: "serial", type: "text" },
    { name: "aair_group", type: "text" },
    { name: "squadron", type: "text" },
    { name: "pilot", type: "text" },
  ],
  ABMC: [
    { name: "result", type: "text" },
    { name: "id", type: "text" },
    { name: "last_name", type: "text" },
    { name: "first_name", type: "text" },
    { name: "middle_name", type: "text" },
    { name: "suffix", type: "text" },
    { name: "rank", type: "text" },
    { name: "service_number", type: "text" },
    { name: "unit", type: "text" },
    { name: "entry_state", type: "text" },
    { name: "death_date", type: "date" },
    { name: "plot", type: "text" },
    { name: "row", type: "text" },
    { name: "grave", type: "text" },
    { name: "court", type: "text" },
    { name: "wall", type: "text" },
    { name: "crypt", type: "text" },
    { name: "memorialized_location", type: "text" },
    { name: "cemetery", type: "text" },
    { name: "awards", type: "text" },
    { name: "services", type: "text" },
    { name: "war", type: "text" },
    { name: "notes", type: "text" },
  ],
  "Accident Report.com": [
    { name: "result", type: "text" },
    { name: "id", type: "text" },
    { name: "macr", type: "text" },
    { name: "date", type: "date" },
    { name: "pilot", type: "text" },
    { name: "type", type: "text" },
    { name: "serial", type: "text" },
    { name: "location", type: "text" },
    { name: "unit", type: "text" },
  ],
  "DPAA Missing": [
    { name: "result", type: "text" },
    { name: "id", type: "text" },
    { name: "name", type: "text" },
    { name: "rank", type: "text" },
    { name: "serial", type: "text" },
    { name: "loss_date", type: "date" },
    { name: "unit", type: "text" },
    { name: "home_state", type: "text" },
    { name: "loss_location", type: "text" },
    { name: "service", type: "text" },
  ],
  "USAAF Aircraft": [
    { name: "result", type: "text" },
    { name: "id", type: "text" },
    { name: "year", type: "number" },
    { name: "serial", type: "text" },
    { name: "macr", type: "text" },
    { name: "notes", type: "text" },
    { name: "type", type: "text" },
  ],
  "USAAF Personnel": [
    { name: "result", type: "text" },
    { name: "id", type: "text" },
    { name: "asn", type: "text" },
    { name: "firstname", type: "text" },
    { name: "lastname", type: "text" },
    { name: "rank", type: "text" },
    { name: "state", type: "text" },
    { name: "date", type: "date" },
    { name: "details", type: "text" },
  ],
  "USN/USCG/USMC": [
    { name: "result", type: "text" },
    { name: "id", type: "text" },
    { name: "date", type: "date" },
    { name: "type", type: "text" },
    { name: "buno", type: "text" },
    { name: "squadron", type: "text" },
    { name: "from", type: "text" },
    { name: "down", type: "text" },
    { name: "area", type: "text" },
    { name: "pilot", type: "text" },
    { name: "fate", type: "text" },
  ],
};


/**
 * Returns operator options based on field type.
 *
 * @param {"text"|"date"|"number"} type
 * @returns {Array<{value: string, label: string}>}
 *
 * Operator behavior:
 * - text: exact, contains, starts with, ends with
 * - date: on, before, after, between
 * - number: exact, greater than, less than, between
 */
function getOperatorOptions(type) {
  if (type === "date") {
    return [
      { value: "on", label: "On" },
      { value: "before", label: "Before" },
      { value: "after", label: "After" },
      { value: "between", label: "Between" },
    ];
  }
  if (type === "number") {
    return [
      { value: "eq", label: "Exact" },
      { value: "gt", label: "Greater than" },
      { value: "lt", label: "Less than" },
      { value: "between", label: "Between" },
    ];
  }
  return [
    { value: "eq", label: "Exact" },
    { value: "contains", label: "Contains" },
    { value: "starts", label: "Starts with" },
    { value: "ends", label: "Ends with" },
  ];
}


/**
 * SearchForm Component
 *
 * Manages:
 * - Search queries
 * - Selected databases
 * - Per-database filter state
 * - Filter builder UI state
 *
 * Internal State:
 * @state query - Global search string
 * @state selectedDbs - Array of selected database names
 * @state filters - Active filters grouped by database
 * @state builderState - Temporary filter builder state per database
 *
 * Submission:
 * - Disabled if no databases selected
 * - Filters with empty values are excluded
 * - Calls onSubmit with structured payload
 */
export default function SearchForm({
  onSubmit,
  dbFields = DEFAULT_DB_FIELDS,
  databases = DEFAULT_DATABASES,
}) {
  const [query, setQuery] = useState("");
  // now default: none selected
  const [selectedDbs, setSelectedDbs] = useState([]);
  const [filters, setFilters] = useState({});
  const [builderState, setBuilderState] = useState(() => {
    const s = {};
    for (const d of databases) {
      const fields = dbFields[d] || [];
      s[d] = {
        field: fields[0]?.name || "",
        type: fields[0]?.type || "text",
        op: getOperatorOptions(fields[0]?.type || "text")[0].value,
        value: "",
        value2: "",
      };
    }
    return s;
  });

  const canSearch = selectedDbs.length > 0;

  const toggleDb = (name) => {
    setSelectedDbs((prev) => {
      if (prev.includes(name)) {
        setFilters((f) => {
          const copy = { ...f };
          delete copy[name];
          return copy;
        });
        return prev.filter((x) => x !== name);
      }
      setFilters((f) => (f[name] ? f : { ...f, [name]: [] }));
      return [...prev, name];
    });
  };

  const handleBuilderChange = (db, changes) =>
    setBuilderState((s) => ({ ...s, [db]: { ...s[db], ...changes } }));

  const addFilter = (db) => {
    const b = builderState[db];
    if (!b || !b.field || !b.op) return;
    if (b.op === "between") {
      if (!b.value || !b.value2) return;
    } else {
      if (!b.value) return;
    }
    const newFilter = { field: b.field, op: b.op, value: b.value };
    if (b.op === "between") newFilter.value2 = b.value2;
    setFilters((prev) => {
      const arr = prev[db] ? [...prev[db], newFilter] : [newFilter];
      return { ...prev, [db]: arr };
    });
    setBuilderState((s) => ({ ...s, [db]: { ...s[db], value: "", value2: "" } }));
  };

  const removeFilter = (db, idx) => {
    setFilters((prev) => {
      const arr = (prev[db] || []).filter((_, i) => i !== idx);
      return { ...prev, [db]: arr };
    });
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!selectedDbs.length) {
      // nothing selected, don't fire search
      return;
    }
    const sources = selectedDbs;
    const cleaned = {};
    for (const k of Object.keys(filters)) {
      if (filters[k] && filters[k].length) cleaned[k] = filters[k];
    }
    onSubmit?.({ query, sources, fieldFilters: cleaned });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* search row: button to the right of the input */}
      <div className="flex gap-3 items-center">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Names, serials, MACR, units..."
          className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-white"
        />
        <button
          type="submit"
          disabled={!canSearch}
          className={
            "inline-flex border border-gray-300 items-center px-4 py-2 text-sm font-medium rounded-lg shadow-sm transition-colors " +
            (canSearch
              ? "bg-primary hover:bg-blue-600"
              : "bg-gray-300 text-gray-500 cursor-not-allowed")
          }
        >
          Search
        </button>
      </div>

      {!canSearch && (
        <div className="text-xs text-blue-700 bg-blue-50 border border-blue-100 rounded-md px-3 py-2">
          Select database(s) to query to begin searching.
        </div>
      )}

      {/* databases + filters */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm font-medium text-gray-800">Databases</div>
          <div className="text-xs text-gray-500">Choose one or more to query</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-auto pr-1">
          {databases.map((db) => {
            const id = `db-${db.replace(/\s+/g, "-")}`;
            const isSelected = selectedDbs.includes(db);
            return (
              <label
                key={db}
                htmlFor={id}
                className={
                  "inline-flex items-center text-sm rounded-md px-2 py-1 border transition-colors " +
                  (isSelected
                    ? "bg-blue-50 border-blue-300 text-blue-800"
                    : "border-gray-200 text-gray-800 hover:bg-gray-50")
                }
              >
                <input
                  id={id}
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleDb(db)}
                  className="mr-2 w-4 h-4 text-primary border-gray-300 rounded"
                />
                <span>{db}</span>
              </label>
            );
          })}
        </div>

        <div className="mt-4 space-y-4">
          {selectedDbs.length === 0 ? (
            <div className="text-xs text-gray-500">
              Select one or more databases above to add filters.
            </div>
          ) : (
            selectedDbs.map((db) => {
              const fields = dbFields[db] || [];
              const state = builderState[db] || {};
              const ops = getOperatorOptions(state.type || (fields[0]?.type || "text"));

              return (
                <div
                  key={db}
                  className="bg-gray-50 border border-gray-100 rounded-md p-3"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm font-semibold text-gray-800">{db}</div>
                    {/* removed "filters for this database only" text */}
                  </div>

                  <div className="flex gap-2 items-center flex-wrap">
                    <select
                      value={state.field}
                      onChange={(e) => {
                        const fld = fields.find((f) => f.name === e.target.value);
                        const t = fld?.type || "text";
                        handleBuilderChange(db, {
                          field: e.target.value,
                          type: t,
                          op: getOperatorOptions(t)[0].value,
                          value: "",
                          value2: "",
                        });
                      }}
                      className="border border-gray-200 rounded px-2 py-1 text-sm bg-white"
                    >
                      {fields.map((f) => (
                        <option key={f.name} value={f.name}>
                          {f.name} ({f.type})
                        </option>
                      ))}
                    </select>

                    <select
                      value={state.op}
                      onChange={(e) =>
                        handleBuilderChange(db, { op: e.target.value })
                      }
                      className="border border-gray-200 rounded px-2 py-1 text-sm bg-white"
                    >
                      {ops.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>

                    {/* value inputs */}
                    {state.type === "date" && state.op === "between" ? (
                      <>
                        <input
                          type="date"
                          value={state.value || ""}
                          onChange={(e) =>
                            handleBuilderChange(db, { value: e.target.value })
                          }
                          className="border border-gray-200 rounded px-2 py-1 text-sm bg-white"
                        />
                        <input
                          type="date"
                          value={state.value2 || ""}
                          onChange={(e) =>
                            handleBuilderChange(db, { value2: e.target.value })
                          }
                          className="border border-gray-200 rounded px-2 py-1 text-sm bg-white"
                        />
                      </>
                    ) : state.type === "date" ? (
                      <input
                        type="date"
                        value={state.value || ""}
                        onChange={(e) =>
                          handleBuilderChange(db, { value: e.target.value })
                        }
                        className="border border-gray-200 rounded px-2 py-1 text-sm bg-white"
                      />
                    ) : state.type === "number" && state.op === "between" ? (
                      <>
                        <input
                          type="number"
                          value={state.value || ""}
                          onChange={(e) =>
                            handleBuilderChange(db, { value: e.target.value })
                          }
                          className="border border-gray-200 rounded px-2 py-1 text-sm bg-white"
                        />
                        <input
                          type="number"
                          value={state.value2 || ""}
                          onChange={(e) =>
                            handleBuilderChange(db, { value2: e.target.value })
                          }
                          className="border border-gray-200 rounded px-2 py-1 text-sm bg-white"
                        />
                      </>
                    ) : state.type === "number" ? (
                      <input
                        type="number"
                        value={state.value || ""}
                        onChange={(e) =>
                          handleBuilderChange(db, { value: e.target.value })
                        }
                        className="border border-gray-200 rounded px-2 py-1 text-sm bg-white"
                      />
                    ) : (
                      <input
                        type="text"
                        value={state.value || ""}
                        onChange={(e) =>
                          handleBuilderChange(db, { value: e.target.value })
                        }
                        placeholder="Value"
                        className="border border-gray-200 rounded px-2 py-1 text-sm bg-white"
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => addFilter(db)}
                      className="inline-flex items-center px-3 py-1 bg-primary text-white text-sm rounded-md hover:bg-blue-600"
                    >
                      Add
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {(filters[db] || []).length === 0 ? (
                      <div className="text-xs text-gray-500">No filters</div>
                    ) : (
                      (filters[db] || []).map((f, i) => (
                        <div
                          key={i}
                          className="inline-flex items-center bg-white px-2 py-1 rounded text-xs border border-gray-200"
                        >
                          <div className="mr-2">
                            <strong className="mr-1">{f.field}</strong>
                            <span className="text-gray-600">[{f.op}]</span>
                            <span className="mx-1">=</span>
                            <span className="text-gray-800">
                              {String(f.value)}
                              {f.value2 ? ` — ${String(f.value2)}` : ""}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFilter(db, i)}
                            className="text-xs text-gray-500 hover:text-gray-800 ml-2"
                          >
                            &times;
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </form>
  );
}
