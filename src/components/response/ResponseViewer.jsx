import { useEffect, useRef, useState } from "react";
import { Check, CheckCircle2, Clock3, Copy, XCircle } from "lucide-react";

import JsonEditor from "../ui/JsonEditor";

function formatResponseData(data) {
    if (data === undefined) return "";
    if (data === null) return "null";

    if (typeof data === "string") {
        try {
            return JSON.stringify(JSON.parse(data), null, 2);
        } catch {
            return data;
        }
    }

    try {
        return JSON.stringify(data, null, 2) ?? String(data);
    } catch {
        return String(data);
    }
}

function isJsonResponse(data) {
    if (typeof data !== "string") return true;

    try {
        JSON.parse(data);
        return true;
    } catch {
        return false;
    }
}

function getHeaderEntries(headers) {
    if (!headers) return [];
    if (headers instanceof Headers) return Array.from(headers.entries());
    return Object.entries(headers);
}

function ResponseViewer({ response = null }) {
    const [activeTab, setActiveTab] = useState("JSON");
    const [copiedText, setCopiedText] = useState(null);
    const copyTimerRef = useRef(null);

    useEffect(() => {
        const timerRef = copyTimerRef;

        return () => {
            if (timerRef.current !== null) {
                window.clearTimeout(timerRef.current);
                timerRef.current = null;
            }
        };
    }, []);

    const data = response && Object.hasOwn(response, "data")
        ? response.data
        : undefined;
    const formattedBody = response ? formatResponseData(data) : "";
    const isSuccess = response?.ok ?? false;
    const responseHeaders = getHeaderEntries(response?.headers);
    const copied = copiedText !== null && copiedText === formattedBody;
    const responseLanguage = isJsonResponse(data) ? "json" : "text";

    async function copyResponse() {
        if (!response) return;

        try {
            if (!navigator.clipboard?.writeText) {
                throw new Error("Clipboard access is unavailable in this browser.");
            }

            await navigator.clipboard.writeText(formattedBody);
            setCopiedText(formattedBody);

            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }

            copyTimerRef.current = window.setTimeout(() => {
                setCopiedText(null);
                copyTimerRef.current = null;
            }, 1500);
        } catch (error) {
            console.error("Unable to copy response:", error);
        }
    }

    const tabs = ["JSON", "Headers", "Cookies"];

    return (
        <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {/* Stack response status and metadata on phones to avoid horizontal overflow. */}
            <div className="flex flex-col gap-3 bg-slate-50/80 px-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex items-center gap-3">
                    {isSuccess ? (
                        <CheckCircle2 size={24} className="shrink-0 text-emerald-600 sm:size-7" />
                    ) : (
                        <XCircle size={24} className="shrink-0 text-slate-400 sm:size-7" />
                    )}
                    <h2 className="text-lg font-semibold text-slate-900">Response</h2>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                    {response ? (
                        <span
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold sm:text-sm ${isSuccess
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-red-100 text-red-700"
                                }`}
                        >
                            {response.status} {response.statusText}
                        </span>
                    ) : (
                        <span className="text-sm text-slate-400">Waiting for response</span>
                    )}

                    <div className="flex items-center gap-2 text-xs text-slate-700 sm:text-sm">
                        <Clock3 size={17} />
                        {response ? `${response.durationMs} ms` : "—"}
                    </div>

                    <button
                        type="button"
                        onClick={copyResponse}
                        disabled={!response || !formattedBody}
                        className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-white hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 sm:ml-0"
                        aria-label="Copy response body"
                        title="Copy response body"
                    >
                        {copied ? <Check size={18} /> : <Copy size={18} />}
                    </button>
                </div>
            </div>

            <div
                role="tablist"
                aria-label="Response views"
                className="horizontal-scroll-clean flex min-w-0 gap-3 overflow-x-auto border-b border-slate-200 px-3 sm:gap-6 sm:px-5"
            >
                {tabs.map((tab) => (
                    <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === tab}
                        onClick={() => setActiveTab(tab)}
                        className={`min-h-11 shrink-0 border-b-2 px-2 py-3 text-sm font-medium transition ${activeTab === tab
                                ? "border-blue-600 text-blue-600"
                                : "border-transparent text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            <div className="min-h-64 min-w-0 overflow-x-auto bg-white sm:min-h-72">
                {!response ? (
                    <div className="flex min-h-64 items-center justify-center px-4 text-center text-sm text-slate-400 sm:min-h-72">
                        Send a request to see the response here.
                    </div>
                ) : (
                    <>
                        {activeTab === "JSON" && (
                            formattedBody ? (
                                <div className="min-w-0 p-2 sm:p-4">
                                    <JsonEditor
                                        value={formattedBody}
                                        readOnly
                                        height="320px"
                                        language={responseLanguage}
                                    />
                                </div>
                            ) : (
                                <div className="flex min-h-64 items-center justify-center px-4 text-center text-sm text-slate-400 sm:min-h-72">
                                    The response body is empty.
                                </div>
                            )
                        )}

                        {activeTab === "Headers" && (
                            <div className="space-y-3 p-3 sm:p-5">
                                {responseHeaders.length > 0 ? (
                                    responseHeaders.map(([key, value]) => (
                                        <div
                                            key={key}
                                            className="grid min-w-0 grid-cols-1 gap-1 border-b border-slate-100 pb-3 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-4"
                                        >
                                            <span className="break-all font-medium text-slate-700">{key}</span>
                                            <span className="break-all text-slate-500">{String(value)}</span>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-slate-400">No response headers available.</p>
                                )}
                            </div>
                        )}

                        {activeTab === "Cookies" && (
                            <div className="p-5 text-center text-sm text-slate-500 sm:p-8">
                                Cookie details aren't accessible in this browser-based version.
                            </div>
                        )}
                    </>
                )}
            </div>
        </section>
    );
}

export default ResponseViewer;
