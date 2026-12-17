
import { Sun } from "lucide-react";

import Sidebar from "./components/layout/Sidebar";
import RequestBuilder from "./components/request/RequestBuilder";
import ResponseViewer from "./components/response/ResponseViewer";

function App() {
  return (
    <div className="flex min-h-screen bg-slate-50">

      {/* Sidebar */}
      <Sidebar />

      {/* Main Workspace */}
      <main className="min-w-0 flex-1 ml-64">

        {/* Top Bar */}
        <header className="flex p-4 h-15 items-center justify-between gap-12 border-b border-slate-200 bg-white px-7">

          <div>
            <h1 className="font-semibold ">Welcome to ApiLite</h1>
            <p className="text-xs">Test your APIs here</p>
          </div>

          <Sun size={23} className="text-slate-700" />

        </header>

        {/* Workspace Content */}
        <div className="space-y-6 p-6">

          <RequestBuilder />

          <ResponseViewer />

        </div>

      </main>

    </div>
  );
}

export default App;
