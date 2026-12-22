import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendRequest } from "./requestService";

describe("requestService", () => {
    let fetchMock;

    beforeEach(() => {
        fetchMock = vi.fn();
        vi.stubGlobal("fetch", fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("rejects an empty URL before making a request", async () => {
        await expect(sendRequest({ url: " " })).rejects.toThrow(
            "Please enter an API URL."
        );
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("rejects a malformed URL", async () => {
        await expect(sendRequest({ url: "not-a-url" })).rejects.toThrow(
            "Please enter a valid URL."
        );
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("rejects non-HTTP protocols", async () => {
        await expect(
            sendRequest({ url: "file:///tmp/example.json" })
        ).rejects.toThrow("Only HTTP and HTTPS URLs are supported.");
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("rejects unsupported HTTP methods", async () => {
        await expect(
            sendRequest({ method: "TRACE", url: "https://api.example.test" })
        ).rejects.toThrow("Unsupported HTTP method.");
        expect(fetchMock).not.toHaveBeenCalled();
    });


    it("rejects more than the allowed query parameter count", async () => {
        const params = Array.from({ length: 51 }, (_, index) => ({
            key: `key-${index}`,
            value: String(index),
        }));

        await expect(
            sendRequest({
                method: "GET",
                url: "https://api.example.test/items",
                params,
            })
        ).rejects.toThrow("at most 50 query parameters");

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("rejects more than the allowed header count", async () => {
        const headers = Array.from({ length: 51 }, (_, index) => ({
            key: `X-Test-${index}`,
            value: String(index),
        }));

        await expect(
            sendRequest({
                method: "GET",
                url: "https://api.example.test/items",
                headers,
            })
        ).rejects.toThrow("at most 50 headers");

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("appends query parameters and sends custom headers", async () => {
        fetchMock.mockResolvedValue(
            new Response('{"ok":true}', {
                status: 200,
                headers: { "content-type": "application/json" },
            })
        );

        await sendRequest({
            method: "GET",
            url: "https://api.example.test/items?existing=1",
            params: [{ key: "search", value: "hello world" }],
            headers: [{ key: "X-Client", value: "ApiLite" }],
        });

        const [requestUrl, options] = fetchMock.mock.calls[0];
        const parsedUrl = new URL(requestUrl);

        expect(parsedUrl.searchParams.get("existing")).toBe("1");
        expect(parsedUrl.searchParams.get("search")).toBe("hello world");
        expect(options.headers.get("X-Client")).toBe("ApiLite");
    });

    it("sends a valid JSON body and adds the JSON content type", async () => {
        fetchMock.mockResolvedValue(
            new Response('{"id":1}', {
                status: 201,
                headers: { "content-type": "application/json" },
            })
        );

        await sendRequest({
            method: "POST",
            url: "https://api.example.test/items",
            body: '{"name":"ApiLite"}',
        });

        const [, options] = fetchMock.mock.calls[0];
        expect(options.body).toBe('{"name":"ApiLite"}');
        expect(options.headers.get("Content-Type")).toBe("application/json");
    });

    it("does not send a body for GET requests", async () => {
        fetchMock.mockResolvedValue(new Response("ok", { status: 200 }));

        await sendRequest({
            method: "GET",
            url: "https://api.example.test/items",
            body: '{"ignored":true}',
        });

        const [, options] = fetchMock.mock.calls[0];
        expect(options.body).toBeUndefined();
    });

    it("rejects invalid JSON bodies before making a request", async () => {
        await expect(
            sendRequest({
                method: "POST",
                url: "https://api.example.test/items",
                body: '{"name":',
            })
        ).rejects.toThrow("Request body must contain valid JSON.");

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("adds Bearer authentication over HTTPS", async () => {
        fetchMock.mockResolvedValue(new Response("ok", { status: 200 }));

        await sendRequest({
            method: "GET",
            url: "https://api.example.test/private",
            auth: { type: "bearer", token: "test-token" },
        });

        const [, options] = fetchMock.mock.calls[0];
        expect(options.headers.get("Authorization")).toBe("Bearer test-token");
    });

    it("adds Basic authentication", async () => {
        fetchMock.mockResolvedValue(new Response("ok", { status: 200 }));

        await sendRequest({
            method: "GET",
            url: "https://api.example.test/private",
            auth: { type: "basic", username: "alice", password: "secret" },
        });

        const [, options] = fetchMock.mock.calls[0];
        expect(options.headers.get("Authorization")).toBe(
            `Basic ${btoa("alice:secret")}`
        );
    });

    it("does not send authentication over non-local HTTP", async () => {
        await expect(
            sendRequest({
                method: "GET",
                url: "http://api.example.test/private",
                auth: { type: "bearer", token: "test-token" },
            })
        ).rejects.toThrow("Authentication credentials must be sent over HTTPS.");

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("parses JSON responses and returns response metadata", async () => {
        fetchMock.mockResolvedValue(
            new Response('{"message":"created"}', {
                status: 201,
                statusText: "Created",
                headers: { "content-type": "application/json" },
            })
        );

        const result = await sendRequest({
            method: "GET",
            url: "https://api.example.test/items",
        });

        expect(result.status).toBe(201);
        expect(result.statusText).toBe("Created");
        expect(result.ok).toBe(true);
        expect(result.data).toEqual({ message: "created" });
        expect(result.durationMs).toEqual(expect.any(Number));
        expect(result.headers["content-type"]).toContain("application/json");
    });

    it("keeps non-JSON responses as text", async () => {
        fetchMock.mockResolvedValue(
            new Response("plain response", {
                status: 200,
                headers: { "content-type": "text/plain" },
            })
        );

        const result = await sendRequest({
            method: "GET",
            url: "https://api.example.test/text",
        });

        expect(result.data).toBe("plain response");
    });

    it("returns HTTP error responses instead of throwing", async () => {
        fetchMock.mockResolvedValue(
            new Response('{"error":"not found"}', {
                status: 404,
                statusText: "Not Found",
                headers: { "content-type": "application/json" },
            })
        );

        const result = await sendRequest({
            method: "GET",
            url: "https://api.example.test/missing",
        });

        expect(result.status).toBe(404);
        expect(result.ok).toBe(false);
        expect(result.data).toEqual({ error: "not found" });
    });

    it("passes the AbortSignal to fetch", async () => {
        fetchMock.mockResolvedValue(new Response("ok", { status: 200 }));
        const controller = new AbortController();

        await sendRequest(
            { method: "GET", url: "https://api.example.test/items" },
            { signal: controller.signal }
        );

        const [, options] = fetchMock.mock.calls[0];
        expect(options.signal).toBe(controller.signal);
    });
});
