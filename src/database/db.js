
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


export default db;
