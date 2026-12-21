const VARIABLE_PATTERN = /{{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*}}/g;

export class EnvironmentVariableError extends Error {
    constructor(message) {
        super(message);
        this.name = "EnvironmentVariableError";
    }
}

export function resolveVariables(value, variables = []) {
    if (typeof value !== "string") return value;

    const variableMap = new Map(
        variables
            .filter((variable) => variable.enabled !== false)
            .map((variable) => [
                variable.key,
                String(variable.value ?? ""),
            ])
    );

    return value.replace(VARIABLE_PATTERN, (match, key) => {
        if (!variableMap.has(key)) {
            throw new EnvironmentVariableError(
                `Environment variable "${key}" is missing or disabled.`
            );
        }

        return variableMap.get(key);
    });
}

export function resolveRequestConfig(config, environment) {
    const variables = environment?.variables ?? [];

    return {
        ...config,

        url: resolveVariables(config.url, variables),

        params: (config.params ?? []).map((param) => ({
            ...param,
            value: resolveVariables(String(param.value ?? ""), variables),
        })),

        headers: (config.headers ?? []).map((header) => ({
            ...header,
            value: resolveVariables(String(header.value ?? ""), variables),
        })),

        body: resolveVariables(config.body ?? "", variables),
    };
}
