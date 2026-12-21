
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
    if (!config || typeof config !== "object") {
        throw new Error("Invalid request configuration.");
    }

    const method = config.method?.toUpperCase();

    if (!ALLOWED_METHODS.includes(method)) {
        throw new Error("Invalid HTTP method.");
    }

    if (!config.url?.trim()) {
        throw new Error("Request URL cannot be empty.");
    }

    try {
        const url = new URL(config.url);

        if (!["http:", "https:"].includes(url.protocol)) {
            throw new Error();
        }
    } catch {
        throw new Error("Please provide a valid HTTP or HTTPS URL.");
    }

    return method;
}

// Remove sensitive headers before saving
function sanitizeHeaders(headers = []) {
    const sensitiveHeaders = [
        "authorization",
        "proxy-authorization",
        "cookie",
        "set-cookie",
        "x-api-key",
        "api-key",
        "x-auth-token",
    ];

    return headers.filter(
        ({ key }) =>
            !sensitiveHeaders.includes(key?.trim().toLowerCase())
    );
}

function sanitizeParams(params = []) {
    const sensitiveKeys = new Set([
        "token",
        "access_token",
        "refresh_token",
        "api_key",
        "apikey",
        "client_secret",
        "password",
    ]);

    return params.filter(({ key }) => {
        const normalizedKey = key?.trim().toLowerCase();
        return !sensitiveKeys.has(normalizedKey);
    });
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
        url: config.url.trim(),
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
