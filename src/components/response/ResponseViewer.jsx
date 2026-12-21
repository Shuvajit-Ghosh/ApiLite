
import { useState } from "react";
import { CheckCircle2, Clock3, Copy, Check, } from "lucide-react";
import JsonEditor from "../ui/JsonEditor";

// const sampleResponse = [
//     {
//         userId: 1,
//         id: 1,
//         title: "sunt aut facere repellat provident occaecati",
//         body: "quia et suscipit suscipit recusandae consequuntur expedita et cum",
//     },
// ];

// Helper function: Format response data
function formatResponseData(data) {
    if (data === null || data === undefined) {
        return "";
    }

    if (typeof data === "string") {
        try {
            return JSON.stringify(JSON.parse(data), null, 2);
        } catch {
            return data;
        }
    }
    return JSON.stringify(data, null, 2);
}

// Helper function: Detect JSON response
function isJsonResponse(data) {
    if (typeof data !== "string") {
        return true;
    }

    try {
        JSON.parse(data);
        return true;
    } catch {
        return false;
    }
}

function ResponseViewer({ response = null }) {
    const [activeTab, setActiveTab] = useState("JSON");
    const [copied, setCopied] = useState(false);

    const data = response?.data ?? null;

    const status = response?.status;
    const duration = response?.durationMs;
    const isSuccess = response?.ok ?? false;

    const formattedJson = response ? formatResponseData(data) : "";

    const responseLanguage = isJsonResponse(data) ? "json" : "text";

    const tabs = ["JSON", "Headers", "Cookies"];

    // Response headers
    const headerEntries = response?.headers
        ? response.headers instanceof Headers
            ? Array.from(response.headers.entries())
            : Object.entries(response.headers)
        : [["content-type", "application/json; charset=utf-8"]];

    // Copy response
    const copyResponse = async () => {
        try {
            await navigator.clipboard.writeText(formattedJson);
            setCopied(true);
        } catch (error) {
            console.error("Unable to copy response:", error);
        }
    };

    return (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

            {/* Response Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/80 px-5 py-4">

                <div className="flex items-center gap-3">
                    <CheckCircle2 size={28} className="text-blue-600" />

                    <h2 className="text-lg font-semibold text-slate-900">
                        Response
                    </h2>
                </div>

                <div className="flex items-center gap-5">

                    {response ? (
                        <span className={`rounded-full px-4 py-2 text-sm font-semibold 
                            ${isSuccess ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                            {status} {response.statusText}
                        </span>
                    ) : (
                        <span className="text-sm text-slate-400">
                            Waiting for response
                        </span>
                    )}

                    <div className="flex items-center gap-2 text-sm text-slate-700">
                        <Clock3 size={19} />
                        {response ? `${duration} ms` : "—"}
                    </div>

                    <button type="button"
                        onClick={copyResponse}
                        disabled={!response}
                        className="rounded-lg p-2 text-slate-600 transition hover:bg-white hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Copy response"
                        title="Copy response JSON">{copied ? <Check size={20} /> : <Copy size={20} />}
                    </button>

                </div>
            </div>

            {/* Response Tabs */}
            <div className="flex gap-6 border-b border-slate-200 px-5">

                {tabs.map((tab) => (
                    <button key={tab} type="button"
                        onClick={() => setActiveTab(tab)}
                        className={`border-b-2 px-2 py-4 text-sm font-medium transition ${activeTab === tab
                            ? "border-blue-600 text-blue-600" : "border-transparent text-slate-600 hover:text-slate-900"}`}>
                        {tab}
                    </button>
                ))}

            </div>

            {/* Response Content */}
            <div className="min-h-72 overflow-x-auto bg-white">

                {!response ? (
                    <div className="flex min-h-72 items-center justify-center text-sm text-slate-400">
                        Send a request to see the response here.
                    </div>
                ) : (
                    <>
                        {/* JSON Tab */}
                        {activeTab === "JSON" && (
                            formattedJson ? (
                                <div className="p-4">
                                    <JsonEditor value={formattedJson} readOnly={true} height="320px" language={responseLanguage} />
                                </div>
                            ) : (
                                <div className="flex min-h-72 items-center justify-center text-sm text-slate-400">
                                    The response body is empty.
                                </div>
                            )
                        )}
                        {/* Headers Tab */}
                        {activeTab === "Headers" && (
                            <div className="space-y-3 p-5">
                                {headerEntries.map(([key, value]) => (
                                    <div key={key}
                                        className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-3 text-sm">
                                        <span className="font-medium text-slate-700">
                                            {key}
                                        </span>

                                        <span className="break-all text-slate-500">
                                            {String(value)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                        {/* Cookies Tab */}
                        {activeTab === "Cookies" && (
                            <div className="p-8 text-center text-sm text-slate-500">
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
