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
            className="flex min-w-0 max-w-full items-center gap-1 overflow-x-auto overscroll-x-contain border-b border-slate-200 pb-px horizontal-scroll-clean"
        >
            {tabs.map((tab) => {
                const active = activeTabId === tab.id;
                const editing = editingTabId === tab.id;

                return (
                    <div
                        key={tab.id}
                        className={`flex min-w-0 shrink-0 items-center rounded-t-lg border-b-2 ${active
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
                                    className="m-1 h-9 w-28 rounded-md border border-blue-300 bg-white px-2 text-sm outline-none sm:w-36"
                                />
                                <button
                                    type="button"
                                    onClick={() => saveRename(tab.id)}
                                    aria-label="Save tab name"
                                    title="Save name"
                                    className="flex h-9 w-8 shrink-0 items-center justify-center rounded-md text-green-600 hover:bg-green-50"
                                >
                                    <Check size={15} />
                                </button>
                                <button
                                    type="button"
                                    onClick={cancelRename}
                                    aria-label="Cancel tab rename"
                                    title="Cancel"
                                    className="flex h-9 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100"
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
                                    className={`flex min-w-0 max-w-[58vw] items-center truncate px-3 py-3 text-sm font-medium sm:max-w-44 sm:px-4 ${active ? "text-blue-700" : "text-slate-600"
                                        }`}
                                >
                                    <span className="truncate">{tab.title}</span>
                                    {tab.isDirty && (
                                        <span
                                            aria-label="Unsaved changes"
                                            title="Unsaved changes"
                                            className="ml-2 inline-block h-2 w-2 shrink-0 rounded-full bg-blue-600"
                                        />
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => startRename(tab)}
                                    aria-label={`Rename ${tab.title}`}
                                    title="Rename tab"
                                    className="flex h-9 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-blue-100 hover:text-blue-600"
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
                            className="mr-1 flex h-9 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 sm:mr-2"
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
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600"
            >
                <Plus size={19} />
            </button>
        </div>
    );
}

export default RequestTabs;
