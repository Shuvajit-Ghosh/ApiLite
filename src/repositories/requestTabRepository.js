import db from "../database/db";

export function getAllRequestTabs() {
    return db.requestTabs.orderBy("position").toArray();
}

// Replacing the workspace in one transaction prevents half-saved tab lists.
export function replaceAllRequestTabs(tabs) {
    return db.transaction("rw", db.requestTabs, async () => {
        await db.requestTabs.clear();

        if (tabs.length > 0) {
            await db.requestTabs.bulkPut(tabs);
        }
    });
}
