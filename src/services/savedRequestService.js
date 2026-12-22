
import {
    getRequestsByCollection,
    getSavedRequestById,
    createSavedRequest as createSavedRequestRecord,
    updateSavedRequest as updateSavedRequestRecord,
    deleteSavedRequest as deleteSavedRequestRecord,
} from "../repositories/savedRequestRepository";

import { getCollection } from "./collectionService";

const ALLOWED_METHODS = [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
];

const MAX_NAME_LENGTH = 60;

// Validate request name
function validateRequestName(name) {
    if (typeof name !== "string" || !name.trim()) {
        throw new Error("Request name cannot be empty.");
    }

    if (name.trim().length > MAX_NAME_LENGTH) {
        throw new Error("Request name cannot exceed 60 characters.");
    }

    return name.trim();
}

// Validate request configuration

function validateRequestConfig(config) {
    if (!config || typeof config !== "object" || Array.isArray(config)) {
        throw new Error("Invalid request configuration.");
    }

    const method = String(config.method ?? "").toUpperCase();

    if (!ALLOWED_METHODS.includes(method)) {
        throw new Error("Unsupported HTTP method.");
    }

    if (typeof config.url !== "string" || !config.url.trim()) {
        throw new Error("Please provide a request URL.");
    }

    let parsedUrl;

    try {
        parsedUrl = new URL(config.url.trim());
    } catch {
        throw new Error("Please provide a valid HTTP or HTTPS URL.");
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Only HTTP and HTTPS URLs are supported.");
    }

    if (config.params !== undefined && !Array.isArray(config.params)) {
        throw new Error("Request parameters must be an array.");
    }

    if (config.headers !== undefined && !Array.isArray(config.headers)) {
        throw new Error("Request headers must be an array.");
    }

    if (config.body !== undefined && typeof config.body !== "string") {
        throw new Error("Request body must be text.");
    }

    if (method !== "GET" && config.body?.trim()) {
        try {
            JSON.parse(config.body);
        } catch {
            throw new Error("Request body must contain valid JSON.");
        }
    }

    return method;
}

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

function sanitizeUrl(value) {
    const url = new URL(value);

    // Do not persist credentials embedded in the URL.
    url.username = "";
    url.password = "";

    for (const key of [...url.searchParams.keys()]) {
        if (isSensitiveKey(key)) {
            url.searchParams.delete(key);
        }
    }

    return url.toString();
}

function sanitizeRows(rows = []) {
    return (Array.isArray(rows) ? rows : [])
        .filter((row) => row && !isSensitiveKey(row.key))
        .map((row) => ({
            ...(row.id ? { id: row.id } : {}),
            key: String(row.key ?? ""),
            value: String(row.value ?? ""),
        }));
}

function sanitizeHeaders(headers = []) {
    return sanitizeRows(headers);
}

function sanitizeParams(params = []) {
    return sanitizeRows(params);
}

// Get requests
export async function getCollectionRequests(collectionId) {
    await getCollection(collectionId);

    return await getRequestsByCollection(collectionId);
}

// Get saved request
export async function getSavedRequest(id) {
    const request = await getSavedRequestById(id);

    if (!request) {
        throw new Error("Saved request not found.");
    }

    return request;
}

// Save request
export async function saveRequest({
    collectionId,
    name,
    config,
}) {
    const collection = await getCollection(collectionId);

    const requestName = validateRequestName(name);
    const method = validateRequestConfig(config);

    const now = Date.now();

    const requestData = {
        collectionId: collection.id,
        name: requestName,
        method,
        url: sanitizeUrl(config.url.trim()),
        params: sanitizeParams(config.params),
        headers: sanitizeHeaders(config.headers),
        body: config.body || "",
        createdAt: now,
        updatedAt: now,
    };

    const id = await createSavedRequestRecord(requestData);

    return {
        id,
        ...requestData,
    };
}

// Rename or update saved request
export async function renameSavedRequest(id, newName) {
    const request = await getSavedRequest(id);

    const name = validateRequestName(newName);
    const updatedAt = Date.now();

    await updateSavedRequestRecord(id, { name, updatedAt, });

    return {
        ...request,
        name,
        updatedAt,
    };
}

// Delete saved request
export async function removeSavedRequest(id) {
    await getSavedRequest(id);

    await deleteSavedRequestRecord(id);

    return true;
}
