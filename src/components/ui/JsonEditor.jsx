
import { useEffect, useLayoutEffect, useRef } from "react";

import { basicSetup, EditorView } from "codemirror";
import { json, jsonParseLinter } from "@codemirror/lang-json";
import { linter } from "@codemirror/lint";

import "./JsonEditor.css";

function JsonEditor({
    value = "",
    onChange,
    readOnly = false,
    height = "220px",
    language = "json",
}) {
    const editorRef = useRef(null);
    const viewRef = useRef(null);
    const onChangeRef = useRef(onChange);
    const valueRef = useRef(value);

    // Keep the latest callback without recreating the editor.
    useLayoutEffect(() => {
        onChangeRef.current = onChange;
        valueRef.current = value;
    }, [onChange, value]);

    // Initialize CodeMirror.
    useEffect(() => {
        if (!editorRef.current) return;

        const extensions = [
            basicSetup,
            EditorView.lineWrapping,
            EditorView.editable.of(!readOnly),
            EditorView.theme({
                "&": {
                    height: "100%",
                    fontSize: "13px",
                },
                ".cm-scroller": {
                    fontFamily:
                        "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                    overflow: "auto",
                },
                ".cm-content": {
                    padding: "14px 0",
                },
                ".cm-gutters": {
                    backgroundColor: "#f8fafc",
                    border: "none",
                    borderRight: "1px solid #e2e8f0",
                    color: "#94a3b8",
                },
                ".cm-activeLine": {
                    backgroundColor: "#f8fafc",
                },
                ".cm-activeLineGutter": {
                    backgroundColor: "#f1f5f9",
                },
            }),

            ...(language === "json"
                ? [json(), linter(jsonParseLinter())]
                : []),

            EditorView.updateListener.of((update) => {
                if (update.docChanged) {
                    onChangeRef.current?.(
                        update.state.doc.toString()
                    );
                }
            }),
        ];

        const view = new EditorView({
            doc: String(valueRef.current ?? ""),
            extensions,
            parent: editorRef.current,
        });

        viewRef.current = view;

        return () => {
            view.destroy();
            viewRef.current = null;
        };
    }, [readOnly, language]);

    // Synchronize editor when React receives a new value.
    useEffect(() => {
        const view = viewRef.current;

        if (!view) return;

        const nextValue = String(value ?? "");
        const currentValue = view.state.doc.toString();

        if (currentValue !== nextValue) {
            view.dispatch({
                changes: {
                    from: 0,
                    to: view.state.doc.length,
                    insert: nextValue,
                },
            });
        }
    }, [value]);

    return (
        <div className="json-editor-shell" style={{ height }}>
            <div ref={editorRef} />
        </div>
    );
}

export default JsonEditor;
