
import Dexie from "dexie";

const db = new Dexie("ApiLiteDB");

db.version(1).stores({
    collections:
        "++id, name, createdAt, updatedAt",

    savedRequests:
        "++id, collectionId, name, method, updatedAt, [collectionId+updatedAt]",

    requestHistory:
        "++id, createdAt, method, status",
});


db.version(2).stores({
    environments: "++id, name, isActive, createdAt, updatedAt",
});

// Keep the old schema for upgrades, then remove the environments store in version 3.
db.version(3).stores({
    environments: null,
});


export default db;
