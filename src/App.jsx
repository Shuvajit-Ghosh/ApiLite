
import { useRef, useState } from "react";
import { Sun } from "lucide-react";

import Sidebar from "./components/layout/Sidebar";
import RequestBuilder from "./components/request/RequestBuilder";
import ResponseViewer from "./components/response/ResponseViewer";

import { sendRequest } from "./services/requestService";

function App() {
  const [response, setResponse] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const abortControllerRef = useRef(null);

  async function handleSendRequest(config) {
    const controller = new AbortController();

    abortControllerRef.current = controller;

    setIsLoading(true);
    setError("");
    setResponse(null);

    try {
      const result = await sendRequest(config, { signal: controller.signal, });
      setResponse(result);

    } catch (error) {
      if (error.name === "AbortError") {
        setError("Request cancelled.");

      } else if (error instanceof TypeError) {
        setError("Unable to reach the API. Check your internet connection, URL, or the API's CORS permissions.");

      } else {
        setError(error.message || "Something went wrong.");
      }

    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsLoading(false);
      }
    }
  }

  function handleCancelRequest() {
    abortControllerRef.current?.abort();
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

          <RequestBuilder onSendRequest={handleSendRequest} onCancelRequest={handleCancelRequest} isLoading={isLoading} />

          {error && (
            <div role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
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
