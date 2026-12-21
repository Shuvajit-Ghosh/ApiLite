
import {
    getAllCollections,
    getCollectionById,
    createCollection as createCollectionRecord,
    updateCollection,
    deleteCollection as deleteCollectionRecord,
} from "../repositories/collectionRepository";

const MAX_NAME_LENGTH = 50;

// Validate collection name
function validateCollectionName(name) {
    if (typeof name !== "string") {
        throw new Error("Collection name must be text.");
    }

    const trimmedName = name.trim();

    if (!trimmedName) {
        throw new Error("Collection name cannot be empty.");
    }

    if (trimmedName.length > MAX_NAME_LENGTH) {
        throw new Error(`Collection name cannot exceed ${MAX_NAME_LENGTH} characters.`);
    }

    return trimmedName;
}

// Check for duplicate collection names
async function checkDuplicateName(name, excludeId = null) {
    const collections = await getAllCollections();

    const normalizedName = name.toLowerCase();

    const duplicate = collections.some((collection) => {
        return (
            collection.id !== excludeId &&
            collection.name.trim().toLowerCase() === normalizedName
        );
    });

    if (duplicate) {
        throw new Error("A collection with this name already exists.");
    }
}

// Get all collections
export async function getCollections() {
    return await getAllCollections();
}

// Get collection by ID
export async function getCollection(id) {
    const collection = await getCollectionById(id);

    if (!collection) {
        throw new Error("Collection not found.");
    }

    return collection;
}

// Create collection
export async function createCollection(name) {
    const trimmedName = validateCollectionName(name);

    await checkDuplicateName(trimmedName);

    const now = Date.now();

    const collectionData = {
        name: trimmedName,
        createdAt: now,
        updatedAt: now,
    };

    const id = await createCollectionRecord(collectionData);

    return {
        id,
        ...collectionData,
    };
}

// Rename collection
export async function renameCollection(id, newName) {
    const existingCollection = await getCollection(id);

    const trimmedName = validateCollectionName(newName);

    await checkDuplicateName(trimmedName, id);

    const updatedAt = Date.now();

    await updateCollection(id, {
        name: trimmedName,
        updatedAt,
    });

    return {
        ...existingCollection,
        name: trimmedName,
        updatedAt,
    };
}

// Delete collection
export async function deleteCollection(id) {
    const existingCollection = await getCollection(id);

    await deleteCollectionRecord(id);

    return existingCollection;
}
