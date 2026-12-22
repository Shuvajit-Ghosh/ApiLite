import { useState } from "react";
import { Check, Pencil, Plus, X } from "lucide-react";

function RequestTabs({
    tabs,
    activeTabId,
    onActivate,
    onCreate,
    onClose,
    onRename,
}) {
    const [editingTabId, setEditingTabId] = useState(null);
    const [editingName, setEditingName] = useState("");

    function startRename(tab) {
        setEditingTabId(tab.id);
        setEditingName(tab.title);
    }

    function cancelRename() {
        setEditingTabId(null);
        setEditingName("");
    }

    function saveRename(tabId) {
        const nextName = editingName.trim();
        if (nextName) onRename(tabId, nextName);
        cancelRename();
    }

    return (
        <div
            role="tablist"
            aria-label="Request tabs"
            className="flex items-center gap-2 overflow-x-auto border-b border-slate-200"
        >
            {tabs.map((tab) => {
                const active = activeTabId === tab.id;
                const editing = editingTabId === tab.id;

                return (
                    <div
                        key={tab.id}
                        className={`flex shrink-0 items-center rounded-t-lg border-b-2 ${active
                                ? "border-blue-600 bg-blue-50"
                                : "border-transparent bg-white hover:bg-slate-50"
                            }`}
                    >
                        {editing ? (
                            <>
                                <input
                                    autoFocus
                                    value={editingName}
                                    onChange={(event) => setEditingName(event.target.value)}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter") saveRename(tab.id);
                                        if (event.key === "Escape") cancelRename();
                                    }}
                                    maxLength={40}
                                    aria-label="Request tab name"
                                    className="m-1 w-32 rounded-md border border-blue-300 bg-white px-2 py-2 text-sm outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={() => saveRename(tab.id)}
                                    aria-label="Save tab name"
                                    title="Save name"
                                    className="rounded-md p-1 text-green-600 hover:bg-green-50"
                                >
                                    <Check size={15} />
                                </button>
                                <button
                                    type="button"
                                    onClick={cancelRename}
                                    aria-label="Cancel tab rename"
                                    title="Cancel"
                                    className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
                                >
                                    <X size={15} />
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => onActivate(tab.id)}
                                    title={tab.title}
                                    className={`max-w-44 truncate px-4 py-3 text-sm font-medium ${active ? "text-blue-700" : "text-slate-600"
                                        }`}
                                >
                                    {tab.title}
                                    {tab.isDirty && (
                                        <span
                                            aria-label="Unsaved changes"
                                            title="Unsaved changes"
                                            className="ml-2 inline-block h-2 w-2 rounded-full bg-blue-600"
                                        />
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => startRename(tab)}
                                    aria-label={`Rename ${tab.title}`}
                                    title="Rename tab"
                                    className="rounded-md p-1 text-slate-400 hover:bg-blue-100 hover:text-blue-600"
                                >
                                    <Pencil size={13} />
                                </button>
                            </>
                        )}

                        <button
                            type="button"
                            onClick={() => onClose(tab.id)}
                            aria-label={`Close ${tab.title}`}
                            title="Close tab"
                            className="mr-2 rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                            <X size={14} />
                        </button>
                    </div>
                );
            })}

            <button
                type="button"
                onClick={onCreate}
                aria-label="New request"
                title="New request"
                className="flex shrink-0 items-center justify-center rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
            >
                <Plus size={19} />
            </button>
        </div>
    );
}

export default RequestTabs;
