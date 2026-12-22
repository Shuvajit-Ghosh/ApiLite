import { beforeEach, describe, expect, it, vi } from "vitest";

const memoryDb = vi.hoisted(() => {
    const state = { records: [] };

    const requestTabs = {
        orderBy(field) {
            return {
                async toArray() {
                    return [...state.records].sort(
                        (first, second) => (first[field] ?? 0) - (second[field] ?? 0)
                    );
                },
            };
        },
        async clear() {
            state.records = [];
        },
        async bulkPut(records) {
            if (records.some((record) => !record?.id)) {
                throw new Error("A primary key is required.");
            }
            state.records = records.map((record) => ({ ...record }));
        },
    };

    return {
        state,
        db: {
            requestTabs,
            async transaction(_mode, _table, callback) {
                const snapshot = state.records.map((record) => ({ ...record }));
                try {
                    return await callback();
                } catch (error) {
                    state.records = snapshot;
                    throw error;
                }
            },
        },
    };
});

vi.mock("../database/db", () => ({ default: memoryDb.db }));

import {
    getAllRequestTabs,
    replaceAllRequestTabs,
} from "./requestTabRepository";

describe("requestTabRepository", () => {
    beforeEach(() => {
        memoryDb.state.records = [];
    });

    it("stores and retrieves request tabs", async () => {
        await replaceAllRequestTabs([
            { id: "request-1", title: "Get Users", position: 0 },
        ]);

        const records = await getAllRequestTabs();
        expect(records).toHaveLength(1);
        expect(records[0].title).toBe("Get Users");
    });

    it("returns tabs in saved position order", async () => {
        await replaceAllRequestTabs([
            { id: "request-2", title: "Second", position: 1 },
            { id: "request-1", title: "First", position: 0 },
        ]);

        const records = await getAllRequestTabs();
        expect(records.map((record) => record.id)).toEqual([
            "request-1",
            "request-2",
        ]);
    });

    it("replaces the previous workspace", async () => {
        await replaceAllRequestTabs([
            { id: "request-old", title: "Old", position: 0 },
        ]);
        await replaceAllRequestTabs([
            { id: "request-new", title: "New", position: 0 },
        ]);

        const records = await getAllRequestTabs();
        expect(records.map((record) => record.id)).toEqual(["request-new"]);
    });

    it("clears the workspace when given an empty array", async () => {
        await replaceAllRequestTabs([
            { id: "request-1", title: "First", position: 0 },
        ]);
        await replaceAllRequestTabs([]);

        expect(await getAllRequestTabs()).toEqual([]);
    });

    it("rolls back the previous workspace when a replacement fails", async () => {
        await replaceAllRequestTabs([
            { id: "request-safe", title: "Existing", position: 0 },
        ]);

        await expect(
            replaceAllRequestTabs([{ title: "Missing primary key", position: 0 }])
        ).rejects.toThrow("primary key");

        const records = await getAllRequestTabs();
        expect(records).toHaveLength(1);
        expect(records[0].id).toBe("request-safe");
    });
});
