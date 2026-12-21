
import { useState } from "react";
import { Globe, Plus, Trash2, Save, CheckCircle2, Circle, X, } from "lucide-react";

function EnvironmentEditor({
    environment,
    isActive,
    onActivate,
    onUpdate,
    onDelete,
}) {
    const [name, setName] = useState(environment.name);
    const [variables, setVariables] = useState(
        environment.variables ?? []
    );

    const [newKey, setNewKey] = useState("");
    const [newValue, setNewValue] = useState("");
    const [error, setError] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    function handleAddVariable() {
        const key = newKey.trim();

        if (!key) {
            setError("Please enter a variable name.");
            return;
        }

        const duplicate = variables.some(
            (variable) =>
                variable.key.toLowerCase() === key.toLowerCase()
        );

        if (duplicate) {
            setError("This variable already exists.");
            return;
        }

        setVariables((current) => [
            ...current,
            {
                key,
                value: newValue,
                enabled: true,
            },
        ]);

        setNewKey("");
        setNewValue("");
        setError("");
    }

    function updateVariable(index, field, value) {
        setVariables((current) =>
            current.map((variable, currentIndex) =>
                currentIndex === index
                    ? { ...variable, [field]: value }
                    : variable
            )
        );
    }

    function removeVariable(index) {
        setVariables((current) =>
            current.filter((_, currentIndex) => currentIndex !== index)
        );
    }

    async function handleSave() {
        try {
            setIsSaving(true);
            setError("");

            await onUpdate(environment.id, {
                name,
                variables,
            });
        } catch (error) {
            setError(error.message || "Unable to save environment.");
        } finally {
            setIsSaving(false);
        }
    }

    async function handleDelete() {
        const confirmed = window.confirm(
            `Delete the "${environment.name}" environment?`
        );

        if (!confirmed) return;

        try {
            setError("");
            await onDelete(environment.id);
        } catch (error) {
            setError(error.message || "Unable to delete environment.");
        }
    }

    async function handleActivate() {
        try {
            setError("");
            await onActivate(environment.id);
        } catch (error) {
            setError(error.message || "Unable to activate environment.");
        }
    }

    return (
        <div className="space-y-6">

            {/* Environment Name */}
            <div>
                <div className="mb-2 flex items-center justify-between">
                    <label
                        htmlFor="environment-name"
                        className="text-sm font-medium text-slate-700"
                    >
                        Environment name
                    </label>

                    {isActive && (
                        <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                            <CheckCircle2 size={15} />
                            Active
                        </span>
                    )}
                </div>

                <input
                    id="environment-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={50}
                    className="h-11 w-full rounded-lg border border-slate-200 px-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
            </div>

            {/* Variables */}
            <div>
                <div className="mb-3">
                    <h3 className="font-semibold text-slate-800">
                        Environment Variables
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                        Add reusable values for your API requests.
                    </p>
                </div>

                <div className="space-y-3">

                    {variables.map((variable, index) => (
                        <div
                            key={`${environment.id}-${index}`}
                            className="grid grid-cols-[1fr_1fr_36px_36px] gap-2"
                        >
                            <input
                                value={variable.key}
                                onChange={(event) =>
                                    updateVariable(index, "key", event.target.value)
                                }
                                placeholder="Variable name"
                                className="h-10 min-w-0 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
                            />

                            <input
                                value={variable.value}
                                onChange={(event) =>
                                    updateVariable(index, "value", event.target.value)
                                }
                                placeholder="Variable value"
                                className="h-10 min-w-0 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
                            />

                            <button
                                type="button"
                                onClick={() =>
                                    updateVariable(
                                        index,
                                        "enabled",
                                        !variable.enabled
                                    )
                                }
                                title={variable.enabled ? "Disable variable" : "Enable variable"}
                                aria-label={
                                    variable.enabled ? "Disable variable" : "Enable variable"
                                }
                                className="flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
                            >
                                {variable.enabled ? (
                                    <CheckCircle2 size={18} className="text-emerald-600" />
                                ) : (
                                    <Circle size={18} />
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => removeVariable(index)}
                                aria-label="Remove variable"
                                className="flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                                <X size={17} />
                            </button>
                        </div>
                    ))}

                    {/* Add Variable */}
                    <div className="grid grid-cols-[1fr_1fr_auto] gap-2 border-t border-slate-100 pt-4">

                        <input
                            value={newKey}
                            onChange={(event) => setNewKey(event.target.value)}
                            placeholder="New variable"
                            className="h-10 min-w-0 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
                        />

                        <input
                            value={newValue}
                            onChange={(event) => setNewValue(event.target.value)}
                            placeholder="Value"
                            className="h-10 min-w-0 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
                        />

                        <button
                            type="button"
                            onClick={handleAddVariable}
                            className="flex items-center justify-center gap-1 rounded-lg bg-blue-50 px-3 text-sm font-medium text-blue-600 hover:bg-blue-100"
                        >
                            <Plus size={17} />
                            Add
                        </button>

                    </div>
                </div>
            </div>

            {error && (
                <p role="alert" className="text-sm text-red-600">
                    {error}
                </p>
            )}

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">

                <button
                    type="button"
                    onClick={handleDelete}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                    <Trash2 size={17} />
                    Delete
                </button>

                <div className="flex flex-wrap gap-2">

                    {!isActive && (
                        <button
                            type="button"
                            onClick={handleActivate}
                            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Set Active
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={isSaving || !name.trim()}
                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        <Save size={16} />
                        {isSaving ? "Saving..." : "Save Changes"}
                    </button>

                </div>
            </div>

        </div>
    );
}

function EnvironmentPanel({
    environments = [],
    activeEnvironmentId = null,
    onCreateEnvironment,
    onUpdateEnvironment,
    onActivateEnvironment,
    onDeleteEnvironment,
}) {
    const [newName, setNewName] = useState("");
    const [selectedId, setSelectedId] = useState(null);
    const [error, setError] = useState("");
    const [isCreating, setIsCreating] = useState(false);

    const selectedEnvironment =
        environments.find((item) => item.id === selectedId) ??
        environments.find((item) => item.id === activeEnvironmentId) ??
        environments[0] ??
        null;

    async function handleCreate(event) {
        event.preventDefault();

        if (!newName.trim()) {
            setError("Please enter an environment name.");
            return;
        }

        try {
            setIsCreating(true);
            setError("");

            const created = await onCreateEnvironment(newName.trim());

            setSelectedId(created.id);
            setNewName("");
        } catch (error) {
            setError(error.message || "Unable to create environment.");
        } finally {
            setIsCreating(false);
        }
    }

    return (
        <section className="space-y-6">

            {/* Page Header */}
            <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                    <Globe size={23} />
                </div>

                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Environments
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Manage variables for different API environments.
                    </p>
                </div>
            </div>

            {/* Create Environment */}
            <form
                onSubmit={handleCreate}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row"
            >
                <input
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    placeholder="New environment name (e.g. Development)"
                    maxLength={50}
                    className="h-11 min-w-0 flex-1 rounded-lg border border-slate-200 px-4 text-sm outline-none focus:border-blue-500"
                />

                <button
                    type="submit"
                    disabled={isCreating || !newName.trim()}
                    className="flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                    <Plus size={17} />
                    Create Environment
                </button>
            </form>

            {error && (
                <p role="alert" className="text-sm text-red-600">
                    {error}
                </p>
            )}

            {/* Environment List and Editor */}
            <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">

                <div className="space-y-2">
                    <h2 className="mb-3 text-sm font-semibold text-slate-700">
                        Your Environments
                    </h2>

                    {environments.length > 0 ? (
                        environments.map((environment) => {
                            const selected =
                                selectedEnvironment?.id === environment.id;

                            return (
                                <button
                                    key={environment.id}
                                    type="button"
                                    onClick={() => setSelectedId(environment.id)}
                                    className={`w-full rounded-xl border p-4 text-left transition ${selected
                                        ? "border-blue-300 bg-blue-50"
                                        : "border-slate-200 bg-white hover:border-slate-300"
                                        }`}
                                >
                                    <span className="flex items-center justify-between gap-2">
                                        <span className="truncate text-sm font-semibold text-slate-800">
                                            {environment.name}
                                        </span>

                                        {environment.id === activeEnvironmentId && (
                                            <CheckCircle2
                                                size={17}
                                                className="shrink-0 text-emerald-600"
                                            />
                                        )}
                                    </span>

                                    <span className="mt-1 block text-xs text-slate-500">
                                        {environment.variables?.length ?? 0} variables
                                    </span>
                                </button>
                            );
                        })
                    ) : (
                        <p className="rounded-xl border border-dashed border-slate-200 bg-white p-5 text-sm text-slate-400">
                            No environments created yet.
                        </p>
                    )}
                </div>

                <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-5">

                    {selectedEnvironment ? (
                        <EnvironmentEditor
                            key={selectedEnvironment.id}
                            environment={selectedEnvironment}
                            isActive={selectedEnvironment.id === activeEnvironmentId}
                            onActivate={onActivateEnvironment}
                            onUpdate={onUpdateEnvironment}
                            onDelete={async (id) => {
                                await onDeleteEnvironment(id);
                                setSelectedId(null);
                            }}
                        />
                    ) : (
                        <div className="flex min-h-64 items-center justify-center text-center text-sm text-slate-400">
                            Create or select an environment to manage its variables.
                        </div>
                    )}

                </div>
            </div>
        </section>
    );
}

export default EnvironmentPanel;
