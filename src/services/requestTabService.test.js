import { beforeEach, describe, expect, it, vi } from "vitest";

const repository = vi.hoisted(() => ({
    getAllRequestTabs: vi.fn(),
    replaceAllRequestTabs: vi.fn(),
}));

vi.mock("../repositories/requestTabRepository", () => repository);

import {
    loadRequestWorkspace,
    saveRequestWorkspace,
} from "./requestTabService";

const baseConfig = {
    method: "GET",
    url: "https://example.com/users",
    params: [],
    headers: [],
    body: "",
    auth: { type: "none" },
};

describe("requestTabService", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        repository.getAllRequestTabs.mockResolvedValue([]);
        repository.replaceAllRequestTabs.mockResolvedValue(undefined);
    });

    it("returns an empty workspace when no tabs are stored", async () => {
        await expect(loadRequestWorkspace()).resolves.toEqual({
            tabs: [],
            activeTabId: null,
        });
    });

    it("restores tab names, request drafts, and the active tab", async () => {
        repository.getAllRequestTabs.mockResolvedValue([
            {
                id: "request-1",
                title: "Get Users",
                position: 0,
                isActive: true,
                baselineConfig: baseConfig,
                currentConfig: baseConfig,
            },
        ]);

        const result = await loadRequestWorkspace();

        expect(result.activeTabId).toBe("request-1");
        expect(result.tabs[0].title).toBe("Get Users");
        expect(result.tabs[0].currentConfig.url).toBe(baseConfig.url);
        expect(result.tabs[0].isDirty).toBe(false);
    });

    it("falls back to the first valid tab if no active tab is marked", async () => {
        repository.getAllRequestTabs.mockResolvedValue([
            { id: "request-1", title: "First" },
            { id: "request-2", title: "Second" },
        ]);

        const result = await loadRequestWorkspace();
        expect(result.activeTabId).toBe("request-1");
    });

    it("ignores corrupted records without valid IDs", async () => {
        repository.getAllRequestTabs.mockResolvedValue([
            null,
            { title: "Missing ID" },
            { id: "", title: "Empty ID" },
            { id: "request-1", title: "Valid" },
        ]);

        const result = await loadRequestWorkspace();
        expect(result.tabs).toHaveLength(1);
        expect(result.tabs[0].id).toBe("request-1");
    });

    it("ignores duplicate records with the same ID", async () => {
        repository.getAllRequestTabs.mockResolvedValue([
            { id: "request-1", title: "First" },
            { id: "request-1", title: "Duplicate" },
        ]);

        const result = await loadRequestWorkspace();
        expect(result.tabs).toHaveLength(1);
        expect(result.tabs[0].title).toBe("First");
    });

    it("uses a default tab name when a stored name is empty", async () => {
        repository.getAllRequestTabs.mockResolvedValue([
            { id: "request-1", title: "   " },
        ]);

        const result = await loadRequestWorkspace();
        expect(result.tabs[0].title).toBe("Request 1");
    });

    it("limits restored tab names to 40 characters", async () => {
        repository.getAllRequestTabs.mockResolvedValue([
            { id: "request-1", title: "a".repeat(60) },
        ]);

        const result = await loadRequestWorkspace();
        expect(result.tabs[0].title).toHaveLength(40);
    });

    it("detects unsaved changes from baseline and current configurations", async () => {
        repository.getAllRequestTabs.mockResolvedValue([
            {
                id: "request-1",
                title: "Edited",
                baselineConfig: baseConfig,
                currentConfig: { ...baseConfig, method: "POST" },
            },
        ]);

        const result = await loadRequestWorkspace();
        expect(result.tabs[0].isDirty).toBe(true);
    });

    it("does not treat row IDs as request changes", async () => {
        repository.getAllRequestTabs.mockResolvedValue([
            {
                id: "request-1",
                title: "Same request",
                baselineConfig: {
                    ...baseConfig,
                    params: [{ id: "old-id", key: "page", value: "2" }],
                },
                currentConfig: {
                    ...baseConfig,
                    params: [{ id: "new-id", key: "page", value: "2" }],
                },
            },
        ]);

        const result = await loadRequestWorkspace();
        expect(result.tabs[0].isDirty).toBe(false);
    });

    it("saves tab order and active tab", async () => {
        await saveRequestWorkspace(
            [
                { id: "request-1", title: "First", initialConfig: baseConfig },
                { id: "request-2", title: "Second", initialConfig: baseConfig },
            ],
            "request-2"
        );

        const saved = repository.replaceAllRequestTabs.mock.calls[0][0];
        expect(saved[0].position).toBe(0);
        expect(saved[1].position).toBe(1);
        expect(saved[0].isActive).toBe(false);
        expect(saved[1].isActive).toBe(true);
    });

    it("marks the first tab active when the supplied active ID is stale", async () => {
        await saveRequestWorkspace(
            [{ id: "request-1", initialConfig: baseConfig }],
            "missing-tab"
        );

        const saved = repository.replaceAllRequestTabs.mock.calls[0][0];
        expect(saved[0].isActive).toBe(true);
    });

    it("rejects duplicate tab IDs before writing", async () => {
        await expect(
            saveRequestWorkspace(
                [{ id: "request-1" }, { id: "request-1" }],
                "request-1"
            )
        ).rejects.toThrow("Duplicate request tab ID");

        expect(repository.replaceAllRequestTabs).not.toHaveBeenCalled();
    });

    it("rejects records without a usable tab ID", async () => {
        await expect(
            saveRequestWorkspace([{ title: "Missing ID" }], null)
        ).rejects.toThrow("Invalid request tab");

        expect(repository.replaceAllRequestTabs).not.toHaveBeenCalled();
    });

    it("removes credentials and sensitive query parameters, headers, and params", async () => {
        await saveRequestWorkspace(
            [
                {
                    id: "request-1",
                    currentConfig: {
                        ...baseConfig,
                        url: "https://user:pass@example.com/users?api_key=secret&page=2",
                        params: [
                            { id: "p1", key: "access_token", value: "secret" },
                            { id: "p2", key: "page", value: "2" },
                        ],
                        headers: [
                            { id: "h1", key: "Authorization", value: "Bearer secret" },
                            { id: "h2", key: "Content-Type", value: "application/json" },
                        ],
                    },
                },
            ],
            "request-1"
        );

        const config = repository.replaceAllRequestTabs.mock.calls[0][0][0].currentConfig;
        expect(config.url).toBe("https://example.com/users?page=2");
        expect(config.params.map((row) => row.key)).toEqual(["page"]);
        expect(config.headers.map((row) => row.key)).toEqual(["Content-Type"]);
    });

    it("redacts sensitive values inside nested JSON bodies", async () => {
        await saveRequestWorkspace(
            [
                {
                    id: "request-1",
                    currentConfig: {
                        ...baseConfig,
                        body: JSON.stringify({
                            name: "Demo",
                            password: "secret",
                            nested: { clientSecret: "hidden" },
                        }),
                    },
                },
            ],
            "request-1"
        );

        const body = JSON.parse(
            repository.replaceAllRequestTabs.mock.calls[0][0][0].currentConfig.body
        );
        expect(body.name).toBe("Demo");
        expect(body.password).toBe("[REDACTED]");
        expect(body.nested.clientSecret).toBe("[REDACTED]");
    });

    it("does not persist bearer or basic credentials", async () => {
        await saveRequestWorkspace(
            [
                {
                    id: "request-1",
                    currentConfig: {
                        ...baseConfig,
                        auth: {
                            type: "bearer",
                            token: "private-token",
                            username: "private-user",
                            password: "private-password",
                        },
                    },
                },
            ],
            "request-1"
        );

        const auth = repository.replaceAllRequestTabs.mock.calls[0][0][0].currentConfig.auth;
        expect(auth).toEqual({ type: "bearer" });
        expect(JSON.stringify(auth)).not.toContain("private-token");
    });

    it("omits incomplete and non-JSON request body drafts", async () => {
        await saveRequestWorkspace(
            [
                {
                    id: "request-1",
                    currentConfig: { ...baseConfig, body: '{"name": ' },
                },
            ],
            "request-1"
        );

        const config = repository.replaceAllRequestTabs.mock.calls[0][0][0].currentConfig;
        expect(config.body).toBe("");
    });

    it("generates row IDs for older drafts that did not store them", async () => {
        await saveRequestWorkspace(
            [
                {
                    id: "request-1",
                    currentConfig: {
                        ...baseConfig,
                        params: [{ key: "page", value: "3" }],
                    },
                },
            ],
            "request-1"
        );

        const rows = repository.replaceAllRequestTabs.mock.calls[0][0][0].currentConfig.params;
        expect(rows[0].id).toBeTruthy();
    });

    it("propagates storage errors so the UI can show a warning", async () => {
        repository.replaceAllRequestTabs.mockRejectedValue(
            new Error("IndexedDB unavailable")
        );

        await expect(
            saveRequestWorkspace([{ id: "request-1" }], "request-1")
        ).rejects.toThrow("IndexedDB unavailable");
    });
});
