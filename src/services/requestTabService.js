import {
    getAllRequestTabs,
    replaceAllRequestTabs,
} from "../repositories/requestTabRepository";

const DEFAULT_CONFIG = {
    method: "GET",
    url: "https://jsonplaceholder.typicode.com/posts",
    params: [{ id: "param-1", key: "limit", value: "5" }],
    headers: [],
    body: "",
    auth: { type: "none" },
};

const ALLOWED_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const ALLOWED_AUTH_TYPES = ["none", "bearer", "basic"];
const MAX_BODY_LENGTH = 1024 * 1024;
const MAX_TAB_TITLE_LENGTH = 40;

const SENSITIVE_KEY_PATTERN =
    /(^|_)(authorization|proxy_authorization|cookie|set_cookie|api_key|apikey|auth|token|access_token|refresh_token|client_secret|secret|password|passwd|session|jwt)(_|$)/;

function isSensitiveKey(value) {
    const normalized = String(value ?? "")
        .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");

    return SENSITIVE_KEY_PATTERN.test(`_${normalized}_`);
}

function sanitizeQueryString(query) {
    return query
        .split("&")
        .filter((parameter) => {
            const rawKey = parameter.split("=")[0];
            let key = rawKey;

            try {
                key = decodeURIComponent(rawKey.replace(/\+/g, " "));
            } catch {
                // Keep the raw key when it contains malformed URL encoding.
            }

            return !isSensitiveKey(key);
        })
        .join("&");
}

function sanitizeUrl(value = "") {
    // Remove URL-embedded credentials even when the URL is still being edited.
    let url = String(value).replace(
        /(https?:\/\/)[^/\s?#@]+(?::[^/\s?#@]*)?@/i,
        "$1"
    );

    const hashIndex = url.indexOf("#");
    const hash = hashIndex >= 0 ? url.slice(hashIndex) : "";
    const withoutHash = hashIndex >= 0 ? url.slice(0, hashIndex) : url;
    const queryIndex = withoutHash.indexOf("?");

    if (queryIndex < 0) return url;

    const base = withoutHash.slice(0, queryIndex);
    const safeQuery = sanitizeQueryString(withoutHash.slice(queryIndex + 1));

    return `${base}${safeQuery ? `?${safeQuery}` : ""}${hash}`;
}

function sanitizeRows(rows, prefix) {
    if (!Array.isArray(rows)) return [];

    return rows
        .filter((row) => row && typeof row === "object" && !isSensitiveKey(row.key))
        .map((row, index) => ({
            // Older drafts may not have row IDs. Give them stable IDs on restore.
            id:
                typeof row.id === "string" || typeof row.id === "number"
                    ? row.id
                    : `${prefix}-${index + 1}`,
            key: String(row.key ?? ""),
            value: String(row.value ?? ""),
        }));
}

function redactJson(value) {
    if (Array.isArray(value)) return value.map(redactJson);

    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [
                key,
                isSensitiveKey(key) ? "[REDACTED]" : redactJson(item),
            ])
        );
    }

    return value;
}

function sanitizeBody(body = "") {
    if (typeof body !== "string" || !body.trim() || body.length > MAX_BODY_LENGTH) {
        return "";
    }

    try {
        const parsed = JSON.parse(body);

        // A free-form JSON string can contain an unlabelled secret, so omit it.
        if (typeof parsed === "string") return "";

        return JSON.stringify(redactJson(parsed), null, 2);
    } catch {
        // Do not persist incomplete JSON or non-JSON request bodies.
        return "";
    }
}

function sanitizeRequestConfig(config = {}) {
    const data =
        config && typeof config === "object" && !Array.isArray(config)
            ? config
            : {};

    const requestedMethod = String(data.method ?? "GET").toUpperCase();
    const authType = data.auth?.type;

    return {
        method: ALLOWED_METHODS.includes(requestedMethod) ? requestedMethod : "GET",
        url: sanitizeUrl(data.url),
        params: sanitizeRows(data.params, "param"),
        headers: sanitizeRows(data.headers, "header"),
        body: sanitizeBody(data.body),
        // Only the selected auth type is retained. Never store credentials.
        auth: {
            type: ALLOWED_AUTH_TYPES.includes(authType) ? authType : "none",
        },
    };
}

function comparableConfig(config) {
    const safe = sanitizeRequestConfig(config);
    const comparableRows = (rows) =>
        rows.map(({ key, value }) => ({ key, value }));

    return {
        ...safe,
        params: comparableRows(safe.params),
        headers: comparableRows(safe.headers),
    };
}

function configsAreEqual(first, second) {
    return (
        JSON.stringify(comparableConfig(first)) ===
        JSON.stringify(comparableConfig(second))
    );
}

function validStoredRecord(record) {
    return (
        record &&
        typeof record === "object" &&
        typeof record.id === "string" &&
        record.id.trim().length > 0
    );
}

export async function loadRequestWorkspace() {
    const result = await getAllRequestTabs();
    const records = Array.isArray(result) ? result : [];
    const tabs = [];
    const seenIds = new Set();

    for (const record of records) {
        if (!validStoredRecord(record) || seenIds.has(record.id)) continue;
        seenIds.add(record.id);

        const baselineConfig = sanitizeRequestConfig(
            record.baselineConfig ?? record.initialConfig ?? DEFAULT_CONFIG
        );
        const currentConfig = sanitizeRequestConfig(
            record.currentConfig ?? record.initialConfig ?? baselineConfig
        );

        tabs.push({
            id: record.id,
            title:
                typeof record.title === "string" && record.title.trim()
                    ? record.title.trim().slice(0, MAX_TAB_TITLE_LENGTH)
                    : `Request ${tabs.length + 1}`,
            initialConfig: currentConfig,
            baselineConfig,
            currentConfig,
            isDirty: !configsAreEqual(baselineConfig, currentConfig),
        });
    }

    const activeRecord = records.find(
        (record) => record?.isActive && seenIds.has(record.id)
    );

    return {
        tabs,
        activeTabId: activeRecord?.id ?? tabs[0]?.id ?? null,
    };
}

export async function saveRequestWorkspace(tabs, activeTabId) {
    if (!Array.isArray(tabs)) {
        throw new Error("Request tabs must be an array.");
    }

    const seenIds = new Set();
    const safeTabs = tabs.map((tab, index) => {
        if (!tab || typeof tab.id !== "string" || !tab.id.trim()) {
            throw new Error(`Invalid request tab at position ${index + 1}.`);
        }

        if (seenIds.has(tab.id)) {
            throw new Error(`Duplicate request tab ID: ${tab.id}`);
        }
        seenIds.add(tab.id);

        const baselineConfig = sanitizeRequestConfig(
            tab.baselineConfig ?? tab.initialConfig ?? DEFAULT_CONFIG
        );
        const currentConfig = sanitizeRequestConfig(
            tab.currentConfig ?? tab.initialConfig ?? DEFAULT_CONFIG
        );

        return {
            id: tab.id,
            title:
                String(tab.title ?? "").trim().slice(0, MAX_TAB_TITLE_LENGTH) ||
                `Request ${index + 1}`,
            position: index,
            isActive: tab.id === activeTabId,
            baselineConfig,
            currentConfig,
            isDirty: !configsAreEqual(baselineConfig, currentConfig),
            updatedAt: Date.now(),
        };
    });

    // If the active ID is stale, make the first remaining tab active.
    if (safeTabs.length > 0 && !safeTabs.some((tab) => tab.isActive)) {
        safeTabs[0].isActive = true;
    }

    return replaceAllRequestTabs(safeTabs);
}
