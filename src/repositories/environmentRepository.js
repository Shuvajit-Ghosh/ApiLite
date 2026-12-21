
import db from "../database/db";

// Get all environments
export async function getAllEnvironments() {
    return await db.environments
        .orderBy("updatedAt")
        .reverse()
        .toArray();
}

// Get environment by ID
export async function getEnvironmentById(id) {
    return await db.environments.get(id);
}

// Create environment
export async function createEnvironmentRecord(data) {
    return await db.environments.add(data);
}

// Update environment
export async function updateEnvironmentRecord(id, updates) {
    return await db.environments.update(id, {
        ...updates,
        updatedAt: Date.now(),
    });
}

// Delete environment
export async function deleteEnvironmentRecord(id) {
    return await db.environments.delete(id);
}

// Get active environment
export async function getActiveEnvironmentRecord() {
    return await db.environments
        .where("isActive")
        .equals(true)
        .first();
}

// Set active environment
export async function setActiveEnvironmentRecord(id) {
    return await db.transaction(
        "rw",
        db.environments,
        async () => {
            if (id !== null) {
                const environment = await db.environments.get(id);

                if (!environment) {
                    throw new Error("Environment not found.");
                }
            }

            // Deactivate all environments
            await db.environments
                .toCollection()
                .modify({ isActive: false });

            // Activate selected environment
            if (id !== null) {
                await db.environments.update(id, {
                    isActive: true,
                    updatedAt: Date.now(),
                });
            }

            return id === null ? null : await db.environments.get(id);
        }
    );
}
