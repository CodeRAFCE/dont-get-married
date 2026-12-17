"use client";

import { useEffect, useRef, useState } from "react";
import {
  removeWeddingCover,
  uploadWeddingCover,
} from "../client/onboarding-client";
import { COVER_ERRORS } from "../copy";
import { formatFileSize, validateCoverFile } from "../format";

export type CoverStatus = "none" | "uploading" | "done" | "failed";

type CoverError = { title: string; body: string; retry?: boolean };

/** A picked file with its local preview URL. */
type CoverPhoto = { file: File; previewUrl: string };

type Photos = {
  /** The cover the wedding has now. */
  saved: CoverPhoto | null;
  /** The photo being uploaded, or the last one that failed (kept for retry). */
  attempt: CoverPhoto | null;
};

type CoverState = Photos & {
  uploading: boolean;
  progress: number;
  error: CoverError | null;
  removing: boolean;
};

const NO_PHOTOS: Photos = { saved: null, attempt: null };

const EMPTY: CoverState = {
  ...NO_PHOTOS,
  uploading: false,
  progress: 0,
  error: null,
  removing: false,
};

function statusOf(state: CoverState): CoverStatus {
  if (state.uploading) return "uploading";
  if (state.saved) return "done";
  return state.attempt ? "failed" : "none";
}

/**
 * Picks, checks and uploads the wedding cover, with progress and retry. A
 * replacement keeps the saved cover until it succeeds, so cancelling or a
 * failed upload leaves the current cover in place.
 */
export function useCoverUpload() {
  const [state, setState] = useState<CoverState>(EMPTY);
  const controller = useRef<AbortController | null>(null);
  // Mirrors the photos in state so object URLs are revoked exactly once,
  // outside state updaters.
  const photos = useRef<Photos>(NO_PHOTOS);

  function setPhotos(patch: Partial<Photos>): Photos {
    const prev = photos.current;
    const next = { ...prev, ...patch };
    for (const old of [prev.saved, prev.attempt]) {
      if (old && old !== next.saved && old !== next.attempt) {
        URL.revokeObjectURL(old.previewUrl);
      }
    }
    photos.current = next;
    return next;
  }

  useEffect(
    () => () => {
      controller.current?.abort();
      const { saved, attempt } = photos.current;
      for (const photo of [saved, attempt]) {
        if (photo) URL.revokeObjectURL(photo.previewUrl);
      }
    },
    [],
  );

  async function upload(attempt: CoverPhoto) {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    const started = setPhotos({ attempt });
    setState((prev) => ({
      ...prev,
      ...started,
      uploading: true,
      progress: 0,
      error: null,
    }));
    const outcome = await uploadWeddingCover(
      attempt.file,
      (progress) =>
        setState((prev) =>
          prev.attempt === attempt ? { ...prev, progress } : prev,
        ),
      current.signal,
    );
    if (outcome === "cancelled") return;
    if (outcome === "uploaded") {
      const done = setPhotos({ saved: attempt, attempt: null });
      setState((prev) => ({ ...prev, ...done, uploading: false }));
      return;
    }
    const replacing = photos.current.saved !== null;
    setState((prev) => ({
      ...prev,
      uploading: false,
      error: {
        ...(replacing ? COVER_ERRORS.replace : COVER_ERRORS.upload),
        retry: true,
      },
    }));
  }

  function pick(file: File | undefined) {
    if (!file) return;
    const problem = validateCoverFile(file);
    if (problem) {
      setState((prev) => ({ ...prev, error: problem }));
      return;
    }
    void upload({ file, previewUrl: URL.createObjectURL(file) });
  }

  function retry() {
    const { attempt } = photos.current;
    if (attempt) void upload(attempt);
  }

  /** Stops or drops the attempt; any saved cover stays. */
  function cancel() {
    controller.current?.abort();
    controller.current = null;
    const kept = setPhotos({ attempt: null });
    setState((prev) => ({
      ...prev,
      ...kept,
      uploading: false,
      progress: 0,
      error: null,
    }));
  }

  async function remove() {
    if (!photos.current.saved) {
      cancel();
      return;
    }
    setState((prev) => ({ ...prev, removing: true, error: null }));
    const result = await removeWeddingCover();
    if (result.ok) {
      controller.current?.abort();
      setPhotos(NO_PHOTOS);
      setState(EMPTY);
      return;
    }
    setState((prev) => ({
      ...prev,
      removing: false,
      error: COVER_ERRORS.remove,
    }));
  }

  const status = statusOf(state);
  const shown = status === "done" ? state.saved : state.attempt;
  return {
    status,
    progress: state.progress,
    error: state.error,
    removing: state.removing,
    /** The photo on the card: the attempt while uploading or failed. */
    file: shown?.file ?? null,
    previewUrl: shown?.previewUrl ?? "",
    /** The wedding's current cover, kept while a replacement uploads. */
    savedUrl: state.saved?.previewUrl,
    sizeLabel: shown ? formatFileSize(shown.file.size) : "",
    pick,
    retry,
    cancel,
    remove: () => void remove(),
  };
}

export type CoverUpload = ReturnType<typeof useCoverUpload>;
