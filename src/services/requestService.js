
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export async function sendRequest(config, options = {}) {
    const {
        method = "GET",
        url,
        params = [],
        headers = [],
        body = "",
    } = config;

    const { signal } = options;

    // 1. Validate URL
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

    // 2. Validate HTTP method
    const requestMethod = method.toUpperCase();

    if (!METHODS.includes(requestMethod)) {
        throw new Error("Unsupported HTTP method.");
    }

    // 3. Add query parameters
    params.forEach(({ key, value }) => {
        if (key?.trim()) {
            requestUrl.searchParams.append(key.trim(), String(value ?? ""));
        }
    });

    // 4. Prepare request headers
    const requestHeaders = new Headers();

    headers.forEach(({ key, value }) => {
        if (key?.trim()) {
            requestHeaders.set(key.trim(), String(value ?? ""));
        }
    });

    // 5. Prepare request body
    let requestBody;

    if (requestMethod !== "GET" && requestMethod !== "HEAD" && body.trim()) {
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

    // 6. Send request and measure response time
    const startTime = performance.now();

    const response = await fetch(requestUrl.toString(), {
        method: requestMethod,
        headers: requestHeaders,
        body: requestBody,
        signal,
    });

    const durationMs = Math.round(performance.now() - startTime);

    // 7. Read response
    const responseText = await response.text();

    let responseData = responseText;

    const contentType = response.headers.get("content-type") || "";

    if (responseText && (contentType.includes("application/json") || contentType.includes("+json"))) {

        try {
            responseData = JSON.parse(responseText);
        } catch {
            // Preserve the original text if JSON parsing fails.
        }
    }

    // 8. Return consistent response data
    return {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        durationMs,
        headers: Object.fromEntries(response.headers.entries()),
        data: responseData,
    };
}
