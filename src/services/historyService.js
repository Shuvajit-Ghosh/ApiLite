
import {
    getAllHistory,
    createHistoryEntry,
    deleteHistoryEntry,
    clearAllHistory,
} from "../repositories/historyRepository";

const SENSITIVE_KEYS = /authorization|token|secret|password|passwd|session|jwt|api[_-]?key|cookie/i;

// Strip secrets even when the URL is incomplete or invalid.
function sanitizeUrl(value) {
    let url = String(value ?? "").replace(
        /(https?:\/\/)[^/\s?#@]+(?::[^/\s?#@]*)?@/i,
        "$1"
    );

    const hashIndex = url.indexOf("#");
    const hash = hashIndex >= 0 ? url.slice(hashIndex) : "";
    const withoutHash = hashIndex >= 0 ? url.slice(0, hashIndex) : url;
    const queryIndex = withoutHash.indexOf("?");

    if (queryIndex < 0) return url;

    const base = withoutHash.slice(0, queryIndex);
    const safeQuery = withoutHash
        .slice(queryIndex + 1)
        .split("&")
        .filter((parameter) => {
            const rawKey = parameter.split("=")[0];
            let key = rawKey;

            try {
                key = decodeURIComponent(rawKey.replace(/\+/g, " "));
            } catch {
                // Retain the raw key if URL encoding is malformed.
            }

            return !SENSITIVE_KEYS.test(key);
        })
        .join("&");

    return `${base}${safeQuery ? `?${safeQuery}` : ""}${hash}`;
}

// Remove sensitive headers and parameters.
function sanitizeRows(rows = []) {
    if (!Array.isArray(rows)) return [];

    return rows
        .filter((row) =>
            row &&
            typeof row.key === "string" &&
            !SENSITIVE_KEYS.test(row.key.trim())
        )
        .map(({ key, value }) => ({
            key,
            value: String(value ?? ""),
        }));
}

// Redact commonly named secrets inside JSON bodies
function redactSecrets(value) {
    if (Array.isArray(value)) {
        return value.map(redactSecrets);
    }

    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [
                key,
                SENSITIVE_KEYS.test(key)
                    ? "[REDACTED]"
                    : redactSecrets(item),
            ])
        );
    }

    return value;
}

// Sanitize request body
function sanitizeBody(body) {
    if (typeof body !== "string" || !body.trim()) {
        return body ?? "";
    }

    try {
        const parsedBody = JSON.parse(body);

        // A top-level JSON string has no field name we can safely redact.
        if (typeof parsedBody === "string") {
            return "[Non-JSON body not saved]";
        }

        return JSON.stringify(
            redactSecrets(parsedBody),
            null,
            2
        );
    } catch {
        // Non-JSON bodies are retained as entered.
        return "[Non-JSON body not saved]";
    }
}

// Record a request
export async function recordRequestHistory({
    config,
    response = null,
    error = null,
}) {
    const requestData = {
        method: String(config?.method ?? "GET"),
        url: sanitizeUrl(config?.url),

        params: sanitizeRows(config?.params),
        headers: sanitizeRows(config?.headers),
        body: sanitizeBody(config?.body),

        status: response?.status ?? null,
        statusText:
            response?.statusText ??
            (error?.name === "AbortError"
                ? "Cancelled"
                : "Network Error"),

        ok: response?.ok ?? false,
        durationMs: response?.durationMs ?? null,

        outcome: response
            ? response.ok
                ? "success"
                : "http-error"
            : error?.name === "AbortError"
                ? "cancelled"
                : "network-error",

        errorMessage: error?.message ?? null,

        createdAt: Date.now(),
    };

    return await createHistoryEntry(requestData);
}

// Retrieve history
export async function getRequestHistory(limit = 100) {
    return await getAllHistory(limit);
}

// Delete one entry
export async function removeHistoryEntry(id) {
    return await deleteHistoryEntry(id);
}

// Clear all entries
export async function clearRequestHistory() {
    return await clearAllHistory();
}
