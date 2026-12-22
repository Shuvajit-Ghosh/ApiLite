import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    getRequestsByCollection: vi.fn(),
    getSavedRequestById: vi.fn(),
    createSavedRequest: vi.fn(),
    updateSavedRequest: vi.fn(),
    deleteSavedRequest: vi.fn(),
    getCollection: vi.fn(),
}));

vi.mock("../repositories/savedRequestRepository", () => ({
    getRequestsByCollection: mocks.getRequestsByCollection,
    getSavedRequestById: mocks.getSavedRequestById,
    createSavedRequest: mocks.createSavedRequest,
    updateSavedRequest: mocks.updateSavedRequest,
    deleteSavedRequest: mocks.deleteSavedRequest,
}));

vi.mock("./collectionService", () => ({
    getCollection: mocks.getCollection,
}));

import { saveRequest } from "./savedRequestService";

describe("savedRequestService limits", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getCollection.mockResolvedValue({ id: 1, name: "Users" });
        mocks.getRequestsByCollection.mockResolvedValue([]);
        mocks.createSavedRequest.mockResolvedValue(1);
    });

    it("rejects more than 50 query parameters", async () => {
        const params = Array.from({ length: 51 }, (_, index) => ({
            key: `key-${index}`,
            value: String(index),
        }));

        await expect(saveRequest({
            collectionId: 1,
            name: "Too many params",
            config: {
                method: "GET",
                url: "https://example.com",
                params,
            },
        })).rejects.toThrow("at most 50 query parameters");

        expect(mocks.createSavedRequest).not.toHaveBeenCalled();
    });

    it("rejects more than 50 headers", async () => {
        const headers = Array.from({ length: 51 }, (_, index) => ({
            key: `X-Test-${index}`,
            value: String(index),
        }));

        await expect(saveRequest({
            collectionId: 1,
            name: "Too many headers",
            config: {
                method: "GET",
                url: "https://example.com",
                headers,
            },
        })).rejects.toThrow("at most 50 headers");

        expect(mocks.createSavedRequest).not.toHaveBeenCalled();
    });

    it("rejects saving more than 100 requests in one collection", async () => {
        mocks.getRequestsByCollection.mockResolvedValue(
            Array.from({ length: 100 }, (_, index) => ({ id: index + 1 }))
        );

        await expect(saveRequest({
            collectionId: 1,
            name: "Request 101",
            config: {
                method: "GET",
                url: "https://example.com",
                params: [],
                headers: [],
                body: "",
            },
        })).rejects.toThrow("at most 100 saved requests");

        expect(mocks.createSavedRequest).not.toHaveBeenCalled();
    });
});
