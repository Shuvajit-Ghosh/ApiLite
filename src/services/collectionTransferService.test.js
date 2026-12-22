import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

vi.mock("./collectionService", () => ({
    getCollection: vi.fn(),
    createCollection: vi.fn(),
    deleteCollection: vi.fn(),
}));

vi.mock("./savedRequestService", () => ({
    getCollectionRequests: vi.fn(),
    saveRequest: vi.fn(),
}));

import {
    createCollectionExport,
    importCollectionFromJson,
} from "./collectionTransferService";

import {
    getCollection,
    createCollection,
    deleteCollection,
} from "./collectionService";

import {
    getCollectionRequests,
    saveRequest,
} from "./savedRequestService";

function createJsonFile(data) {
    const content = typeof data === "string"
        ? data
        : JSON.stringify(data);

    return {
        size: new TextEncoder().encode(content).length,
        text: async () => content,
    };
}

function createImportData(overrides = {}) {
    return {
        app: "ApiLite",
        formatVersion: 1,
        exportedAt: "2026-12-22T00:00:00.000Z",
        collection: {
            name: "Imported Collection",
            requests: [
                {
                    name: "Get Posts",
                    method: "GET",
                    url: "https://example.com/posts",
                    params: [
                        { key: "page", value: "1" },
                    ],
                    headers: [
                        { key: "Accept", value: "application/json" },
                    ],
                    body: "",
                    bodyOmitted: false,
                },
            ],
        },
        ...overrides,
    };
}

