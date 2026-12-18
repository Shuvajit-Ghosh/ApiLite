
import { useState } from "react";
import { Sun } from "lucide-react";

import Sidebar from "./components/layout/Sidebar";
import RequestBuilder from "./components/request/RequestBuilder";
import ResponseViewer from "./components/response/ResponseViewer";

import { sendRequest } from "./services/requestService";

function App() {
  const [response, setResponse] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSendRequest(config) {
    setIsLoading(true);
    setError("");
    setResponse(null);

    try {
      const result = await sendRequest(config);

      setResponse(result);
    } catch (error) {
      console.error("API request failed:", error);

      if (error instanceof TypeError) {
        setError(
          "Network request failed. Check the URL, internet connection, or CORS permissions."
        );
      } else {
        setError(error.message || "Something went wrong.");
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50">

      <Sidebar />

      <main className="min-w-0 flex-1 ml-64">

        <header className="flex p-4 h-15 items-center justify-between gap-12 border-b border-slate-200 bg-white px-7">

          <div>
            <h1 className="font-semibold ">Welcome to ApiLite</h1>
            <p className="text-xs">Test your APIs here</p>
          </div>

          <Sun size={23} className="text-slate-700" />

        </header>

        <div className="space-y-6 p-6">

          <RequestBuilder
            onSendRequest={handleSendRequest}
            isLoading={isLoading}
          />

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <ResponseViewer response={response} />

        </div>

      </main>

    </div>
  );
}

export default App;
