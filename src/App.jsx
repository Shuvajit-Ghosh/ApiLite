import { useCallback, useEffect, useRef, useState } from "react";
import { Menu, Moon, Sun } from "lucide-react";

import Sidebar from "./components/layout/Sidebar";
import RequestBuilder from "./components/request/RequestBuilder";
import RequestTabs from "./components/request/RequestTabs";
import ResponseViewer from "./components/response/ResponseViewer";
import HistoryPanel from "./components/history/HistoryPanel";

import { sendRequest } from "./services/requestService";
import {
  createCollection,
  deleteCollection as deleteCollectionService,
  getCollections,
} from "./services/collectionService";
import {
  getCollectionRequests,
  getSavedRequest,
  removeSavedRequest,
  renameSavedRequest,
  saveRequest,
} from "./services/savedRequestService";
import {
  clearRequestHistory,
  getRequestHistory,
  recordRequestHistory,
  removeHistoryEntry,
} from "./services/historyService";
import {
  createCollectionExport,
  importCollectionFromJson,
} from "./services/collectionTransferService";
import {
  loadRequestWorkspace,
  saveRequestWorkspace,
} from "./services/requestTabService";

function getInitialTheme() {
  try {
    const savedTheme = window.localStorage.getItem("apilite-theme");
    return savedTheme === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

const DEFAULT_REQUEST_CONFIG = {
  method: "GET",
  url: "https://jsonplaceholder.typicode.com/posts",
  params: [{ id: "param-1", key: "limit", value: "5" }],
  headers: [],
  body: "",
  auth: { type: "none" },
};

function cloneRequestConfig(config = {}) {
  const cloneRows = (rows, prefix) =>
    (Array.isArray(rows) ? rows : []).map((row, index) => ({
      ...row,
      // History records from older versions did not persist editable row IDs.
      id: row?.id || `${prefix}-${index + 1}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      key: String(row?.key ?? ""),
      value: String(row?.value ?? ""),
    }));

  return {
    ...DEFAULT_REQUEST_CONFIG,
    ...config,
    params: cloneRows(config.params ?? DEFAULT_REQUEST_CONFIG.params, "param"),
    headers: cloneRows(config.headers ?? [], "header"),
    auth: { type: config.auth?.type ?? "none" },
  };
}

// Row IDs are UI keys, not request data, so omit them during dirty comparison.
function comparableRequestConfig(config) {
  const safe = cloneRequestConfig(config);
  const rows = (items) => items.map(({ key, value }) => ({ key, value }));

  return {
    method: safe.method,
    url: safe.url,
    params: rows(safe.params),
    headers: rows(safe.headers),
    body: safe.body,
    authType: safe.auth.type,
  };
}

function areRequestConfigsEqual(first, second) {
  return (
    JSON.stringify(comparableRequestConfig(first)) ===
    JSON.stringify(comparableRequestConfig(second))
  );
}

function createTabRecord(id, title, config = DEFAULT_REQUEST_CONFIG) {
  const requestConfig = cloneRequestConfig(config);

  return {
    id,
    title,
    initialConfig: requestConfig,
    baselineConfig: requestConfig,
    currentConfig: requestConfig,
    isDirty: false,
  };
}

function App() {
  const [collections, setCollections] = useState([]);
  const [savedRequestsByCollection, setSavedRequestsByCollection] = useState({});
  const [requestHistory, setRequestHistory] = useState([]);
  const [activeView, setActiveView] = useState("workspace");
  const [appError, setAppError] = useState("");
  const [theme, setTheme] = useState(getInitialTheme);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [requestTabs, setRequestTabs] = useState(() => [
    createTabRecord("request-1", "Request 1"),
  ]);
  const [activeRequestTabId, setActiveRequestTabId] = useState("request-1");
  const [responsesByTab, setResponsesByTab] = useState({});
  const [errorsByTab, setErrorsByTab] = useState({});
  const [loadingByTab, setLoadingByTab] = useState({});

  // Do not write the default tab until the stored workspace has been read.
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [workspaceLoadError, setWorkspaceLoadError] = useState("");
  const [workspaceSaveError, setWorkspaceSaveError] = useState("");
  const [workspaceLoadAttempt, setWorkspaceLoadAttempt] = useState(0);
  const [workspaceRevision, setWorkspaceRevision] = useState(0);

  const abortControllersRef = useRef(new Map());
  const closedTabsRef = useRef(new Set());
  const tabSequenceRef = useRef(2);
  const requestLabelSequenceRef = useRef(2);
  const saveQueueRef = useRef(Promise.resolve());
  const saveVersionRef = useRef(0);

  // Apply and remember the selected appearance for the next visit.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content",
      theme === "dark" ? "#0f172a" : "#2563eb"
    );

    try {
      window.localStorage.setItem("apilite-theme", theme);
    } catch (error) {
      console.warn("Unable to save theme preference:", error);
    }
  }, [theme]);

  // Load collections and request history independently so one failure does not block the other.
  useEffect(() => {
    let cancelled = false;

    getCollections()
      .then((data) => {
        if (!cancelled) setCollections(data);
      })
      .catch((error) => {
        console.error("Failed to load collections:", error);
        if (!cancelled) setAppError(error.message || "Unable to load collections.");
      });

    getRequestHistory()
      .then((records) => {
        if (!cancelled) setRequestHistory(records);
      })
      .catch((error) => console.error("Unable to load request history:", error));

    return () => {
      cancelled = true;
    };
  }, []);

  // Restore saved tabs before enabling workspace autosave.
  useEffect(() => {
    let cancelled = false;

    async function restoreWorkspace() {
      try {
        const workspace = await loadRequestWorkspace();
        if (cancelled) return;

        if (workspace.tabs.length > 0) {
          const restoredTabs = workspace.tabs.map((tab) => ({
            ...tab,
            initialConfig: cloneRequestConfig(tab.currentConfig),
            baselineConfig: cloneRequestConfig(tab.baselineConfig),
            currentConfig: cloneRequestConfig(tab.currentConfig),
          }));

          setRequestTabs(restoredTabs);
          setActiveRequestTabId(
            workspace.activeTabId ?? restoredTabs[0].id
          );
          // Remount editors after hydration, even if a restored ID matches the default tab ID.
          setWorkspaceRevision((revision) => revision + 1);

          // Generate IDs after the highest restored request-N ID.
          const nextNumber = restoredTabs.reduce((next, tab) => {
            const match = tab.id.match(/^request-(\d+)$/);
            return match ? Math.max(next, Number(match[1]) + 1) : next;
          }, 2);
          tabSequenceRef.current = nextNumber;

          // Restore the next visible Request N label independently from unique IDs.
          const nextLabelNumber = restoredTabs.reduce((next, tab) => {
            const match = tab.title.match(/^Request (\d+)$/);
            return match ? Math.max(next, Number(match[1]) + 1) : next;
          }, 2);
          requestLabelSequenceRef.current = nextLabelNumber;
        }

        setWorkspaceLoadError("");
        setWorkspaceReady(true);
      } catch (error) {
        console.error("Unable to restore request workspace:", error);
        if (!cancelled) {
          setWorkspaceLoadError(
            "ApiLite couldn't read saved tabs. Automatic saving is paused so existing browser data is not overwritten."
          );
        }
      }
    }

    restoreWorkspace();
    return () => {
      cancelled = true;
    };
  }, [workspaceLoadAttempt]);

  // Serialize debounced writes so an older snapshot cannot overwrite a newer one.
  useEffect(() => {
    if (!workspaceReady) return undefined;

    const version = ++saveVersionRef.current;
    const tabsSnapshot = requestTabs;
    const activeTabSnapshot = activeRequestTabId;

    const timer = window.setTimeout(() => {
      saveQueueRef.current = saveQueueRef.current
        .catch(() => undefined)
        .then(() => saveRequestWorkspace(tabsSnapshot, activeTabSnapshot))
        .then(() => {
          if (version === saveVersionRef.current) setWorkspaceSaveError("");
        })
        .catch((error) => {
          console.error("Unable to save request workspace:", error);
          if (version === saveVersionRef.current) {
            setWorkspaceSaveError(
              "Your latest tab changes couldn't be saved. Check browser storage and try again."
            );
          }
        });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [requestTabs, activeRequestTabId, workspaceReady]);

  // Capture the Map now; cleanup should not read a potentially changed ref later.
  useEffect(() => {
    const controllers = abortControllersRef.current;

    return () => {
      controllers.forEach((controller) => controller.abort());
      controllers.clear();
    };
  }, []);

  function refreshHistory() {
    return getRequestHistory().then(setRequestHistory);
  }

  function createRequestTab(title, config = DEFAULT_REQUEST_CONFIG) {
    const idNumber = tabSequenceRef.current++;
    const tabTitle = title || `Request ${requestLabelSequenceRef.current++}`;
    return createTabRecord(`request-${idNumber}`, tabTitle, config);
  }

  function handleCreateRequestTab() {
    const tab = createRequestTab();
    closedTabsRef.current.delete(tab.id);
    setRequestTabs((current) => [...current, tab]);
    setActiveRequestTabId(tab.id);
    setActiveView("workspace");
    setAppError("");
  }

  function handleRenameRequestTab(tabId, title) {
    setRequestTabs((current) =>
      current.map((tab) =>
        tab.id === tabId ? { ...tab, title: title.slice(0, 40) } : tab
      )
    );
  }

  function handleCloseRequestTab(tabId) {
    const tabIndex = requestTabs.findIndex((tab) => tab.id === tabId);
    if (tabIndex < 0) return;

    const controller = abortControllersRef.current.get(tabId);
    if (controller) {
      closedTabsRef.current.add(tabId);
      controller.abort();
      abortControllersRef.current.delete(tabId);
    }

    const remainingTabs = requestTabs.filter((tab) => tab.id !== tabId);

    if (remainingTabs.length === 0) {
      // Keep the replacement tab label stable; closing an empty tab should not
      // make the visible name climb from Request 1 to Request 2, Request 3, etc.
      // The internal ID remains unique so late responses cannot target the new tab.
      requestLabelSequenceRef.current = 2;
      const newTab = createRequestTab("Request 1");
      setRequestTabs([newTab]);
      setActiveRequestTabId(newTab.id);
    } else {
      setRequestTabs(remainingTabs);
      if (activeRequestTabId === tabId) {
        setActiveRequestTabId(remainingTabs[Math.max(0, tabIndex - 1)].id);
      }
    }

    setResponsesByTab((current) => {
      const next = { ...current };
      delete next[tabId];
      return next;
    });
    setErrorsByTab((current) => {
      const next = { ...current };
      delete next[tabId];
      return next;
    });
    setLoadingByTab((current) => {
      const next = { ...current };
      delete next[tabId];
      return next;
    });
  }

  const handleRequestConfigChange = useCallback((tabId, config) => {
    setRequestTabs((current) =>
      current.map((tab) => {
        if (tab.id !== tabId) return tab;

        const currentConfig = cloneRequestConfig(config);
        const baseline = tab.baselineConfig ?? tab.initialConfig;

        return {
          ...tab,
          currentConfig,
          isDirty: !areRequestConfigsEqual(baseline, currentConfig),
        };
      })
    );
  }, []);

  async function handleSendRequest(tabId, config) {
    if (closedTabsRef.current.has(tabId)) return;

    setErrorsByTab((current) => ({ ...current, [tabId]: "" }));
    setResponsesByTab((current) => ({ ...current, [tabId]: null }));

    const controller = new AbortController();
    abortControllersRef.current.set(tabId, controller);
    setLoadingByTab((current) => ({ ...current, [tabId]: true }));

    let historyEntry = null;

    try {
      const result = await sendRequest(config, { signal: controller.signal });

      if (!closedTabsRef.current.has(tabId)) {
        setResponsesByTab((current) => ({ ...current, [tabId]: result }));
      }
      historyEntry = { config, response: result };
    } catch (error) {
      if (!closedTabsRef.current.has(tabId)) {
        const message =
          error.name === "AbortError"
            ? "Request cancelled."
            : error instanceof TypeError
              ? "Unable to reach the API. Check the URL, internet connection, or CORS permissions."
              : error.message || "Something went wrong.";

        setErrorsByTab((current) => ({ ...current, [tabId]: message }));
      }
      historyEntry = { config, error };
    } finally {
      if (historyEntry) {
        try {
          await recordRequestHistory(historyEntry);
          await refreshHistory();
        } catch (error) {
          console.error("Failed to update request history:", error);
        }
      }

      if (abortControllersRef.current.get(tabId) === controller) {
        abortControllersRef.current.delete(tabId);
        if (!closedTabsRef.current.has(tabId)) {
          setLoadingByTab((current) => ({ ...current, [tabId]: false }));
        }
      }

      // A closed request no longer needs an entry in this guard set.
      closedTabsRef.current.delete(tabId);
    }
  }

  function handleCancelRequest(tabId) {
    abortControllersRef.current.get(tabId)?.abort();
  }

  async function handleCreateCollection(name) {
    const collection = await createCollection(name);
    setCollections((current) => [collection, ...current]);
    return collection;
  }

  async function handleSaveRequest(requestData, tabId) {
    const savedRequest = await saveRequest(requestData);
    const tab = requestTabs.find((item) => item.id === tabId);
    const authType = tab?.currentConfig?.auth?.type ?? "none";

    const baselineConfig = cloneRequestConfig({
      method: savedRequest.method,
      url: savedRequest.url,
      params: savedRequest.params,
      headers: savedRequest.headers,
      body: savedRequest.body,
      auth: { type: authType },
    });
    const currentConfig = cloneRequestConfig({
      ...requestData.config,
      auth: { type: authType },
    });

    setSavedRequestsByCollection((current) => ({
      ...current,
      [savedRequest.collectionId]: [
        ...(current[savedRequest.collectionId] ?? []),
        savedRequest,
      ],
    }));

    setRequestTabs((current) =>
      current.map((item) =>
        item.id === tabId
          ? {
            ...item,
            title: requestData.name.trim(),
            baselineConfig,
            currentConfig,
            initialConfig: currentConfig,
            isDirty: !areRequestConfigsEqual(baselineConfig, currentConfig),
          }
          : item
      )
    );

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
      const config = {
        method: request.method,
        url: request.url,
        params: request.params ?? [],
        headers: request.headers ?? [],
        body: request.body ?? "",
        auth: { type: "none" },
      };
      const tab = createRequestTab(request.name, config);

      setRequestTabs((current) => [...current, tab]);
      setActiveRequestTabId(tab.id);
      setActiveView("workspace");
      setMobileSidebarOpen(false);
      setAppError("");
    } catch (error) {
      console.error("Unable to load saved request:", error);
      setAppError(error.message || "Unable to load saved request.");
    }
  }

  async function handleDeleteCollection(collectionId) {
    await deleteCollectionService(collectionId);
    setCollections((current) => current.filter((item) => item.id !== collectionId));
    setSavedRequestsByCollection((current) => {
      const next = { ...current };
      delete next[collectionId];
      return next;
    });
  }

  async function handleRenameSavedRequest(requestId, newName, collectionId) {
    const updated = await renameSavedRequest(requestId, newName);
    setSavedRequestsByCollection((current) => ({
      ...current,
      [collectionId]: (current[collectionId] ?? []).map((request) =>
        request.id === requestId ? { ...request, ...updated } : request
      ),
    }));
    return updated;
  }

  async function handleDeleteSavedRequest(requestId, collectionId) {
    await removeSavedRequest(requestId);
    setSavedRequestsByCollection((current) => ({
      ...current,
      [collectionId]: (current[collectionId] ?? []).filter(
        (request) => request.id !== requestId
      ),
    }));
  }

  async function handleDeleteHistory(id) {
    await removeHistoryEntry(id);
    setRequestHistory((current) => current.filter((item) => item.id !== id));
  }

  async function handleClearHistory() {
    if (!window.confirm("Are you sure you want to clear all request history?")) return;
    await clearRequestHistory();
    setRequestHistory([]);
  }

  function handleLoadHistory(item) {
    const config = {
      method: item.method,
      url: item.url,
      params: item.params ?? [],
      headers: item.headers ?? [],
      body:
        item.body === "[Non-JSON body not saved]" ? "" : item.body ?? "",
      auth: { type: "none" },
    };
    const tab = createRequestTab(`${item.method} History`, config);

    setRequestTabs((current) => [...current, tab]);
    setActiveRequestTabId(tab.id);
    setActiveView("workspace");
    setMobileSidebarOpen(false);
    setAppError("");
  }

  async function handleExportCollection(collectionId) {
    try {
      const { fileName, json } = await createCollectionExport(collectionId);
      const blob = new Blob([json], { type: "application/json" });
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch (error) {
      console.error("Collection export failed:", error);
      window.alert(error.message || "Unable to export collection.");
    }
  }

  async function handleImportCollection(file) {
    const collection = await importCollectionFromJson(file);
    setCollections((current) => [collection, ...current]);
    return collection;
  }

  function handleRetryWorkspaceLoad() {
    setWorkspaceReady(false);
    setWorkspaceLoadError("");
    setWorkspaceLoadAttempt((attempt) => attempt + 1);
  }

  function handleOpenWorkspace() {
    setActiveView("workspace");
    setMobileSidebarOpen(false);
  }

  function handleOpenHistory() {
    setActiveView("history");
    setMobileSidebarOpen(false);
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <Sidebar
        collections={collections}
        onCreateCollection={handleCreateCollection}
        savedRequestsByCollection={savedRequestsByCollection}
        onLoadCollectionRequests={handleLoadCollectionRequests}
        onLoadSavedRequest={handleLoadSavedRequest}
        onRenameSavedRequest={handleRenameSavedRequest}
        onDeleteSavedRequest={handleDeleteSavedRequest}
        onDeleteCollection={handleDeleteCollection}
        activeView={activeView}
        onOpenHistory={handleOpenHistory}
        onOpenWorkspace={handleOpenWorkspace}
        onExportCollection={handleExportCollection}
        onImportCollection={handleImportCollection}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <main className="min-h-dvh min-w-0 overflow-x-hidden lg:ml-64">
        <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 py-3 sm:px-5 lg:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileSidebarOpen}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 lg:hidden"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">Welcome to ApiLite</h1>
              <p className="text-xs text-slate-500">Test your APIs here</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTheme((current) => current === "light" ? "dark" : "light")}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            className="flex h-10 shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
            <span className="hidden sm:inline">
              {theme === "light" ? "Dark mode" : "Light mode"}
            </span>
          </button>
        </header>

        {(appError || workspaceLoadError || workspaceSaveError) && (
          <div className="space-y-2 px-3 pt-3 sm:px-5 lg:px-6 lg:pt-4">
            {appError && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {appError}
              </p>
            )}
            {workspaceLoadError && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                <span>{workspaceLoadError}</span>
                <button type="button" onClick={handleRetryWorkspaceLoad} className="font-semibold underline">
                  Retry
                </button>
              </div>
            )}
            {workspaceSaveError && (
              <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                {workspaceSaveError}
              </p>
            )}
          </div>
        )}

        <div className="min-w-0 space-y-4 p-3 sm:space-y-5 sm:p-4 lg:space-y-6 lg:p-6">
          {/* Keep inactive views mounted so each request editor keeps its local state. */}
          <section hidden={activeView !== "workspace"} className="space-y-6">
            {!workspaceReady && !workspaceLoadError ? (
              <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-500">
                Restoring your request workspace...
              </p>
            ) : (
              <>
                <RequestTabs
                  tabs={requestTabs}
                  activeTabId={activeRequestTabId}
                  onActivate={setActiveRequestTabId}
                  onCreate={handleCreateRequestTab}
                  onClose={handleCloseRequestTab}
                  onRename={handleRenameRequestTab}
                />

                {requestTabs.map((tab) => (
                  <div
                    key={tab.id}
                    hidden={activeRequestTabId !== tab.id}
                    className="space-y-6"
                  >
                    <RequestBuilder
                      key={`${tab.id}-${workspaceRevision}`}
                      initialConfig={tab.currentConfig ?? tab.initialConfig}
                      tabId={tab.id}
                      onConfigChange={handleRequestConfigChange}
                      onSendRequest={(config) => handleSendRequest(tab.id, config)}
                      onCancelRequest={() => handleCancelRequest(tab.id)}
                      isLoading={Boolean(loadingByTab[tab.id])}
                      collections={collections}
                      onSaveRequest={(data) => handleSaveRequest(data, tab.id)}
                    />

                    {errorsByTab[tab.id] && (
                      <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {errorsByTab[tab.id]}
                      </div>
                    )}

                    <ResponseViewer response={responsesByTab[tab.id] ?? null} />
                  </div>
                ))}
              </>
            )}
          </section>

          <section hidden={activeView !== "history"}>
            <HistoryPanel
              history={requestHistory}
              onLoadHistory={handleLoadHistory}
              onDeleteHistory={handleDeleteHistory}
              onClearHistory={handleClearHistory}
            />
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;