describe("collection transfer service", () => {
    beforeEach(() => {
        vi.resetAllMocks();

        getCollection.mockResolvedValue({
            id: 1,
            name: "My Collection",
        });

        getCollectionRequests.mockResolvedValue([]);

        createCollection.mockResolvedValue({
            id: 22,
            name: "Imported Collection",
        });

        saveRequest.mockResolvedValue({ id: 100 });
        deleteCollection.mockResolvedValue(true);
    });

    describe("createCollectionExport", () => {
        it("exports a collection and removes sensitive values", async () => {
            getCollectionRequests.mockResolvedValue([
                {
                    name: "Create User",
                    method: "POST",
                    url: "https://user:pass@example.com/users?token=secret&sort=name",
                    params: [
                        { id: 1, key: "api_key", value: "secret" },
                        { id: 2, key: "page", value: "2" },
                    ],
                    headers: [
                        { id: 3, key: "Authorization", value: "Bearer secret" },
                        { id: 4, key: "Content-Type", value: "application/json" },
                    ],
                    body: JSON.stringify({
                        name: "Alex",
                        password: "hidden",
                    }),
                },
            ]);

            const result = await createCollectionExport(1);
            const exported = JSON.parse(result.json);
            const request = exported.collection.requests[0];

            expect(result.fileName).toBe("my-collection.json");
            expect(exported.app).toBe("ApiLite");
            expect(exported.formatVersion).toBe(1);
            expect(request.method).toBe("POST");
            expect(request.url).toBe("https://example.com/users?sort=name");
            expect(request.params).toEqual([
                { id: 2, key: "page", value: "2" },
            ]);
            expect(request.headers).toEqual([
                { id: 4, key: "Content-Type", value: "application/json" },
            ]);
            expect(JSON.parse(request.body)).toEqual({
                name: "Alex",
                password: "[REDACTED]",
            });
        });

        it("omits non-JSON request bodies", async () => {
            getCollectionRequests.mockResolvedValue([
                {
                    name: "Text Request",
                    method: "POST",
                    url: "https://example.com/items",
                    params: [],
                    headers: [],
                    body: "plain text that may contain secrets",
                },
            ]);

            const result = await createCollectionExport(1);
            const request = JSON.parse(result.json).collection.requests[0];

            expect(request.body).toBe("");
            expect(request.bodyOmitted).toBe(true);
        });
    });

    describe("importCollectionFromJson", () => {
        it("imports a valid collection and regenerates row IDs", async () => {
            const data = createImportData();
            const request = data.collection.requests[0];

            request.url = "https://user:pass@example.com/posts?api_key=secret&page=1";
            request.params = [
                { key: "api_key", value: "secret" },
                { key: "page", value: "1" },
            ];
            request.headers = [
                { key: "Authorization", value: "Bearer secret" },
                { key: "Accept", value: "application/json" },
            ];
            request.body = JSON.stringify({
                name: "Example",
                password: "secret",
            });

            const result = await importCollectionFromJson(createJsonFile(data));

            expect(createCollection).toHaveBeenCalledWith("Imported Collection");
            expect(saveRequest).toHaveBeenCalledTimes(1);
            expect(result.id).toBe(22);

            const savedConfig = saveRequest.mock.calls[0][0].config;

            expect(savedConfig.method).toBe("GET");
            expect(savedConfig.url).toBe("https://example.com/posts?page=1");
            expect(savedConfig.params).toHaveLength(1);
            expect(savedConfig.params[0].key).toBe("page");
            expect(savedConfig.params[0].id).toMatch(/^import-/);
            expect(savedConfig.headers).toHaveLength(1);
            expect(savedConfig.headers[0].key).toBe("Accept");
            expect(savedConfig.headers[0].id).toMatch(/^import-/);
            expect(JSON.parse(savedConfig.body)).toEqual({
                name: "Example",
                password: "[REDACTED]",
            });
        });

        it.each(["GET", "POST", "PUT", "PATCH", "DELETE"])(
            "accepts the %s method",
            async (method) => {
                const data = createImportData();
                data.collection.requests[0].method = method;

                if (method !== "GET") {
                    data.collection.requests[0].body = '{"name":"Example"}';
                }

                await importCollectionFromJson(createJsonFile(data));

                expect(saveRequest.mock.calls[0][0].config.method).toBe(method);
            }
        );

        it("rejects invalid JSON before writing to storage", async () => {
            await expect(
                importCollectionFromJson(createJsonFile("{invalid"))
            ).rejects.toThrow("invalid JSON");

            expect(createCollection).not.toHaveBeenCalled();
            expect(saveRequest).not.toHaveBeenCalled();
        });

        it("rejects an unsupported format version before writing", async () => {
            const data = createImportData();
            data.formatVersion = 99;

            await expect(
                importCollectionFromJson(createJsonFile(data))
            ).rejects.toThrow("Unsupported collection format");

            expect(createCollection).not.toHaveBeenCalled();
        });

        it("rejects invalid URLs before creating a collection", async () => {
            const data = createImportData();
            data.collection.requests[0].url = "javascript:alert(1)";

            await expect(
                importCollectionFromJson(createJsonFile(data))
            ).rejects.toThrow("Only HTTP and HTTPS");

            expect(createCollection).not.toHaveBeenCalled();
        });

        it("rejects imports containing more than 100 saved requests", async () => {
            const data = createImportData();
            data.collection.requests = Array.from({ length: 101 }, (_, index) => ({
                name: `Request ${index + 1}`,
                method: "GET",
                url: "https://example.com/items",
                params: [],
                headers: [],
                body: "",
                bodyOmitted: false,
            }));

            await expect(
                importCollectionFromJson(createJsonFile(data))
            ).rejects.toThrow("Invalid number of saved requests");

            expect(createCollection).not.toHaveBeenCalled();
        });

        it("rejects imported requests with more than 50 parameters", async () => {
            const data = createImportData();
            data.collection.requests[0].params = Array.from({ length: 51 }, (_, index) => ({
                key: `key-${index}`,
                value: String(index),
            }));

            await expect(
                importCollectionFromJson(createJsonFile(data))
            ).rejects.toThrow("parameters cannot contain more than 50 rows");

            expect(createCollection).not.toHaveBeenCalled();
        });

        it("rejects imported requests with more than 50 headers", async () => {
            const data = createImportData();
            data.collection.requests[0].headers = Array.from({ length: 51 }, (_, index) => ({
                key: `X-Test-${index}`,
                value: String(index),
            }));

            await expect(
                importCollectionFromJson(createJsonFile(data))
            ).rejects.toThrow("headers cannot contain more than 50 rows");

            expect(createCollection).not.toHaveBeenCalled();
        });

        it("rejects malformed JSON bodies before creating a collection", async () => {
            const data = createImportData();
            data.collection.requests[0].method = "POST";
            data.collection.requests[0].body = "{not json";

            await expect(
                importCollectionFromJson(createJsonFile(data))
            ).rejects.toThrow("valid JSON");

            expect(createCollection).not.toHaveBeenCalled();
        });

        it("respects bodyOmitted from an ApiLite export", async () => {
            const data = createImportData();
            data.collection.requests[0].body = "";
            data.collection.requests[0].bodyOmitted = true;

            await importCollectionFromJson(createJsonFile(data));

            expect(saveRequest.mock.calls[0][0].config.body).toBe("");
        });

        it("does not overwrite an existing collection with the same name", async () => {
            createCollection.mockRejectedValue(
                new Error("A collection with this name already exists.")
            );

            await expect(
                importCollectionFromJson(createJsonFile(createImportData()))
            ).rejects.toThrow("already exists");

            expect(saveRequest).not.toHaveBeenCalled();
            expect(deleteCollection).not.toHaveBeenCalled();
        });

        it("rolls back the collection if saving a request fails", async () => {
            saveRequest.mockRejectedValue(new Error("Storage failed"));

            await expect(
                importCollectionFromJson(createJsonFile(createImportData()))
            ).rejects.toThrow("Collection import failed: Storage failed");

            expect(deleteCollection).toHaveBeenCalledWith(22);
        });

        it("rejects files larger than 5 MB before reading them", async () => {
            const file = {
                size: 5 * 1024 * 1024 + 1,
                text: vi.fn(),
            };

            await expect(
                importCollectionFromJson(file)
            ).rejects.toThrow("5 MB");

            expect(file.text).not.toHaveBeenCalled();
            expect(createCollection).not.toHaveBeenCalled();
        });
    });
});
