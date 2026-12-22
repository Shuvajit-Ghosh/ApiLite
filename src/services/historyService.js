
import {
    getAllHistory,
    createHistoryEntry,
    deleteHistoryEntry,
    clearAllHistory,
} from "../repositories/historyRepository";

const SENSITIVE_KEYS = /authorization|token|secret|password|passwd|session|jwt|api[_-]?key|cookie/i;

// Remove sensitive query parameters from URLs
function sanitizeUrl(url) {
    try {
        const parsedUrl = new URL(url);

        parsedUrl.username = "";
        parsedUrl.password = "";

        for (const key of [...parsedUrl.searchParams.keys()]) {
            if (SENSITIVE_KEYS.test(key)) {
                parsedUrl.searchParams.delete(key);
            }
        }

        return parsedUrl.toString();
    } catch {
        return String(url ?? "");
    }
}

// Remove sensitive headers and parameters
function sanitizeRows(rows = []) {
    if (!Array.isArray(rows)) return [];

    return rows
        .filter(({ key }) => (
            typeof key === "string" &&
            !SENSITIVE_KEYS.test(key.trim())
        ))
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
