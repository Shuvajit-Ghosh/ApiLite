import {
    getAllCollections,
    getCollectionById,
    createCollection as createCollectionRecord,
    deleteCollection as deleteCollectionRecord,
} from "../repositories/collectionRepository";
import { LIMITS } from "../constants/limits";

const MAX_NAME_LENGTH = 50;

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

async function validateCollectionAvailability(name) {
    const collections = await getAllCollections();
    const normalizedName = name.toLowerCase();

    if (collections.some((item) => item.name.trim().toLowerCase() === normalizedName)) {
        throw new Error("A collection with this name already exists.");
    }

    if (collections.length >= LIMITS.collections) {
        throw new Error(
            `You can create up to ${LIMITS.collections} collections. Delete an unused collection before creating another.`
        );
    }
}

export async function getCollections() {
    return getAllCollections();
}

export async function getCollection(id) {
    const collection = await getCollectionById(id);

    if (!collection) {
        throw new Error("Collection not found.");
    }

    return collection;
}

export async function createCollection(name) {
    const trimmedName = validateCollectionName(name);
    await validateCollectionAvailability(trimmedName);

    const now = Date.now();
    const collectionData = {
        name: trimmedName,
        createdAt: now,
        updatedAt: now,
    };

    const id = await createCollectionRecord(collectionData);
    return { id, ...collectionData };
}

export async function deleteCollection(id) {
    const existingCollection = await getCollection(id);
    await deleteCollectionRecord(id);
    return existingCollection;
}
