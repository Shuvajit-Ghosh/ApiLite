
import { useState } from "react";
import { X, FolderPlus } from "lucide-react";

function CollectionModal({
    isOpen,
    onClose,
    onCreateCollection,
}) {
    const [name, setName] = useState("");
    const [error, setError] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    if (!isOpen) return null;

    async function handleSubmit(event) {
        event.preventDefault();

        const trimmedName = name.trim();

        if (!trimmedName) {
            setError("Please enter a collection name.");
            return;
        }

        if (trimmedName.length > 50) {
            setError("Collection name cannot exceed 50 characters.");
            return;
        }

        try {
            setIsSaving(true);
            setError("");

            await onCreateCollection(trimmedName);

            onClose();
        } catch (error) {
            setError(error.message || "Unable to create collection.");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-3 sm:items-center sm:p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isSaving) {
                    onClose();
                }
            }}
        >
            <div role="dialog"
                aria-modal="true"
                aria-labelledby="collection-modal-title"
                className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:max-h-[calc(100dvh-2rem)] sm:p-6" >
                <div className="mb-6 flex items-start justify-between">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                            <FolderPlus size={23} />
                        </div>

                        <div>
                            <h2 id="collection-modal-title"
                                className="text-lg font-semibold text-slate-900">
                                New Collection
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                Organize your API requests.
                            </p>
                        </div>
                    </div>

                    <button type="button"
                        onClick={onClose}
                        disabled={isSaving}
                        aria-label="Close modal"
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50">
                        <X size={19} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <label htmlFor="collection-name" className="mb-2 block text-sm font-medium text-slate-700">
                        Collection name
                    </label>

                    <input id="collection-name"
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="e.g. Users API"
                        maxLength={50}
                        autoFocus
                        disabled={isSaving}
                        className="h-12 w-full rounded-lg border border-slate-200 px-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50" />

                    <div className="mt-2 flex justify-between">
                        {error ? (
                            <p role="alert" className="text-xs text-red-600">
                                {error}
                            </p>
                        ) : (
                            <span />
                        )}

                        <span className="text-xs text-slate-400">
                            {name.length}/50
                        </span>
                    </div>

                    <div className="mt-7 flex justify-end gap-3">
                        <button type="button"
                            onClick={onClose}
                            disabled={isSaving}
                            className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50">
                            Cancel
                        </button>

                        <button type="submit"
                            disabled={isSaving || !name.trim()}
                            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                            {isSaving ? "Creating..." : "Create Collection"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default CollectionModal;
