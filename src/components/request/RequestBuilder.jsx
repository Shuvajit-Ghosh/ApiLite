
import { useEffect, useState } from "react";
import { ChevronDown, SlidersHorizontal, Layers, FileText, Plus, Trash2, Send, Square, ShieldCheck, BookmarkPlus, } from "lucide-react";
import JsonEditor from "../ui/JsonEditor";
import SaveRequestModal from "../collections/SaveRequestModal";
import { LIMITS } from "../../constants/limits";

const methods = ["GET", "POST", "PUT", "PATCH", "DELETE"];

const createRow = () => ({
    id: `${Date.now()}-${Math.random()}`,
    key: "",
    value: "",
});

function RequestBuilder({
    onSendRequest,
    onCancelRequest,
    isLoading = false,
    collections = [],
    onSaveRequest,
    initialConfig = null,
    tabId,
    onConfigChange,
}) {

    const [method, setMethod] = useState(initialConfig?.method ?? "GET");
    const [url, setUrl] = useState(initialConfig?.url ?? "https://jsonplaceholder.typicode.com/posts");
    const [activeTab, setActiveTab] = useState("Params");

    const [params, setParams] = useState(initialConfig?.params ?? [{ id: "param-1", key: "limit", value: "5" },]);

    const [headers, setHeaders] = useState(initialConfig?.headers ?? []);
    const [body, setBody] = useState(initialConfig?.body ?? "");

    // Authentication Support
    const [authType, setAuthType] = useState(initialConfig?.auth?.type ?? "none");
    const [bearerToken, setBearerToken] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);

    // Report only non-secret request settings to the workspace autosave layer.
    useEffect(() => {
        onConfigChange?.(tabId, {
            method,
            url,
            params,
            headers,
            body,
            auth: { type: authType },
        });
    }, [tabId, method, url, params, headers, body, authType, onConfigChange]);

    const tabs = [
        { name: "Params", icon: SlidersHorizontal },
        { name: "Headers", icon: Layers },
        { name: "Body", icon: FileText },
        { name: "Auth", icon: ShieldCheck },
    ];

    const updateRows = (updater) => {
        if (activeTab === "Params") {
            setParams(updater);
        } else {
            setHeaders(updater);
        }
    };

    const currentRows = activeTab === "Params" ? params : headers;
    const rowLimit = activeTab === "Params"
        ? LIMITS.paramsPerRequest
        : LIMITS.headersPerRequest;
    const rowType = activeTab === "Params" ? "query parameters" : "headers";

    function addRow() {
        if (currentRows.length >= rowLimit) return;
        updateRows((rows) => [...rows, createRow()]);
    }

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
        onSendRequest?.({
            method, url, params, headers, body, auth: {
                type: authType,
                token: bearerToken,
                username,
                password,
            },
        });
    };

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

                <button type="button"
                    onClick={() => setIsSaveModalOpen(true)}
                    disabled={!url.trim() || isLoading}
                    className="flex h-16 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50" >
                    <BookmarkPlus size={19} />
                    Save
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

                {activeTab === "Auth" ? (
                    <div className="max-w-xl space-y-5">

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Authentication Type
                            </label>

                            <select value={authType}
                                onChange={(e) => setAuthType(e.target.value)}
                                className="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm outline-none focus:border-blue-500">
                                <option value="none">No Authentication</option>
                                <option value="bearer">Bearer Token</option>
                                <option value="basic">Basic Authentication</option>
                            </select>
                        </div>

                        {authType === "bearer" && (
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">
                                    Bearer Token
                                </label>

                                <input type="password"
                                    value={bearerToken}
                                    onChange={(e) => setBearerToken(e.target.value)}
                                    placeholder="Enter your bearer token"
                                    autoComplete="off"
                                    className="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm outline-none focus:border-blue-500" />

                                <p className="mt-2 text-xs text-slate-500">
                                    Your token will be sent in the Authorization header.
                                </p>
                            </div>
                        )}

                        {authType === "basic" && (
                            <div className="space-y-4">

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        Username
                                    </label>

                                    <input type="text"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        placeholder="Enter username"
                                        autoComplete="off"
                                        className="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        Password
                                    </label>

                                    <input type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Enter password"
                                        autoComplete="new-password"
                                        className="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm outline-none focus:border-blue-500"
                                    />
                                </div>

                            </div>
                        )}

                    </div>

                ) : activeTab === "Body" ? (
                    <div className="space-y-3">

                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-slate-700">
                                JSON Request Body
                            </span>

                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600">
                                application/json
                            </span>
                        </div>

                        <JsonEditor value={body} onChange={setBody} height="220px" language="json" />

                    </div>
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

                        {/* Keep request configuration rows within a practical limit. */}
                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                            <button
                                type="button"
                                onClick={addRow}
                                disabled={currentRows.length >= rowLimit}
                                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Plus size={18} />
                                Add {activeTab === "Params" ? "Parameter" : "Header"}
                            </button>

                            <span className="text-xs text-slate-500">
                                {currentRows.length}/{rowLimit} {rowType}
                            </span>
                        </div>

                        {currentRows.length >= rowLimit && (
                            <p role="status" className="mt-2 text-xs text-amber-600">
                                Maximum of {rowLimit} {rowType} reached for this request.
                            </p>
                        )}
                    </>
                )}

            </div>

            {isSaveModalOpen && (
                <SaveRequestModal isOpen={isSaveModalOpen} onClose={() => setIsSaveModalOpen(false)}
                    collections={collections}
                    onSaveRequest={onSaveRequest}
                    config={{
                        method,
                        url,
                        params,
                        headers,
                        body,
                    }} />
            )}

        </section>
    );
}

export default RequestBuilder;
