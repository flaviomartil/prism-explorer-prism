"use client";

import { useState, useTransition } from "react";
import { decodeXdrAction } from "@/lib/actions";
import type { XdrDecodeResult, XdrTypeName, XdrTypeSelection } from "@/lib/xdr";
import { CANDIDATE_XDR_TYPES, isXdrTypeName } from "@/lib/xdr/candidates";

type DecodeState = XdrDecodeResult | { error: string } | null;

interface Props {
  /** Blob from the ?input= query param, so a decode can be linked to. */
  initialInput?: string;
  initialResult?: DecodeState;
  /** Type chosen in the ?type= query param; defaults to auto-detect. */
  initialType?: XdrTypeSelection;
}

/**
 * Blobs beyond this length aren't written to the URL. A transaction envelope
 * is usually a few hundred bytes, but there's no upper bound on XDR, and a URL
 * long enough to be rejected by a proxy is worse than no link at all.
 */
const MAX_LINKABLE_LENGTH = 3000;

export default function XdrDecoder({
  initialInput = "",
  initialResult = null,
  initialType = "auto",
}: Props) {
  const [input, setInput] = useState(initialInput);
  const [result, setResult] = useState<DecodeState>(initialResult);
  const [selectedType, setSelectedType] = useState<XdrTypeSelection>(
    initialType === "auto" || isXdrTypeName(initialType) ? initialType : "auto"
  );
  // The type the decode on screen was actually run with, so the result
  // header keeps saying "selected type" after the selector is changed but
  // before the next decode runs.
  const [decodedWithType, setDecodedWithType] =
    useState<XdrTypeSelection>(selectedType);
  const [decodedInput, setDecodedInput] = useState(initialInput);
  const [pending, startTransition] = useTransition();

  /**
   * Keep the address bar in step with what's on screen, so a decode can be
   * shared or reloaded. replaceState rather than a router navigation: the
   * result is already rendered, and re-fetching the page to show what's
   * already there would just make the input flicker.
   */
  function syncUrl(value: string, type: XdrTypeSelection) {
    const url = new URL(window.location.href);
    if (value && value.length <= MAX_LINKABLE_LENGTH) {
      url.searchParams.set("input", value);
    } else {
      url.searchParams.delete("input");
    }
    if (type !== "auto") {
      url.searchParams.set("type", type);
    } else {
      url.searchParams.delete("type");
    }
    window.history.replaceState(null, "", url);
  }

  function runDecode(value: string, type: XdrTypeSelection) {
    startTransition(async () => {
      setDecodedWithType(type);
      setDecodedInput(value.trim());
      setResult(await decodeXdrAction(value, type));
      syncUrl(value.trim(), type);
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    runDecode(input, selectedType);
  }

  function handleCandidateSelect(candidate: XdrTypeName) {
    setSelectedType(candidate);
    runDecode(decodedInput || input, candidate);
  }

  function handleClear() {
    setInput("");
    setResult(null);
    setSelectedType("auto");
    setDecodedWithType("auto");
    setDecodedInput("");
    syncUrl("", "auto");
  }

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <label
          htmlFor="xdr-input"
          className="block text-xs font-mono text-prism-muted mb-2"
        >
          XDR Data
        </label>
        <textarea
          id="xdr-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
          rows={6}
          placeholder="AAAAAgAAAAA…"
          className="w-full bg-prism-surface border border-prism-border rounded-xl px-3 py-3 text-xs font-mono outline-none focus:border-prism-accent resize-y break-all"
        />
        <div className="flex flex-wrap items-end gap-3 mt-3">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="xdr-type"
              className="text-xs font-mono text-prism-muted"
            >
              Type
            </label>
            <select
              id="xdr-type"
              value={selectedType}
              onChange={(e) =>
                setSelectedType(e.target.value as XdrTypeSelection)
              }
              className="bg-prism-surface border border-prism-border rounded-lg px-2 py-2 text-xs font-mono outline-none focus:border-prism-accent"
            >
              <option value="auto">Auto-detect</option>
              {CANDIDATE_XDR_TYPES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={pending}
            className="bg-prism-accent text-prism-on-accent px-4 py-2 rounded-lg text-xs font-medium hover:opacity-90 transition disabled:opacity-50"
          >
            {pending ? "Decoding…" : "Decode"}
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="border border-prism-border px-4 py-2 rounded-lg text-xs font-medium text-prism-muted hover:text-prism-strong transition"
          >
            Clear
          </button>
        </div>
      </form>

      {result && (
        <div className="mt-5" aria-live="polite">
          {"error" in result ? (
            <p className="text-prism-red text-sm">{result.error}</p>
          ) : (
            <div className="rounded-xl border border-prism-border bg-prism-surface p-5">
              <div className="flex items-center gap-3 mb-4">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-prism-green/20 text-prism-green">
                  {result.type}
                </span>
                <span className="text-xs text-prism-muted">
                  {decodedWithType === "auto"
                    ? "detected type"
                    : "selected type"}
                </span>
              </div>
              {result.candidates && result.candidates.length > 1 && (
                <div className="mb-4">
                  <p className="text-xs text-prism-muted mb-2">
                    This blob round-trips as more than one type:{" "}
                    {result.candidates.join(", ")}. Pick one to decode it that
                    way instead.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.candidates.map((candidate) => (
                      <button
                        key={candidate}
                        type="button"
                        disabled={pending || candidate === result.type}
                        aria-current={
                          candidate === result.type ? "true" : undefined
                        }
                        onClick={() => handleCandidateSelect(candidate)}
                        className="border border-prism-border px-2 py-1 rounded-lg text-xs font-mono text-prism-muted hover:text-prism-strong transition disabled:opacity-50"
                      >
                        {candidate}
                        {candidate === result.type ? " (current)" : ""}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {result.partial ? (
                <p className="text-xs text-prism-red">
                  Partially decoded: Prism recognized this as {result.type}, but
                  couldn&apos;t read its fields, so none are shown.
                </p>
              ) : (
                <dl className="space-y-3">
                  {result.fields.map((field) => (
                    <div
                      key={field.label}
                      className="grid grid-cols-[10rem_1fr] gap-3 items-start"
                    >
                      <dt className="text-xs text-prism-muted">
                        {field.label}
                      </dt>
                      <dd className="text-xs font-mono break-all whitespace-pre-wrap">
                        {field.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
