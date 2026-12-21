
import db from "../database/db";

// Get requests belonging to a collection
export async function getRequestsByCollection(collectionId) {
    const requests = await db.savedRequests
        .where("collectionId")
        .equals(collectionId)
        .toArray();

    return requests.sort(
        (a, b) => b.updatedAt - a.updatedAt
    );
}

// Get one saved request
export async function getSavedRequestById(id) {
    return await db.savedRequests.get(id);
}

// Create saved request
export async function createSavedRequest(requestData) {
    return await db.savedRequests.add(requestData);
}

// Update saved request
export async function updateSavedRequest(id, updates) {
    return await db.savedRequests.update(id, {
        ...updates,
        updatedAt: Date.now(),
    });
}

// Delete saved request
export async function deleteSavedRequest(id) {
    return await db.savedRequests.delete(id);
}
