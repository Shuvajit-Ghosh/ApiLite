import { useState } from "react";
import {
    AlertCircle,
    CheckCircle2,
    Clock3,
    History,
    RotateCcw,
    Search,
    Trash2,
    XCircle,
} from "lucide-react";

const METHOD_COLORS = {
    GET: "bg-emerald-50 text-emerald-700",
    POST: "bg-blue-50 text-blue-700",
    PUT: "bg-orange-50 text-orange-700",
    PATCH: "bg-purple-50 text-purple-700",
    DELETE: "bg-red-50 text-red-700",
};

function formatDate(timestamp) {
    const date = new Date(timestamp);
    return Number.isNaN(date.getTime()) ? "Unknown date" : date.toLocaleString();
}

function HistoryPanel({
    history = [],
    onLoadHistory,
    onDeleteHistory,
    onClearHistory,
}) {
    const [search, setSearch] = useState("");
    const query = search.trim().toLowerCase();

    const filteredHistory = history.filter((item) =>
        [item.url, item.method, item.statusText, item.status]
            .some((value) => String(value ?? "").toLowerCase().includes(query))
    );

    function getOutcomeIcon(item) {
        if (item.outcome === "success") {
            return <CheckCircle2 size={17} className="shrink-0 text-emerald-600" />;
        }
        if (item.outcome === "cancelled") {
            return <XCircle size={17} className="shrink-0 text-slate-500" />;
        }
        return <AlertCircle size={17} className="shrink-0 text-red-500" />;
    }

    function getStatusStyle(item) {
        if (item.outcome === "success") return "bg-emerald-50 text-emerald-700";
        if (item.outcome === "http-error") return "bg-amber-50 text-amber-700";
        if (item.outcome === "cancelled") return "bg-slate-100 text-slate-600";
        return "bg-red-50 text-red-700";
    }

    return (
        <section className="min-w-0 space-y-4 sm:space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="shrink-0 rounded-xl bg-blue-50 p-3 text-blue-600">
                        <History size={24} />
                    </div>
                    <div className="min-w-0">
                        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                            Request History
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            View and manage your previous API requests.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onClearHistory}
                    disabled={history.length === 0}
                    className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                >
                    <Trash2 size={17} />
                    Clear History
                </button>
            </div>

            <div className="relative">
                <Search
                    size={19}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search requests by URL, method, or status..."
                    aria-label="Search request history"
                    className="h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-white pl-12 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
            </div>

            <div className="space-y-3">
                {filteredHistory.length > 0 ? (
                    filteredHistory.map((item) => (
                        <article
                            key={item.id}
                            className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-blue-200 hover:shadow-sm sm:p-4"
                        >
                            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
                                <span
                                    className={`w-fit rounded-md px-3 py-1.5 text-xs font-bold ${METHOD_COLORS[item.method] ?? "bg-slate-100 text-slate-600"}`}
                                >
                                    {item.method}
                                </span>

                                <div className="min-w-0">
                                    <p
                                        className="break-all text-sm font-medium text-slate-800 sm:truncate"
                                        title={item.url}
                                    >
                                        {item.url}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-400">
                                        {formatDate(item.createdAt)}
                                    </p>
                                </div>

                                <div className="flex min-w-0 items-center gap-2 sm:justify-end">
                                    {getOutcomeIcon(item)}
                                    <span
                                        className={`max-w-full wrap-break-word rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(item)}`}
                                    >
                                        {item.status ?? item.statusText ?? "Failed"}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-3 flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center gap-2 text-xs text-slate-500">
                                    <Clock3 size={15} />
                                    {item.durationMs !== null && item.durationMs !== undefined
                                        ? `${item.durationMs} ms`
                                        : "No response time"}
                                </div>

                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => onLoadHistory(item)}
                                        className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 sm:flex-none"
                                    >
                                        <RotateCcw size={15} />
                                        Load Request
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onDeleteHistory(item.id)}
                                        aria-label="Delete history entry"
                                        title="Delete history entry"
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))
                ) : (
                    <div className="flex min-h-60 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white px-5 py-10 text-center sm:min-h-64">
                        <History size={36} className="text-slate-300" />
                        <h3 className="mt-4 font-semibold text-slate-700">
                            {history.length === 0 ? "No request history yet" : "No matching requests"}
                        </h3>
                        <p className="mt-2 text-sm text-slate-400">
                            {history.length === 0
                                ? "Send an API request to see it here."
                                : "Try searching with a different URL, method, or status."}
                        </p>
                    </div>
                )}
            </div>
        </section>
    );
}

export default HistoryPanel;
