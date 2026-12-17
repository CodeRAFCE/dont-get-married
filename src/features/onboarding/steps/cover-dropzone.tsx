"use client";

import { useState, type DragEvent } from "react";
import { Image as ImageIcon, Upload } from "lucide-react";
import { CoverFileButton } from "../components/cover-file-button";
import { FIELD_IDS } from "../constants";
import { COVER } from "../copy";
import styles from "./cover-dropzone.module.css";

type CoverDropzoneProps = {
  invalid: boolean;
  onPick: (file: File | undefined) => void;
};

/** Drag-and-drop target with a real file picker inside. */
export function CoverDropzone({ invalid, onPick }: CoverDropzoneProps) {
  const [over, setOver] = useState(false);

  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    onPick(event.dataTransfer.files[0]);
  }

  return (
    <div
      className={styles.drop}
      data-over={over ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      <div className={styles.icon}>
        <ImageIcon aria-hidden="true" />
      </div>
      <b className={styles.title}>{COVER.dropTitle}</b>
      <p className={styles.hint}>{COVER.dropHint}</p>
      <CoverFileButton
        id={FIELD_IDS.coverFile}
        className={styles.pick}
        describedBy={invalid ? FIELD_IDS.coverError : undefined}
        onPick={onPick}
      >
        <Upload aria-hidden="true" />
        {COVER.choose}
      </CoverFileButton>
    </div>
  );
}
