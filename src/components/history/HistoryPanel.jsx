
import { useState } from "react";

import {
    History,
    Search,
    Trash2,
    Clock3,
    RotateCcw,
    CheckCircle2,
    AlertCircle,
    XCircle,
} from "lucide-react";

const methodColors = {
    GET: "bg-emerald-50 text-emerald-700",
    POST: "bg-blue-50 text-blue-700",
    PUT: "bg-orange-50 text-orange-700",
    PATCH: "bg-purple-50 text-purple-700",
    DELETE: "bg-red-50 text-red-700",
};

function formatDate(timestamp) {
    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        return "Unknown date";
    }

    return date.toLocaleString();
}

function HistoryPanel({
    history = [],
    onLoadHistory,
    onDeleteHistory,
    onClearHistory,
}) {
    const [search, setSearch] = useState("");

    const filteredHistory = history.filter((item) => {
        const query = search.toLowerCase();

        return (
            item.url?.toLowerCase().includes(query) ||
            item.method?.toLowerCase().includes(query) ||
            item.statusText?.toLowerCase().includes(query)
        );
    });

    function getOutcomeIcon(item) {
        if (item.outcome === "success") {
            return <CheckCircle2 size={17} className="text-emerald-600" />;
        }

        if (item.outcome === "cancelled") {
            return <XCircle size={17} className="text-slate-500" />;
        }

        return <AlertCircle size={17} className="text-red-500" />;
    }

    function getStatusStyle(item) {
        if (item.outcome === "success") {
            return "bg-emerald-50 text-emerald-700";
        }

        if (item.outcome === "http-error") {
            return "bg-amber-50 text-amber-700";
        }

        if (item.outcome === "cancelled") {
            return "bg-slate-100 text-slate-600";
        }

        return "bg-red-50 text-red-700";
    }

    return (
        <section className="space-y-6">

            {/* Page Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">

                <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                        <History size={24} />
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">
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
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <Trash2 size={17} />
                    Clear History
                </button>

            </div>

            {/* Search */}
            <div className="relative">

                <Search
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search requests by URL or method..."
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-12 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

            </div>

            {/* History List */}
            <div className="space-y-3">

                {filteredHistory.length > 0 ? (
                    filteredHistory.map((item) => (
                        <div
                            key={item.id}
                            className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-200 hover:shadow-sm"
                        >

                            <div className="flex flex-wrap items-center gap-3">

                                {/* Method */}
                                <span
                                    className={`rounded-md px-3 py-1.5 text-xs font-bold ${methodColors[item.method] ?? "bg-slate-100 text-slate-600"}`}
                                >
                                    {item.method}
                                </span>

                                {/* URL and Date */}
                                <div className="min-w-0 flex-1">

                                    <p
                                        className="truncate text-sm font-medium text-slate-800"
                                        title={item.url}
                                    >
                                        {item.url}
                                    </p>

                                    <p className="mt-1 text-xs text-slate-400">
                                        {formatDate(item.createdAt)}
                                    </p>

                                </div>

                                {/* Status */}
                                <div className="flex items-center gap-2">
                                    {getOutcomeIcon(item)}

                                    <span
                                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(item)}`}
                                    >
                                        {item.status ?? item.statusText ?? "Failed"}
                                    </span>
                                </div>

                            </div>

                            {/* Bottom Actions */}
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">

                                <div className="flex items-center gap-2 text-xs text-slate-500">
                                    <Clock3 size={15} />

                                    {item.durationMs !== null &&
                                        item.durationMs !== undefined
                                        ? `${item.durationMs} ms`
                                        : "No response time"}
                                </div>

                                <div className="flex items-center gap-2">

                                    <button
                                        type="button"
                                        onClick={() => onLoadHistory(item)}
                                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50"
                                    >
                                        <RotateCcw size={15} />
                                        Load Request
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => onDeleteHistory(item.id)}
                                        aria-label="Delete history entry"
                                        title="Delete history entry"
                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                                    >
                                        <Trash2 size={16} />
                                    </button>

                                </div>

                            </div>

                        </div>
                    ))
                ) : (
                    <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white px-5 text-center">

                        <History size={36} className="text-slate-300" />

                        <h3 className="mt-4 font-semibold text-slate-700">
                            {history.length === 0
                                ? "No request history yet"
                                : "No matching requests"}
                        </h3>

                        <p className="mt-2 text-sm text-slate-400">
                            {history.length === 0
                                ? "Send an API request to see it here."
                                : "Try searching with a different URL or method."}
                        </p>

                    </div>
                )}

            </div>

        </section>
    );
}

export default HistoryPanel;
