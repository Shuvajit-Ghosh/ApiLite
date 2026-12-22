
import { useState, useRef } from "react";

import { Code2, Play, Folder, History, Settings, Plus, ChevronDown, ChevronRight, FileText, Pencil, Trash2, Download, Upload } from "lucide-react";
import CollectionModal from "../collections/CollectionModal";
import RenameRequestModal from "../collections/RenameRequestModal";

function Sidebar({
    collections = [],
    onCreateCollection,
    savedRequestsByCollection = {},
    onLoadCollectionRequests,
    onLoadSavedRequest,
    onRenameSavedRequest,
    onDeleteSavedRequest,
    onDeleteCollection,
    activeView,
    onOpenHistory,
    onOpenWorkspace,
    onExportCollection,
    onImportCollection,
}) {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [expandedCollections, setExpandedCollections] = useState({});
    const [loadingCollectionId, setLoadingCollectionId] = useState(null);

    const [editingRequest, setEditingRequest] = useState(null);
    const [actionError, setActionError] = useState("");

    const importInputRef = useRef(null);
    const [actionMessage, setActionMessage] = useState("");

    async function handleToggleCollection(collectionId) {
        const isExpanded = Boolean(expandedCollections[collectionId]);

        setExpandedCollections((current) => ({
            ...current,
            [collectionId]: !isExpanded,
        }));

        const alreadyLoaded = Object.prototype.hasOwnProperty.call(
            savedRequestsByCollection,
            collectionId
        );

        if (!isExpanded && !alreadyLoaded) {
            try {
                setLoadingCollectionId(collectionId);

                await onLoadCollectionRequests?.(collectionId);
            } catch (error) {
                console.error("Unable to load collection requests:", error);
            } finally {
                setLoadingCollectionId(null);
            }
        }
    }

    async function handleDeleteRequest(request) {
        const confirmed = window.confirm(
            `Delete "${request.name}" from this collection?`
        );

        if (!confirmed) return;

        try {
            setActionError("");

            await onDeleteSavedRequest(
                request.id,
                request.collectionId
            );
        } catch (error) {
            setActionError(
                error.message || "Unable to delete request."
            );
        }
    }

    async function handleDeleteCollection(collection) {
        const confirmed = window.confirm(`Delete "${collection.name}" and all its saved requests?`);

        if (!confirmed) return;

        try {
            setActionError("");

            await onDeleteCollection(collection.id);

        } catch (error) {
            setActionError(
                error.message || "Unable to delete collection."
            );
        }
    }

    async function handleImportFileChange(event) {
        const file = event.target.files?.[0];

        if (!file) return;

        try {
            setActionError("");
            setActionMessage("");

            await onImportCollection(file);

            setActionMessage("Collection imported successfully.");
        } catch (error) {
            setActionError(
                error.message || "Unable to import collection."
            );
        } finally {
            event.target.value = "";
        }
    }


    return (
        <>
            <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 fixed inset-y-0 left-0 z-20">

                {/* Logo */}
                <div className="mb-10 flex items-center gap-3 px-2">
                    <div className="rounded-xl bg-blue-600 p-3 text-white">
                        <Code2 size={25} />
                    </div>

                    <div>
                        <h1 className="text-xl font-bold text-slate-900">
                            ApiLite
                        </h1>

                        <p className="text-xs text-slate-500">
                            API Testing Tool
                        </p>
                    </div>
                </div>

                {/* Main Navigation */}
                <nav className="space-y-2">
                    <button type="button"
                        onClick={onOpenWorkspace}
                        className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left font-medium transition ${activeView === "workspace"
                            ? "bg-blue-50 text-blue-600"
                            : "text-slate-600 hover:bg-slate-50"
                            }`}>
                        <Play size={19} />
                        <span>All Requests</span>
                    </button>
                </nav>

                {/* Collections */}
                <div className="mt-8">

                    <div className="mb-4 flex items-center justify-between px-2">
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Collections
                        </h2>

                        <div className="flex items-center gap-1">
                            <input
                                ref={importInputRef}
                                type="file"
                                accept=".json,application/json"
                                className="hidden"
                                onChange={handleImportFileChange}
                            />

                            <button
                                type="button"
                                onClick={() => importInputRef.current?.click()}
                                aria-label="Import collection"
                                title="Import collection"
                                className="rounded-md p-1 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
                            >
                                <Upload size={18} />
                            </button>

                            <button
                                type="button"
                                onClick={() => setIsModalOpen(true)}
                                aria-label="Create collection"
                                title="Create collection"
                                className="rounded-md p-1 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
                            >
                                <Plus size={19} />
                            </button>
                        </div>
                    </div>

                    <div className="space-y-2">
                        {collections.length > 0 ? (
                            collections.map((collection) => {
                                const isExpanded = Boolean(
                                    expandedCollections[collection.id]
                                );

                                const requests =
                                    savedRequestsByCollection[collection.id] ?? [];

                                return (
                                    <div key={collection.id}
                                        className="group"
                                    >
                                        <div className="flex items-center gap-1">

                                            {/* Expand Collection */}
                                            <button
                                                type="button"
                                                onClick={() => handleToggleCollection(collection.id)}
                                                className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-slate-600 transition hover:bg-slate-50"
                                            >
                                                {expandedCollections[collection.id] ? (
                                                    <ChevronDown size={16} />
                                                ) : (
                                                    <ChevronRight size={16} />
                                                )}

                                                <Folder
                                                    size={18}
                                                    className="shrink-0 text-blue-500"
                                                />

                                                <span className="truncate">
                                                    {collection.name}
                                                </span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => onExportCollection?.(collection.id)}
                                                aria-label={`Export ${collection.name}`}
                                                title="Export collection"
                                                className="rounded-md p-2 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                                            >
                                                <Download size={16} />
                                            </button>

                                            {/* Delete Collection */}
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteCollection(collection)}
                                                aria-label={`Delete ${collection.name}`}
                                                title="Delete collection"
                                                className="rounded-md p-2 text-slate-400 opacity-100 transition hover:bg-red-50 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                                            >
                                                <Trash2 size={16} />
                                            </button>

                                        </div>

                                        {isExpanded && (
                                            <div className="ml-5 mt-1 space-y-1 border-l border-slate-200 pl-3">

                                                {loadingCollectionId === collection.id ? (
                                                    <p className="px-2 py-2 text-xs text-slate-400">
                                                        Loading requests...
                                                    </p>
                                                ) : requests.length > 0 ? (

                                                    requests.map((request) => (
                                                        <div
                                                            key={request.id}
                                                            className="group flex items-center gap-1 rounded-md hover:bg-blue-50"
                                                        >
                                                            {/* Load Request */}
                                                            <button
                                                                type="button"
                                                                onClick={() => onLoadSavedRequest?.(request.id)}
                                                                className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left"
                                                            >
                                                                <span
                                                                    className={`w-10 shrink-0 text-[10px] font-bold ${request.method === "GET"
                                                                        ? "text-green-600"
                                                                        : request.method === "POST"
                                                                            ? "text-blue-600"
                                                                            : request.method === "PUT"
                                                                                ? "text-orange-600"
                                                                                : request.method === "PATCH"
                                                                                    ? "text-purple-600"
                                                                                    : "text-red-600"
                                                                        }`}
                                                                >
                                                                    {request.method}
                                                                </span>

                                                                <FileText
                                                                    size={14}
                                                                    className="shrink-0 text-slate-400"
                                                                />

                                                                <span className="truncate text-xs text-slate-600">
                                                                    {request.name}
                                                                </span>
                                                            </button>

                                                            {/* Rename and Delete Actions */}
                                                            <div className="flex shrink-0 items-center opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setEditingRequest(request)}
                                                                    aria-label={`Rename ${request.name}`}
                                                                    title="Rename request"
                                                                    className="rounded-md p-1.5 text-slate-400 hover:bg-white hover:text-blue-600"
                                                                >
                                                                    <Pencil size={14} />
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDeleteRequest(request)}
                                                                    aria-label={`Delete ${request.name}`}
                                                                    title="Delete request"
                                                                    className="rounded-md p-1.5 text-slate-400 hover:bg-white hover:text-red-600"
                                                                >
                                                                    <Trash2 size={14} />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))

                                                ) : (
                                                    <p className="px-2 py-2 text-xs text-slate-400">
                                                        No saved requests
                                                    </p>
                                                )}

                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        ) : (
                            <p className="px-3 py-2 text-xs text-slate-400">
                                No collections yet
                            </p>
                        )}
                    </div>

                    {actionError && (
                        <p role="alert" className="px-2 text-xs text-red-600">
                            {actionError}
                        </p>

                    )}

                    {actionMessage && (
                        <p className="px-2 text-xs text-green-600">
                            {actionMessage}
                        </p>
                    )}

                </div>

                {/* Bottom Navigation */}
                <div className="mt-auto space-y-2 border-t border-slate-200 pt-5">

                    <button type="button"
                        onClick={onOpenHistory}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition ${activeView === "history"
                            ? "bg-blue-50 text-blue-600"
                            : "text-slate-600 hover:bg-slate-50"
                            }`}  >
                        <History size={19} />
                        <span>History</span>
                    </button>

                    <button type="button"
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-slate-600 transition hover:bg-slate-50">
                        <Settings size={19} />
                        <span>Settings</span>
                    </button>


                    {/* Status */}
                    <div className="mt-5 rounded-xl bg-slate-50 p-4">
                        <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-green-500" />

                            <span className="text-sm font-medium text-slate-800">
                                Ready to test!
                            </span>
                        </div>

                        <p className="mt-1 pl-4 text-xs text-slate-500">
                            Build. Test. Explore.
                        </p>
                    </div>

                </div>

            </aside>

            {isModalOpen && (
                <CollectionModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onCreateCollection={onCreateCollection} />
            )}
            {editingRequest && (
                <RenameRequestModal request={editingRequest} onClose={() => setEditingRequest(null)}
                    onRenameRequest={async (requestId, newName) => {
                        await onRenameSavedRequest(
                            requestId,
                            newName,
                            editingRequest.collectionId
                        );
                    }}
                />
            )}
        </>
    );
}

export default Sidebar;
