import { Heart } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ceremonyAlbums } from "./sample-wedding";
import shared from "./preview.module.css";
import styles from "./memories-preview.module.css";

/**
 * Grid of private ceremony albums. `id` lets the page anchor a section link
 * to this card.
 */
export function MemoriesPreview({ id }: { id?: string }) {
  return (
    <Card
      className={shared.card}
      id={id}
      tabIndex={id ? -1 : undefined}
      role="img"
      aria-label="Illustrative Memories gallery showing five private ceremony albums."
    >
      <div className={shared.panelHeading}>
        <strong>Memories</strong>
        <span>5 ceremony albums</span>
      </div>
      <ul className={styles.albums}>
        {ceremonyAlbums.map((name) => (
          <li key={name}>
            <span>{name}</span>
          </li>
        ))}
        <li>
          <span>
            <Heart size={14} aria-hidden="true" /> Family album
          </span>
        </li>
      </ul>
    </Card>
  );
}
