import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import shared from "../landing.module.css";
import styles from "./story-section.module.css";

export type StoryFeature = {
  icon: LucideIcon;
  label: string;
};

type StorySectionProps = {
  id: string;
  eyebrow: string;
  title: ReactNode;
  intro: ReactNode;
  features: readonly StoryFeature[];
  preview: ReactNode;
  /** Places the preview before the copy on wide screens. */
  reversed?: boolean;
  className?: string;
};

/** A two-column feature story: copy and bullet points beside a product preview. */
export function StorySection({
  id,
  eyebrow,
  title,
  intro,
  features,
  preview,
  reversed = false,
  className,
}: StorySectionProps) {
  const titleId = `${id}-title`;

  return (
    <section
      id={id}
      tabIndex={-1}
      className={cn(shared.section, className)}
      aria-labelledby={titleId}
    >
      <div
        className={cn(shared.wrap, styles.grid, reversed && styles.reversed)}
      >
        <div>
          <p className={shared.eyebrow}>{eyebrow}</p>
          <h2 id={titleId} className={shared.sectionTitle}>
            {title}
          </h2>
          <p className={shared.intro}>{intro}</p>
          <ul className={styles.features}>
            {features.map(({ icon: Icon, label }) => (
              <li key={label}>
                <Icon aria-hidden="true" /> {label}
              </li>
            ))}
          </ul>
        </div>
        {preview}
      </div>
    </section>
  );
}
