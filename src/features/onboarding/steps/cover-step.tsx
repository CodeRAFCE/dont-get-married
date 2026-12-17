"use client";

import { RotateCw } from "lucide-react";
import { AlertAction } from "@/components/forms/alert-action";
import { FormAlert } from "@/components/forms/form-alert";
import { Button } from "@/components/ui/button";
import { COVER_UPLOADS_AVAILABLE } from "@/features/wedding/constants";
import { HelpText } from "../components/help-text";
import { StepFooter } from "../components/step-footer";
import { StepHeading } from "../components/step-heading";
import { FIELD_IDS } from "../constants";
import { COVER, FOOTER } from "../copy";
import type { CoverUpload } from "../hooks/use-cover-upload";
import shared from "../onboarding.module.css";
import { CoverDropzone } from "./cover-dropzone";
import { CoverUploadCard } from "./cover-upload-card";

type CoverStepProps = {
  cover: CoverUpload;
  onBack: () => void;
  onSkip: () => void;
  onNext: () => void;
};

/**
 * Step 2, optional: a workspace cover photo, stored as uploaded. While
 * uploads are unavailable it explains that and only offers Skip.
 */
export function CoverStep({ cover, onBack, onSkip, onNext }: CoverStepProps) {
  const uploading = cover.status === "uploading";
  const alert = cover.error ? { kind: "error" as const, ...cover.error } : null;

  return (
    <section className={shared.pane} aria-labelledby="step-2-heading">
      <StepHeading step={2} id="step-2-heading" />
      {COVER_UPLOADS_AVAILABLE ? (
        <div className={shared.form}>
          {cover.status === "none" ? (
            <CoverDropzone invalid={Boolean(cover.error)} onPick={cover.pick} />
          ) : (
            <CoverUploadCard cover={cover} />
          )}
          <div id={FIELD_IDS.coverError}>
            <FormAlert alert={alert} iconStyle="circle">
              {cover.error?.retry && (
                <AlertAction icon={RotateCw} onClick={cover.retry}>
                  {COVER.retry}
                </AlertAction>
              )}
            </FormAlert>
            <p className="sr-only" role="status">
              {cover.status === "done" ? COVER.uploaded : ""}
            </p>
          </div>
          <HelpText tone="info">{COVER.help}</HelpText>
        </div>
      ) : (
        <p>{COVER.unavailable}</p>
      )}
      <StepFooter onBack={onBack}>
        <Button
          variant="outline"
          size="cta"
          onClick={onSkip}
          disabled={uploading}
        >
          {FOOTER.skip}
        </Button>
        {COVER_UPLOADS_AVAILABLE && (
          <Button size="cta" onClick={onNext} disabled={uploading}>
            {FOOTER.continue}
          </Button>
        )}
      </StepFooter>
    </section>
  );
}
