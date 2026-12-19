
import { useState } from "react";
import { ChevronDown, SlidersHorizontal, Layers, FileText, Plus, Trash2, Send, Square } from "lucide-react";

const methods = ["GET", "POST", "PUT", "PATCH", "DELETE"];

const createRow = () => ({
    id: `${Date.now()}-${Math.random()}`,
    key: "",
    value: "",
});

function RequestBuilder({ onSendRequest, onCancelRequest, isLoading = false }) {
    const [method, setMethod] = useState("GET");

    const [url, setUrl] = useState("https://jsonplaceholder.typicode.com/posts");

    const [activeTab, setActiveTab] = useState("Params");

    const [params, setParams] = useState([
        { id: "param-1", key: "limit", value: "5" },
    ]);

    const [headers, setHeaders] = useState([]);

    const [body, setBody] = useState("");

    const tabs = [
        { name: "Params", icon: SlidersHorizontal },
        { name: "Headers", icon: Layers },
        { name: "Body", icon: FileText },
    ];

    const updateRows = (updater) => {
        if (activeTab === "Params") {
            setParams(updater);
        } else {
            setHeaders(updater);
        }
    };

    const addRow = () => {
        updateRows((rows) => [...rows, createRow()]);
    };

    const updateRow = (id, field, value) => {
        updateRows((rows) =>
            rows.map((row) =>
                row.id === id ? { ...row, [field]: value } : row
            )
        );
    };

    const removeRow = (id) => {
        updateRows((rows) => rows.filter((row) => row.id !== id));
    };

    const handleSend = () => {
        onSendRequest?.({ method, url, params, headers, body, });
    };

    const currentRows = activeTab === "Params" ? params : headers;

    return (
        <section className="space-y-5">

            {/* Request URL Bar */}
            <div className="flex flex-col gap-3 lg:flex-row">

                {/* HTTP Method */}
                <div className="relative lg:w-36 shrink-0">
                    <select value={method}
                        onChange={(e) => setMethod(e.target.value)}
                        className="h-16 w-full appearance-none rounded-xl border border-blue-200 bg-blue-50 px-5 pr-10 text-lg font-semibold text-blue-600 outline-none transition focus:border-blue-500">
                        {methods.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>

                    <ChevronDown size={20} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-blue-600" />
                </div>

                {/* URL Input */}
                <input type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Enter request URL..."
                    className="h-16 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-5 text-base text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />

                {/* Send Button */}
                <button type="button"
                    onClick={isLoading ? onCancelRequest : handleSend}
                    disabled={!isLoading && !url.trim()}
                    className={`flex h-16 shrink-0 items-center justify-center gap-3 rounded-xl px-7 font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 
                        ${isLoading ? "bg-red-500 hover:bg-red-600" : "bg-blue-600 hover:bg-blue-700"}`}>
                            
                    {isLoading ? (
                        <>
                            <Square size={18} />
                            Cancel Request
                        </>
                    ) : (
                        <>
                            <Send size={20} />
                            Send Request
                        </>
                    )}
                </button>

            </div>

            {/* Request Tabs */}
            <div className="flex gap-8 border-b border-slate-200 px-2">

                {tabs.map(({ name, icon: Icon }) => (
                    <button key={name}
                        type="button"
                        onClick={() => setActiveTab(name)}
                        className={`flex items-center gap-2 border-b-2 px-2 py-4 text-base font-medium transition 
                            ${activeTab === name ? "border-blue-600 text-blue-600" : "border-transparent text-slate-600 hover:text-slate-900"}`}>
                        <Icon size={20} />
                        {name}
                    </button>
                ))}

            </div>

            {/* Request Configuration Panel */}
            <div className="min-h-48 rounded-xl border border-slate-200 bg-slate-50/80 p-5">

                {activeTab === "Body" ? (
                    <textarea value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder={'{\n  "name": "John"\n}'}
                        className="min-h-40 w-full resize-y rounded-lg border border-slate-200 bg-white p-4 font-mono text-sm text-slate-700 outline-none focus:border-blue-500" />
                ) : (
                    <>
                        {/* Column Labels */}
                        <div className="mb-3 grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_40px] gap-3 px-1">
                            <span className="text-sm font-medium text-slate-700">
                                Key
                            </span>

                            <span className="text-sm font-medium text-slate-700">
                                Value
                            </span>

                            <span />
                        </div>

                        {/* Parameter / Header Rows */}
                        <div className="space-y-3">

                            {currentRows.map((row) => (
                                <div key={row.id}
                                    className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_40px] items-center gap-3">
                                    <input value={row.key}
                                        onChange={(e) => updateRow(row.id, "key", e.target.value)}
                                        placeholder="Enter key"
                                        className="h-12 min-w-0 rounded-lg border border-slate-200 bg-white px-4 text-sm outline-none focus:border-blue-500" />

                                    <input value={row.value}
                                        onChange={(e) => updateRow(row.id, "value", e.target.value)}
                                        placeholder="Enter value"
                                        className="h-12 min-w-0 rounded-lg border border-slate-200 bg-white px-4 text-sm outline-none focus:border-blue-500" />

                                    <button type="button"
                                        onClick={() => removeRow(row.id)}
                                        aria-label="Remove row"
                                        className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-50 hover:text-red-600">
                                        <Trash2 size={19} />
                                    </button>
                                </div>
                            ))}

                        </div>

                        {/* Add Button */}
                        <button type="button"
                            onClick={addRow}
                            className="mt-5 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600">
                            <Plus size={18} />
                            Add {activeTab === "Params" ? "Parameter" : "Header"}
                        </button>
                    </>
                )}

            </div>

        </section>
    );
}

export default RequestBuilder;
