
import db from "../database/db";

// Get all collections
export async function getAllCollections() {
    return await db.collections
        .orderBy("updatedAt")
        .reverse()
        .toArray();
}

// Get a collection by ID
export async function getCollectionById(id) {
    return await db.collections.get(id);
}

// Create a collection
export async function createCollection(collectionData) {
    return await db.collections.add(collectionData);
}

// Update a collection
export async function updateCollection(id, updates) {
    return await db.collections.update(id, {
        ...updates,
        updatedAt: Date.now(),
    });
}

// Delete a collection and its saved requests
export async function deleteCollection(id) {
    return await db.transaction(
        "rw",
        db.collections,
        db.savedRequests,
        async () => {
            await db.savedRequests
                .where("collectionId")
                .equals(id)
                .delete();

            return await db.collections.delete(id);
        }
    );
}
