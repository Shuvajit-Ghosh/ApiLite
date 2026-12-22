
import { useRef, useState, useEffect } from "react";
import { Sun } from "lucide-react";

import Sidebar from "./components/layout/Sidebar";
import RequestBuilder from "./components/request/RequestBuilder";
import ResponseViewer from "./components/response/ResponseViewer";

import { sendRequest } from "./services/requestService";
import { getCollections, createCollection, deleteCollection as deleteCollectionService, } from "./services/collectionService";
import { saveRequest, getCollectionRequests, getSavedRequest, renameSavedRequest, removeSavedRequest, } from "./services/savedRequestService";
import { getRequestHistory, removeHistoryEntry, clearRequestHistory, recordRequestHistory, } from "./services/historyService";
import HistoryPanel from "./components/history/HistoryPanel";

import { createCollectionExport, importCollectionFromJson, } from "./services/collectionTransferService";

function App() {
  const [response, setResponse] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [collections, setCollections] = useState([]);

  const abortControllerRef = useRef(null);

  const [savedRequestsByCollection, setSavedRequestsByCollection] = useState({});
  const [loadedRequest, setLoadedRequest] = useState(null);
  const [requestEditorKey, setRequestEditorKey] = useState(0);

  const [requestHistory, setRequestHistory] = useState([]);
  const [activeView, setActiveView] = useState("workspace");


  useEffect(() => {
    let isMounted = true;

    async function loadCollections() {
      try {
        const data = await getCollections();

        if (isMounted) {
          setCollections(data);
        }
      } catch (error) {
        console.error("Failed to load collections:", error);
      }
    }
    loadCollections();

    return () => {
      isMounted = false;
    };
  }, []);


  async function handleSendRequest(config) {
    setError("");
    setResponse(null);

    const controller = new AbortController();

    abortControllerRef.current = controller;
    setIsLoading(true);

    let historyEntry = null;

    try {
      const result = await sendRequest(config, {
        signal: controller.signal,
      });

      setResponse(result);

      historyEntry = {
        config,
        response: result,
      };
    } catch (error) {
      if (error.name === "AbortError") {
        setError("Request cancelled.");
      } else if (error instanceof TypeError) {
        setError(
          "Unable to reach the API. Check your URL, internet connection, or CORS permissions."
        );
      } else {
        setError(error.message || "Something went wrong.");
      }

      historyEntry = {
        config,
        error,
      };
    } finally {
      if (historyEntry) {
        try {
          await recordRequestHistory(historyEntry);
          await refreshHistory();
        } catch (historyError) {
          console.error(
            "Failed to update request history:",
            historyError
          );
        }
      }

      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsLoading(false);
      }
    }
  }

  function handleCancelRequest() {
    abortControllerRef.current?.abort();
  }


  async function handleCreateCollection(name) {
    const newCollection = await createCollection(name);

    setCollections((currentCollections) => [
      newCollection,
      ...currentCollections,
    ]);

    return newCollection;
  }


  async function handleSaveRequest(requestData) {
    const savedRequest = await saveRequest(requestData);

    setSavedRequestsByCollection((current) => ({
      ...current,
      [savedRequest.collectionId]: [
        ...(current[savedRequest.collectionId] ?? []),
        savedRequest,
      ],
    }));

    return savedRequest;
  }


  async function handleLoadCollectionRequests(collectionId) {
    const requests = await getCollectionRequests(collectionId);

    setSavedRequestsByCollection((current) => ({
      ...current,
      [collectionId]: requests,
    }));
  }


  async function handleLoadSavedRequest(requestId) {
    try {
      const request = await getSavedRequest(requestId);

      setLoadedRequest(request);
      setRequestEditorKey((current) => current + 1);

      setResponse(null);
      setError("");
    } catch (error) {
      setError(error.message || "Unable to load saved request.");
    }
  }


  async function handleDeleteCollection(collectionId) {
    // Delete from IndexedDB
    await deleteCollectionService(collectionId);

    // Update sidebar collections
    setCollections((current) =>
      current.filter(
        (collection) => collection.id !== collectionId
      )
    );

    // Remove its saved requests from application state
    setSavedRequestsByCollection((current) => {
      const updated = { ...current };

      delete updated[collectionId];

      return updated;
    });

    // Clear the editor if it contained a request
    // from the deleted collection.
    if (loadedRequest?.collectionId === collectionId) {
      setLoadedRequest(null);
      setRequestEditorKey((current) => current + 1);
      setResponse(null);
    }
  }


  async function handleRenameSavedRequest(requestId, newName, collectionId) {
    const updatedRequest = await renameSavedRequest(requestId, newName);

    setSavedRequestsByCollection((current) => ({
      ...current,
      [collectionId]: (current[collectionId] ?? []).map((request) => request.id === requestId
        ? { ...request, ...updatedRequest }
        : request),
    }));

    return updatedRequest;
  }

  async function handleDeleteSavedRequest(requestId, collectionId
  ) {
    await removeSavedRequest(requestId);

    setSavedRequestsByCollection((current) => ({
      ...current,
      [collectionId]: (current[collectionId] ?? []).filter((request) => request.id !== requestId),
    }));
  }

  useEffect(() => {
    let isMounted = true;

    async function loadHistory() {
      try {
        const records = await getRequestHistory();

        if (isMounted) {
          setRequestHistory(records);
        }
      } catch (error) {
        console.error("Unable to load request history:", error);
      }
    }

    loadHistory();

    return () => {
      isMounted = false;
    };
  }, []);

  async function refreshHistory() {
    const records = await getRequestHistory();
    setRequestHistory(records);
  }

  async function handleDeleteHistory(id) {
    await removeHistoryEntry(id);

    setRequestHistory((current) =>
      current.filter((item) => item.id !== id)
    );
  }

  async function handleClearHistory() {
    const confirmed = window.confirm(
      "Are you sure you want to clear all request history?"
    );

    if (!confirmed) return;

    await clearRequestHistory();
    setRequestHistory([]);
  }

  function handleLoadHistory(item) {
    setLoadedRequest({
      method: item.method,
      url: item.url,
      params: item.params ?? [],
      headers: item.headers ?? [],
      body: item.body ?? "",
    });

    setRequestEditorKey((current) => current + 1);

    setResponse(null);
    setError("");

    setActiveView("workspace");
  }


  async function handleExportCollection(collectionId) {
    try {
      const { fileName, json } =
        await createCollectionExport(collectionId);

      const blob = new Blob([json], {
        type: "application/json",
      });

      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = fileName;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);
      }, 1000);
    } catch (error) {
      console.error("Collection export failed:", error);
      window.alert(error.message || "Unable to export collection.");
    }
  }

  async function handleImportCollection(file) {
    const importedCollection =
      await importCollectionFromJson(file);

    setCollections((current) => [
      importedCollection,
      ...current,
    ]);

    return importedCollection;
  }


  return (
    <div className="flex min-h-screen bg-slate-50">

      <Sidebar collections={collections} onCreateCollection={handleCreateCollection}
        savedRequestsByCollection={savedRequestsByCollection}
        onLoadCollectionRequests={handleLoadCollectionRequests}
        onLoadSavedRequest={handleLoadSavedRequest}
        onRenameSavedRequest={handleRenameSavedRequest}
        onDeleteSavedRequest={handleDeleteSavedRequest}
        onDeleteCollection={handleDeleteCollection}
        activeView={activeView}
        onOpenHistory={() => setActiveView("history")}
        onOpenWorkspace={() => setActiveView("workspace")}
        onExportCollection={handleExportCollection}
        onImportCollection={handleImportCollection} />

      <main className="min-w-0 flex-1 ml-64">

        <header className="flex p-4 h-15 items-center justify-between gap-12 border-b border-slate-200 bg-white px-7">

          <div>
            <h1 className="font-semibold ">Welcome to ApiLite</h1>
            <p className="text-xs">Test your APIs here</p>
          </div>

          <Sun size={23} className="text-slate-700" />

        </header>

        <div className="space-y-6 p-6">
          {activeView === "history" ? (
            <HistoryPanel
              history={requestHistory}
              onLoadHistory={handleLoadHistory}
              onDeleteHistory={handleDeleteHistory}
              onClearHistory={handleClearHistory}
            />
          ) : (
            <>
              <RequestBuilder key={requestEditorKey}
                initialConfig={loadedRequest}
                onSendRequest={handleSendRequest}
                onCancelRequest={handleCancelRequest}
                isLoading={isLoading}
                collections={collections}
                onSaveRequest={handleSaveRequest}
              />

              {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {error}
                </div>
              )}

              <ResponseViewer response={response} />
            </>
          )}
        </div>

      </main>

    </div>
  );
}

export default App;
