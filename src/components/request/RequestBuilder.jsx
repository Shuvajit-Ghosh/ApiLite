import { useEffect, useState } from "react";
import {
    BookmarkPlus,
    ChevronDown,
    FileText,
    Layers,
    Plus,
    Send,
    ShieldCheck,
    SlidersHorizontal,
    Square,
    Trash2,
} from "lucide-react";

import JsonEditor from "../ui/JsonEditor";
import SaveRequestModal from "../collections/SaveRequestModal";
import { LIMITS } from "../../constants/limits";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

function createRow() {
    return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        key: "",
        value: "",
    };
}

const REQUEST_TABS = [
    { name: "Params", icon: SlidersHorizontal },
    { name: "Headers", icon: Layers },
    { name: "Body", icon: FileText },
    { name: "Auth", icon: ShieldCheck },
];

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
    const [url, setUrl] = useState(
        initialConfig?.url ?? "https://jsonplaceholder.typicode.com/posts"
    );
    const [activeTab, setActiveTab] = useState("Params");
    const [params, setParams] = useState(
        initialConfig?.params ?? [{ id: "param-1", key: "limit", value: "5" }]
    );
    const [headers, setHeaders] = useState(initialConfig?.headers ?? []);
    const [body, setBody] = useState(initialConfig?.body ?? "");

    // Credentials stay in component memory and are never sent to workspace autosave.
    const [authType, setAuthType] = useState(initialConfig?.auth?.type ?? "none");
    const [bearerToken, setBearerToken] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);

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

    const isParamsTab = activeTab === "Params";
    const currentRows = isParamsTab ? params : headers;
    const rowLimit = isParamsTab
        ? LIMITS.paramsPerRequest
        : LIMITS.headersPerRequest;
    const rowLabel = isParamsTab ? "parameters" : "headers";

    function updateRows(updater) {
        if (isParamsTab) {
            setParams(updater);
        } else {
            setHeaders(updater);
        }
    }

    function addRow() {
        if (currentRows.length < rowLimit) {
            updateRows((rows) => [...rows, createRow()]);
        }
    }

    function updateRow(id, field, value) {
        updateRows((rows) =>
            rows.map((row) => (row.id === id ? { ...row, [field]: value } : row))
        );
    }

    function removeRow(id) {
        updateRows((rows) => rows.filter((row) => row.id !== id));
    }

    function handleSend() {
        onSendRequest?.({
            method,
            url,
            params,
            headers,
            body,
            auth: {
                type: authType,
                token: bearerToken,
                username,
                password,
            },
        });
    }

    return (
        <section className="min-w-0 space-y-4 sm:space-y-5">
            {/* The request controls wrap into two columns on tablets and stack on phones. */}
            <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-[7rem_minmax(0,1fr)] lg:grid-cols-[8.5rem_minmax(0,1fr)_auto_auto]">
                <div className="relative min-w-0">
                    <label htmlFor={`method-${tabId}`} className="sr-only">
                        HTTP method
                    </label>
                    <select
                        id={`method-${tabId}`}
                        value={method}
                        onChange={(event) => setMethod(event.target.value)}
                        className="h-12 w-full appearance-none rounded-xl border border-blue-200 bg-blue-50 px-4 pr-10 text-base font-semibold text-blue-600 outline-none transition focus:border-blue-500 sm:h-14 lg:h-16"
                    >
                        {METHODS.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                    <ChevronDown
                        size={18}
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-600"
                    />
                </div>

                <label htmlFor={`url-${tabId}`} className="sr-only">
                    Request URL
                </label>
                <input
                    id={`url-${tabId}`}
                    type="url"
                    value={url}
                    onChange={(event) => setUrl(event.target.value)}
                    placeholder="Enter request URL..."
                    className="h-12 min-w-0 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:col-span-1 sm:h-14 sm:text-base lg:h-16"
                />

                <button
                    type="button"
                    onClick={isLoading ? onCancelRequest : handleSend}
                    disabled={!isLoading && !url.trim()}
                    className={`flex h-12 min-w-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 sm:h-14 sm:px-5 lg:h-16 ${isLoading
                            ? "bg-red-500 hover:bg-red-600"
                            : "bg-blue-600 hover:bg-blue-700"
                        }`}
                >
                    {isLoading ? <Square size={17} /> : <Send size={18} />}
                    <span>{isLoading ? "Cancel" : "Send Request"}</span>
                </button>

                <button
                    type="button"
                    onClick={() => setIsSaveModalOpen(true)}
                    disabled={!url.trim() || isLoading}
                    className="flex h-12 min-w-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:h-14 lg:h-16"
                >
                    <BookmarkPlus size={18} />
                    Save
                </button>
            </div>

            {/* Request configuration tabs scroll horizontally on narrow screens. */}
            <div className="flex min-w-0 gap-1 overflow-x-auto border-b border-slate-200 px-1 horizontal-scroll-clean">
                {REQUEST_TABS.map(({ name, icon: Icon }) => (
                    <button
                        key={name}
                        type="button"
                        onClick={() => setActiveTab(name)}
                        aria-pressed={activeTab === name}
                        className={`flex min-h-11 shrink-0 items-center justify-center gap-2 border-b-2 px-3 text-sm font-medium transition sm:px-4 sm:text-base ${activeTab === name
                                ? "border-blue-600 text-blue-600"
                                : "border-transparent text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        <Icon size={17} />
                        {name}
                    </button>
                ))}
            </div>

            <div className="min-h-48 min-w-0 rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:p-5">
                {activeTab === "Auth" ? (
                    <div className="w-full max-w-xl space-y-4 sm:space-y-5">
                        <div>
                            <label
                                htmlFor={`auth-type-${tabId}`}
                                className="mb-2 block text-sm font-medium text-slate-700"
                            >
                                Authentication Type
                            </label>
                            <select
                                id={`auth-type-${tabId}`}
                                value={authType}
                                onChange={(event) => setAuthType(event.target.value)}
                                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 sm:px-4"
                            >
                                <option value="none">No Authentication</option>
                                <option value="bearer">Bearer Token</option>
                                <option value="basic">Basic Authentication</option>
                            </select>
                        </div>

                        {authType === "bearer" && (
                            <div>
                                <label
                                    htmlFor={`bearer-token-${tabId}`}
                                    className="mb-2 block text-sm font-medium text-slate-700"
                                >
                                    Bearer Token
                                </label>
                                <input
                                    id={`bearer-token-${tabId}`}
                                    type="password"
                                    value={bearerToken}
                                    onChange={(event) => setBearerToken(event.target.value)}
                                    placeholder="Enter your bearer token"
                                    autoComplete="off"
                                    className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 sm:px-4"
                                />
                                <p className="mt-2 text-xs text-slate-500">
                                    Your token is sent in the Authorization header and is not saved in tab drafts.
                                </p>
                            </div>
                        )}

                        {authType === "basic" && (
                            <div className="space-y-4">
                                <div>
                                    <label
                                        htmlFor={`basic-user-${tabId}`}
                                        className="mb-2 block text-sm font-medium text-slate-700"
                                    >
                                        Username
                                    </label>
                                    <input
                                        id={`basic-user-${tabId}`}
                                        type="text"
                                        value={username}
                                        onChange={(event) => setUsername(event.target.value)}
                                        placeholder="Enter username"
                                        autoComplete="off"
                                        className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 sm:px-4"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor={`basic-password-${tabId}`}
                                        className="mb-2 block text-sm font-medium text-slate-700"
                                    >
                                        Password
                                    </label>
                                    <input
                                        id={`basic-password-${tabId}`}
                                        type="password"
                                        value={password}
                                        onChange={(event) => setPassword(event.target.value)}
                                        placeholder="Enter password"
                                        autoComplete="new-password"
                                        className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 sm:px-4"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                ) : activeTab === "Body" ? (
                    <div className="min-w-0 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-medium text-slate-700">
                                JSON Request Body
                            </span>
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600">
                                application/json
                            </span>
                        </div>
                        <JsonEditor
                            value={body}
                            onChange={setBody}
                            height="220px"
                            language="json"
                        />
                    </div>
                ) : (
                    <>
                        <div className="mb-3 hidden grid-cols-[minmax(0,1fr)_minmax(0,2fr)_2.75rem] gap-3 px-1 sm:grid">
                            <span className="text-sm font-medium text-slate-700">Key</span>
                            <span className="text-sm font-medium text-slate-700">Value</span>
                            <span />
                        </div>

                        <div className="space-y-3">
                            {currentRows.map((row, index) => (
                                <div
                                    key={row.id}
                                    className="grid min-w-0 grid-cols-1 items-center gap-2 rounded-lg border border-slate-200 bg-white p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_2.75rem] sm:border-0 sm:bg-transparent sm:p-0"
                                >
                                    <label className="min-w-0">
                                        <span className="sr-only">
                                            {isParamsTab ? "Parameter" : "Header"} {index + 1} key
                                        </span>
                                        <input
                                            value={row.key}
                                            onChange={(event) => updateRow(row.id, "key", event.target.value)}
                                            placeholder="Key"
                                            className="h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 sm:px-4"
                                        />
                                    </label>
                                    <label className="min-w-0">
                                        <span className="sr-only">
                                            {isParamsTab ? "Parameter" : "Header"} {index + 1} value
                                        </span>
                                        <input
                                            value={row.value}
                                            onChange={(event) => updateRow(row.id, "value", event.target.value)}
                                            placeholder="Value"
                                            className="h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 sm:px-4"
                                        />
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => removeRow(row.id)}
                                        aria-label={`Remove ${isParamsTab ? "parameter" : "header"} ${index + 1}`}
                                        className="flex h-10 w-10 justify-self-end items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-50 hover:text-red-600 sm:justify-self-auto"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            ))}
                        </div>

                        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <button
                                type="button"
                                onClick={addRow}
                                disabled={currentRows.length >= rowLimit}
                                className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50 sm:justify-start"
                            >
                                <Plus size={17} />
                                Add {isParamsTab ? "Parameter" : "Header"}
                            </button>
                            <span className="text-center text-xs text-slate-500 sm:text-right">
                                {currentRows.length}/{rowLimit} {rowLabel}
                            </span>
                        </div>

                        {currentRows.length >= rowLimit && (
                            <p role="status" className="mt-2 text-xs text-amber-600">
                                Maximum of {rowLimit} {rowLabel} reached for this request.
                            </p>
                        )}
                    </>
                )}
            </div>

            {isSaveModalOpen && (
                <SaveRequestModal
                    isOpen={isSaveModalOpen}
                    onClose={() => setIsSaveModalOpen(false)}
                    collections={collections}
                    onSaveRequest={onSaveRequest}
                    config={{ method, url, params, headers, body }}
                />
            )}
        </section>
    );
}

export default RequestBuilder;
