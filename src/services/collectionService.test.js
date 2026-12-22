import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    getAllCollections: vi.fn(),
    getCollectionById: vi.fn(),
    createCollectionRecord: vi.fn(),
    deleteCollectionRecord: vi.fn(),
}));

vi.mock("../repositories/collectionRepository", () => ({
    getAllCollections: mocks.getAllCollections,
    getCollectionById: mocks.getCollectionById,
    createCollection: mocks.createCollectionRecord,
    deleteCollection: mocks.deleteCollectionRecord,
}));

import { createCollection } from "./collectionService";

describe("collectionService limits", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getAllCollections.mockResolvedValue([]);
        mocks.createCollectionRecord.mockResolvedValue(1);
    });

    it("creates a collection below the configured limit", async () => {
        const result = await createCollection("Users API");

        expect(result.id).toBe(1);
        expect(result.name).toBe("Users API");
        expect(mocks.createCollectionRecord).toHaveBeenCalledOnce();
    });

    it("rejects creation after the collection limit is reached", async () => {
        mocks.getAllCollections.mockResolvedValue(
            Array.from({ length: 100 }, (_, index) => ({
                id: index + 1,
                name: `Collection ${index + 1}`,
            }))
        );

        await expect(createCollection("Another Collection")).rejects.toThrow(
            "up to 100 collections"
        );
        expect(mocks.createCollectionRecord).not.toHaveBeenCalled();
    });

    it("still reports duplicate names clearly", async () => {
        mocks.getAllCollections.mockResolvedValue([
            { id: 1, name: "Users API" },
        ]);

        await expect(createCollection("users api")).rejects.toThrow(
            "already exists"
        );
    });
});
