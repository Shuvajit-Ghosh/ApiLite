
import {
    getAllEnvironments,
    getEnvironmentById,
    createEnvironmentRecord,
    updateEnvironmentRecord,
    deleteEnvironmentRecord,
    getActiveEnvironmentRecord,
    setActiveEnvironmentRecord,
} from "../repositories/environmentRepository";

const MAX_NAME_LENGTH = 50;

function validateEnvironmentName(name) {
    if (typeof name !== "string") {
        throw new Error("Environment name must be text.");
    }

    const trimmedName = name.trim();

    if (!trimmedName) {
        throw new Error("Environment name cannot be empty.");
    }

    if (trimmedName.length > MAX_NAME_LENGTH) {
        throw new Error("Environment name cannot exceed 50 characters.");
    }

    return trimmedName;
}

function validateVariables(variables = []) {
    if (!Array.isArray(variables)) {
        throw new Error("Variables must be an array.");
    }

    const usedKeys = new Set();

    return variables.map((variable) => {
        const key = String(variable.key ?? "").trim();
        const value = String(variable.value ?? "");

        if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)) {
            throw new Error(`Invalid variable name: ${key}`);
        }

        const normalizedKey = key.toLowerCase();

        if (usedKeys.has(normalizedKey)) {
            throw new Error(`Duplicate variable: ${key}`);
        }

        usedKeys.add(normalizedKey);

        return {
            key,
            value,
            enabled: variable.enabled !== false,
        };
    });
}

// Check duplicate environment names
async function checkDuplicateName(name, excludeId = null) {
    const environments = await getAllEnvironments();

    const duplicate = environments.some(
        (environment) =>
            environment.id !== excludeId &&
            environment.name.toLowerCase() === name.toLowerCase()
    );

    if (duplicate) {
        throw new Error("An environment with this name already exists.");
    }
}

// Get all environments
export async function getEnvironments() {
    return await getAllEnvironments();
}

// Get one environment
export async function getEnvironment(id) {
    const environment = await getEnvironmentById(id);

    if (!environment) {
        throw new Error("Environment not found.");
    }

    return environment;
}

// Get active environment
export async function getActiveEnvironment() {
    return (await getActiveEnvironmentRecord()) ?? null;
}

// Create environment
export async function createEnvironment({ name, variables = [] }) {
    const environmentName = validateEnvironmentName(name);

    await checkDuplicateName(environmentName);

    const now = Date.now();

    const environmentData = {
        name: environmentName,
        variables: validateVariables(variables),
        isActive: false,
        createdAt: now,
        updatedAt: now,
    };

    const id = await createEnvironmentRecord(environmentData);

    return {
        id,
        ...environmentData,
    };
}

// Rename and update variables
export async function updateEnvironment(id, updates) {
    const existing = await getEnvironment(id);

    const name =
        updates.name === undefined
            ? existing.name
            : validateEnvironmentName(updates.name);

    const variables =
        updates.variables === undefined
            ? existing.variables
            : validateVariables(updates.variables);

    await checkDuplicateName(name, id);

    await updateEnvironmentRecord(id, {
        name,
        variables,
    });

    return {
        ...existing,
        name,
        variables,
        updatedAt: Date.now(),
    };
}

// Delete environment
export async function deleteEnvironment(id) {
    const existing = await getEnvironment(id);

    await deleteEnvironmentRecord(id);

    return existing;
}

// Activate environment
export async function activateEnvironment(id) {
    await getEnvironment(id);

    return await setActiveEnvironmentRecord(id);
}

// Deactivate active environment
export async function deactivateEnvironment() {
    return await setActiveEnvironmentRecord(null);
}
