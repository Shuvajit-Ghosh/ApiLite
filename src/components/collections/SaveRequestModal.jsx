
import { useState } from "react";
import { X, BookmarkPlus } from "lucide-react";

function SaveRequestModal({
    isOpen,
    onClose,
    collections = [],
    config,
    onSaveRequest,
}) {
    const [name, setName] = useState("");
    const [collectionId, setCollectionId] = useState(
        String(collections[0]?.id ?? "")
    );

    const [error, setError] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    if (!isOpen) return null;

    async function handleSubmit(event) {
        event.preventDefault();

        if (!name.trim()) {
            setError("Please enter a request name.");
            return;
        }

        if (!collectionId) {
            setError("Please select a collection.");
            return;
        }

        try {
            setIsSaving(true);
            setError("");

            await onSaveRequest({
                collectionId: Number(collectionId),
                name: name.trim(),

                // Do not include authentication credentials.
                config: {
                    method: config.method,
                    url: config.url,
                    params: config.params,
                    headers: config.headers,
                    body: config.body,
                },
            });

            onClose();

        } catch (error) {
            setError(error.message || "Unable to save request.");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-3 sm:items-center sm:p-4"
            onMouseDown={(event) => {
                if (
                    event.target === event.currentTarget &&
                    !isSaving
                ) {
                    onClose();
                }
            }}>
            <div role="dialog"
                aria-modal="true"
                aria-labelledby="save-request-title"
                className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:max-h-[calc(100dvh-2rem)] sm:p-6" >
                {/* Modal Header */}
                <div className="mb-6 flex items-start justify-between">

                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                            <BookmarkPlus size={23} />
                        </div>

                        <div>
                            <h2 id="save-request-title" className="text-lg font-semibold text-slate-900" >
                                Save Request
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                Add this request to a collection.
                            </p>
                        </div>
                    </div>

                    <button type="button"
                        onClick={onClose}
                        disabled={isSaving}
                        aria-label="Close modal"
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" >
                        <X size={19} />
                    </button>

                </div>

                <form onSubmit={handleSubmit}>

                    {/* Request Name */}
                    <div className="mb-5">
                        <label htmlFor="request-name" className="mb-2 block text-sm font-medium text-slate-700" >
                            Request name
                        </label>

                        <input id="request-name"
                            type="text"
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            placeholder="e.g. Get all users"
                            maxLength={60}
                            disabled={isSaving}
                            className="h-12 w-full rounded-lg border border-slate-200 px-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                    </div>

                    {/* Collection Selection */}
                    <div className="mb-5">
                        <label htmlFor="collection-select" className="mb-2 block text-sm font-medium text-slate-700">
                            Select collection
                        </label>

                        <select id="collection-select"
                            value={collectionId}
                            onChange={(event) => setCollectionId(event.target.value)}
                            disabled={isSaving || collections.length === 0}
                            className="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm outline-none focus:border-blue-500">
                            <option value="">Choose a collection</option>

                            {collections.map((collection) => (
                                <option key={collection.id} value={collection.id}>
                                    {collection.name}
                                </option>
                            ))}
                        </select>

                    </div>

                    {collections.length === 0 && (
                        <p className="mb-4 text-sm text-amber-600">
                            Create a collection first using the + button in the sidebar.
                        </p>
                    )}

                    {error && (
                        <p role="alert" className="mb-4 text-sm text-red-600">
                            {error}
                        </p>
                    )}

                    <p className="mb-5 text-xs text-slate-500">
                        Authentication credentials are not saved. Common secret fields in
                        JSON bodies are redacted. Each collection can contain up to 100 saved requests.
                    </p>

                    {/* Actions */}
                    <div className="flex justify-end gap-3">

                        <button type="button"
                            onClick={onClose}
                            disabled={isSaving}
                            className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50" >
                            Cancel
                        </button>

                        <button type="submit"
                            disabled={isSaving || collections.length === 0 || !name.trim()}
                            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                            {isSaving ? "Saving..." : "Save Request"}
                        </button>

                    </div>

                </form>
            </div>
        </div>
    );
}

export default SaveRequestModal;
