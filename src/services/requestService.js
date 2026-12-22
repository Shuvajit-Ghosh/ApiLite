
import { LIMITS } from "../constants/limits";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export async function sendRequest(config, options = {}) {
    const {
        method = "GET",
        url,
        params = [],
        headers = [],
        body = "",
        auth = { type: "none" },
    } = config;

    const { signal } = options;

    if (!Array.isArray(params) || params.length > LIMITS.paramsPerRequest) {
        throw new Error(`A request can contain at most ${LIMITS.paramsPerRequest} query parameters.`);
    }

    if (!Array.isArray(headers) || headers.length > LIMITS.headersPerRequest) {
        throw new Error(`A request can contain at most ${LIMITS.headersPerRequest} headers.`);
    }

    // Validate URL
    if (!url?.trim()) {
        throw new Error("Please enter an API URL.");
    }

    let requestUrl;

    try {
        requestUrl = new URL(url.trim());
    } catch {
        throw new Error("Please enter a valid URL.");
    }

    if (!["http:", "https:"].includes(requestUrl.protocol)) {
        throw new Error("Only HTTP and HTTPS URLs are supported.");
    }

    // Validate HTTP method
    const requestMethod = method.toUpperCase();

    if (!METHODS.includes(requestMethod)) {
        throw new Error("Unsupported HTTP method.");
    }

    // Add query parameters
    params.forEach(({ key, value }) => {
        if (key?.trim()) {
            requestUrl.searchParams.append(key.trim(), String(value ?? ""));
        }
    });

    // Prepare headers
    const requestHeaders = new Headers();

    headers.forEach(({ key, value }) => {
        if (key?.trim()) {
            requestHeaders.set(key.trim(), String(value ?? ""));
        }
    });


    // Authentication handling
    const authType = auth?.type ?? "none";

    const isLocalhost = [
        "localhost",
        "127.0.0.1",
        "[::1]",
    ].includes(requestUrl.hostname);

    if (!["none", "bearer", "basic"].includes(authType)) {
        throw new Error("Unsupported authentication type.");
    }

    if (authType !== "none" && requestUrl.protocol !== "https:" && !isLocalhost) {
        throw new Error("Authentication credentials must be sent over HTTPS.");
    }

    if (authType === "bearer") {
        if (!auth.token?.trim()) {
            throw new Error("Please enter a bearer token.");
        }
        requestHeaders.set("Authorization", `Bearer ${auth.token.trim()}`);

    } else if (authType === "basic") {
        if (!auth.username?.trim()) {
            throw new Error("Please enter a username.");
        }

        const credentials = `${auth.username}:${auth.password ?? ""}`;

        const bytes = new TextEncoder().encode(credentials);
        const binary = Array.from(bytes, byte => String.fromCharCode(byte)).join("");

        requestHeaders.set("Authorization", `Basic ${btoa(binary)}`);
    }

    // Prepare JSON body
    let requestBody;

    if (requestMethod !== "GET" && body.trim()) {
        try {
            JSON.parse(body);
        } catch {
            throw new Error("Request body must contain valid JSON.");
        }

        requestBody = body;

        if (!requestHeaders.has("Content-Type")) {
            requestHeaders.set(
                "Content-Type",
                "application/json"
            );
        }
    }

    // Send request
    const startTime = performance.now();

    const response = await fetch(requestUrl.toString(), {
        method: requestMethod,
        headers: requestHeaders,
        body: requestBody,
        signal,
    });

    // Read response body
    const responseText = await response.text();

    // Measure complete response time
    const durationMs = Math.round(performance.now() - startTime);

    // Parse JSON response
    let responseData = responseText;

    const contentType = response.headers.get("content-type") || "";

    if (responseText && (contentType.includes("application/json") || contentType.includes("+json"))) {
        try {
            responseData = JSON.parse(responseText);
        } catch {
            // Keep the original response if JSON parsing fails.
        }
    }

    return {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        durationMs,
        headers: Object.fromEntries(response.headers.entries()),
        data: responseData,
    };
}
