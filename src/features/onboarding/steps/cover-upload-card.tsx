"use client";

import { Button } from "@/components/ui/button";
import { CoverFileButton } from "../components/cover-file-button";
import { FIELD_IDS } from "../constants";
import { COVER, coverMeta } from "../copy";
import type { CoverUpload } from "../hooks/use-cover-upload";
import styles from "./cover-upload-card.module.css";

/**
 * The photo on the card with its upload progress, or the way on: Replace and
 * Remove once uploaded, Choose another photo and Remove after a failure.
 */
export function CoverUploadCard({ cover }: { cover: CoverUpload }) {
  if (cover.status === "none" || !cover.file) return null;
  const { status } = cover;

  return (
    <div className={styles.card}>
      <div className={styles.image}>
        {/* A local object URL; next/image cannot optimise it. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cover.previewUrl} alt={COVER.imageAlt} />
      </div>
      <div className={styles.body}>
        <div className={styles.text}>
          <b>{cover.file.name}</b>
          <span>{coverMeta(status, cover.sizeLabel, cover.progress)}</span>
          {status === "uploading" && (
            <div
              className={styles.progress}
              role="progressbar"
              aria-label={COVER.progressLabel}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={cover.progress}
            >
              <span style={{ width: `${cover.progress}%` }} />
            </div>
          )}
        </div>
        {status === "uploading" ? (
          <Button variant="ghost" size="md" onClick={cover.cancel}>
            {COVER.cancel}
          </Button>
        ) : (
          <div className={styles.actions}>
            <CoverFileButton id={FIELD_IDS.coverReplace} onPick={cover.pick}>
              {status === "done" ? COVER.replace : COVER.chooseAnother}
            </CoverFileButton>
            <Button
              variant="ghost"
              size="md"
              disabled={cover.removing}
              onClick={cover.remove}
            >
              {COVER.remove}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
