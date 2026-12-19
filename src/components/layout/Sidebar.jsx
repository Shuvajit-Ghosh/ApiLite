
import { Code2, Play, Folder, History, Settings, Plus, } from "lucide-react";

function Sidebar() {
    const collections = [
        "Users API",
        "Products API",
        "Authentication API",
    ];

    return (
        <aside className="flex h-screen w-64 flex-col border-r border-slate-200 bg-white px-4 py-5 fixed inset-y-0 left-0 z-20 ">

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

                <div className="flex items-center gap-3 rounded-lg bg-blue-50 px-4 py-3 font-medium text-blue-600">
                    <Play size={19} />
                    <span>All Requests</span>
                </div>

            </nav>

            {/* Collections */}
            <div className="mt-8">

                <div className="mb-4 flex items-center justify-between px-2">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Collections
                    </h2>

                    <Plus size={18} className="text-slate-500" />
                </div>

                <div className="space-y-2">
                    {collections.map((collection) => (
                        <div key={collection}
                            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50">
                            <Folder size={18} />
                            <span>{collection}</span>
                        </div>
                    ))}
                </div>

            </div>

            {/* Bottom Navigation */}
            <div className="mt-auto space-y-2 border-t border-slate-200 pt-5">

                <div className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-slate-600">
                    <History size={19} />
                    <span>History</span>
                </div>

                <div className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-slate-600">
                    <Settings size={19} />
                    <span>Settings</span>
                </div>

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
    );
}

export default Sidebar;
