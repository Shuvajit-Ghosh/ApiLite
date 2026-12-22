import {
    getCollection,
    createCollection,
    deleteCollection,
} from "./collectionService";

import {
    getCollectionRequests,
    saveRequest,
} from "./savedRequestService";
import { LIMITS } from "../constants/limits";

const MAX_IMPORT_FILE_SIZE = 5 * 1024 * 1024;
const MAX_IMPORTED_REQUESTS = LIMITS.savedRequestsPerCollection;
const MAX_BODY_LENGTH = 1024 * 1024;

const ALLOWED_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

const SENSITIVE_KEY_PATTERN =
    /(^|_)(authorization|proxy_authorization|cookie|set_cookie|api_key|apikey|auth|token|access_token|refresh_token|client_secret|secret|password|passwd|session|jwt)(_|$)/;

function isSensitiveKey(key) {
    const normalized = String(key ?? "")
        .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");

    return SENSITIVE_KEY_PATTERN.test(`_${normalized}_`);
}

function sanitizeRows(rows = []) {
    if (!Array.isArray(rows)) {
        return [];
    }

    return rows
        .filter((row) => row && !isSensitiveKey(row.key))
        .map((row) => ({
            ...(row.id ? { id: row.id } : {}),
            key: String(row.key ?? ""),
            value: String(row.value ?? ""),
        }));
}

function sanitizeUrl(value) {
    let url;

    try {
        url = new URL(value);
    } catch {
        throw new Error("A request contains an invalid URL.");
    }

    if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Only HTTP and HTTPS URLs can be imported or exported.");
    }

    // Never include URL-embedded credentials in an export.
    url.username = "";
    url.password = "";

    for (const key of [...url.searchParams.keys()]) {
        if (isSensitiveKey(key)) {
            url.searchParams.delete(key);
        }
    }

    return url.toString();
}

function sanitizeJsonValue(value) {
    if (Array.isArray(value)) {
        return value.map(sanitizeJsonValue);
    }

    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [
                key,
                isSensitiveKey(key)
                    ? "[REDACTED]"
                    : sanitizeJsonValue(item),
            ])
        );
    }

    return value;
}

function sanitizeExportBody(body) {
    if (typeof body !== "string" || !body.trim()) {
        return { body: "", bodyOmitted: false };
    }

    try {
        const parsed = JSON.parse(body);

        // Non-object JSON string bodies may contain arbitrary secrets.
        if (typeof parsed === "string" && parsed.trim()) {
            return { body: "", bodyOmitted: true };
        }

        return {
            body: JSON.stringify(sanitizeJsonValue(parsed), null, 2),
            bodyOmitted: false,
        };
    } catch {
        // Do not export form-data, text, or invalid JSON bodies.
        return { body: "", bodyOmitted: true };
    }
}

function createImportedRowId(index) {
    return `import-${Date.now()}-${index}-${Math.random()
        .toString(36)
        .slice(2)}`;
}

function validateImportRows(rows, fieldName) {
    if (rows === undefined) {
        return [];
    }

    const rowLimit = fieldName === "parameters"
        ? LIMITS.paramsPerRequest
        : LIMITS.headersPerRequest;

    if (!Array.isArray(rows) || rows.length > rowLimit) {
        throw new Error(
            `${fieldName} cannot contain more than ${rowLimit} rows.`
        );
    }

    return rows.map((row, index) => {
        if (
            !row ||
            typeof row !== "object" ||
            Array.isArray(row) ||
            typeof row.key !== "string" ||
            typeof row.value !== "string" ||
            row.key.length > 1024 ||
            row.value.length > 8192
        ) {
            throw new Error(`Invalid ${fieldName} entry.`);
        }

        return {
            id: createImportedRowId(index),
            key: row.key,
            value: row.value,
        };
    });
}

function validateImportedBody(body, bodyOmitted) {
    if (bodyOmitted !== undefined && typeof bodyOmitted !== "boolean") {
        throw new Error("Invalid bodyOmitted value in imported request.");
    }

    // ApiLite exports non-JSON bodies as omitted instead of storing their content.
    if (bodyOmitted === true || body.trim() === "") {
        return "";
    }

    let parsedBody;

    try {
        parsedBody = JSON.parse(body);
    } catch {
        throw new Error("Imported request body must contain valid JSON.");
    }

    return JSON.stringify(sanitizeJsonValue(parsedBody), null, 2);
}

