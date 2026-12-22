
import { useState } from "react";
import { X, Pencil } from "lucide-react";

function RenameRequestModal({
    request,
    onClose,
    onRenameRequest,
}) {
    const [name, setName] = useState(request.name);
    const [error, setError] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();

        const trimmedName = name.trim();

        if (!trimmedName) {
            setError("Request name cannot be empty.");
            return;
        }

        if (trimmedName.length > 60) {
            setError("Request name cannot exceed 60 characters.");
            return;
        }

        try {
            setIsSaving(true);
            setError("");

            await onRenameRequest(request.id, trimmedName);

            onClose();
        } catch (error) {
            setError(error.message || "Unable to rename request.");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-3 sm:items-center sm:p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="rename-request-title"
                className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:max-h-[calc(100dvh-2rem)] sm:p-6"
            >
                <div className="mb-6 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                            <Pencil size={21} />
                        </div>

                        <div>
                            <h2
                                id="rename-request-title"
                                className="text-lg font-semibold text-slate-900"
                            >
                                Rename Request
                            </h2>
                            <p className="text-sm text-slate-500">
                                Change the name of your saved request.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSaving}
                        aria-label="Close modal"
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                    >
                        <X size={19} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <label
                        htmlFor="rename-request"
                        className="mb-2 block text-sm font-medium text-slate-700"
                    >
                        Request name
                    </label>

                    <input
                        id="rename-request"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        maxLength={60}
                        disabled={isSaving}
                        autoFocus
                        className="h-12 w-full rounded-lg border border-slate-200 px-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />

                    {error && (
                        <p role="alert" className="mt-2 text-sm text-red-600">
                            {error}
                        </p>
                    )}

                    <div className="mt-6 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSaving}
                            className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isSaving || !name.trim()}
                            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {isSaving ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default RenameRequestModal;
