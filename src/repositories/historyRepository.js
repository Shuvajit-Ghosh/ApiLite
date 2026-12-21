
import db from "../database/db";

// Get recent history entries
export async function getAllHistory(limit = 100) {
    return await db.requestHistory
        .orderBy("createdAt")
        .reverse()
        .limit(limit)
        .toArray();
}

// Create history entry
export async function createHistoryEntry(historyData) {
    return await db.requestHistory.add(historyData);
}

// Delete one history entry
export async function deleteHistoryEntry(id) {
    return await db.requestHistory.delete(id);
}

// Delete all history
export async function clearAllHistory() {
    return await db.requestHistory.clear();
}