function validateImportedRequest(request, index) {
    const label = `Request ${index + 1}`;

    if (!request || typeof request !== "object" || Array.isArray(request)) {
        throw new Error(`${label} is invalid.`);
    }

    if (
        typeof request.name !== "string" ||
        !request.name.trim() ||
        request.name.trim().length > 60
    ) {
        throw new Error(`${label} has an invalid name.`);
    }

    if (typeof request.method !== "string") {
        throw new Error(`${label} has an invalid HTTP method.`);
    }

    const method = request.method.toUpperCase();

    if (!ALLOWED_METHODS.includes(method)) {
        throw new Error(`${label} has an unsupported HTTP method.`);
    }

    if (
        typeof request.url !== "string" ||
        !request.url.trim() ||
        request.url.length > 2048
    ) {
        throw new Error(`${label} has an invalid URL.`);
    }

    if (
        typeof request.body !== "string" ||
        request.body.length > MAX_BODY_LENGTH
    ) {
        throw new Error(`${label} has an invalid request body.`);
    }

    return {
        name: request.name.trim(),
        method,
        url: sanitizeUrl(request.url.trim()),
        params: sanitizeRows(
            validateImportRows(request.params, "parameters")
        ),
        headers: sanitizeRows(
            validateImportRows(request.headers, "headers")
        ),
        body: validateImportedBody(request.body, request.bodyOmitted),
    };
}

function validateImportData(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Invalid JSON collection file.");
    }

    if (data.app !== "ApiLite" || data.formatVersion !== 1) {
        throw new Error("Unsupported collection format or version.");
    }

    const collection = data.collection;

    if (
        !collection ||
        typeof collection !== "object" ||
        Array.isArray(collection) ||
        typeof collection.name !== "string" ||
        !collection.name.trim() ||
        collection.name.trim().length > 50
    ) {
        throw new Error("Invalid collection information.");
    }

    if (
        !Array.isArray(collection.requests) ||
        collection.requests.length > MAX_IMPORTED_REQUESTS
    ) {
        throw new Error("Invalid number of saved requests.");
    }

    // Validate every request before creating anything in IndexedDB.
    return {
        name: collection.name.trim(),
        requests: collection.requests.map(validateImportedRequest),
    };
}

export async function importCollectionFromJson(file) {
    if (!file || typeof file.text !== "function") {
        throw new Error("Please select a valid JSON file.");
    }

    if (
        Number.isFinite(file.size) &&
        file.size > MAX_IMPORT_FILE_SIZE
    ) {
        throw new Error("File size cannot exceed 5 MB.");
    }

    let parsedData;

    try {
        parsedData = JSON.parse(await file.text());
    } catch {
        throw new Error("The selected file contains invalid JSON.");
    }

    // No database writes happen until the entire file has passed validation.
    const importData = validateImportData(parsedData);

    let importedCollection = null;

    try {
        importedCollection = await createCollection(importData.name);

        for (const request of importData.requests) {
            await saveRequest({
                collectionId: importedCollection.id,
                name: request.name,
                config: {
                    method: request.method,
                    url: request.url,
                    params: request.params,
                    headers: request.headers,
                    body: request.body,
                },
            });
        }

        return importedCollection;
    } catch (error) {
        if (importedCollection) {
            try {
                await deleteCollection(importedCollection.id);
            } catch (cleanupError) {
                console.error("Import rollback failed:", cleanupError);
            }
        }

        throw new Error(
            `Collection import failed: ${error.message}`,
            { cause: error }
        );
    }
}

export async function createCollectionExport(collectionId) {
    const collection = await getCollection(collectionId);
    const requests = await getCollectionRequests(collectionId);

    const exportData = {
        app: "ApiLite",
        formatVersion: 1,
        exportedAt: new Date().toISOString(),
        collection: {
            name: collection.name,
            requests: requests.map((request) => {
                const safeBody = sanitizeExportBody(request.body ?? "");

                return {
                    name: request.name,
                    method: request.method,
                    url: sanitizeUrl(request.url),
                    params: sanitizeRows(request.params),
                    headers: sanitizeRows(request.headers),
                    body: safeBody.body,
                    bodyOmitted: safeBody.bodyOmitted,
                };
            }),
        },
    };

    const safeName = collection.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    return {
        fileName: `${safeName || "collection"}.json`,
        json: JSON.stringify(exportData, null, 2),
    };
}
