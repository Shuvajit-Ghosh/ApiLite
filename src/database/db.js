import Dexie from "dexie";

const db = new Dexie("ApiLiteDB");

// Version 1: core collections, saved requests, and history.
db.version(1).stores({
    collections: "++id, name, createdAt, updatedAt",
    savedRequests: "++id, collectionId, name, method, updatedAt, [collectionId+updatedAt]",
    requestHistory: "++id, createdAt, method, status",
});

// Version 2 introduced environments. Keep this migration so existing users
// can upgrade from that schema without losing their other data.
db.version(2).stores({
    environments: "++id, name, isActive, createdAt, updatedAt",
});

// Version 3 removes the environment feature while preserving other stores.
db.version(3).stores({
    environments: null,
});

// Version 4 stores the current request-tab workspace.
db.version(4).stores({
    requestTabs: "id, position, isActive, updatedAt",
});

export default db;
