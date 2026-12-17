import { cn } from "@/lib/utils";
import styles from "./wedding-cover.module.css";

type WeddingCoverProps = {
  /** The uploaded photo; without one, the soft arch artwork shows. */
  imageUrl?: string;
  alt?: string;
  className?: string;
};

/** Workspace cover: the organisers' photo, or the arch design. */
export function WeddingCover({
  imageUrl,
  alt = "",
  className,
}: WeddingCoverProps) {
  return (
    <div className={cn(styles.cover, className)}>
      {imageUrl ? (
        // A local object URL; next/image cannot optimise it.
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.image} src={imageUrl} alt={alt} />
      ) : (
        <svg
          className={styles.art}
          viewBox="0 0 48 30"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6 30V16a9 9 0 0 1 18 0v14m-9 0V16a9 9 0 0 1 18 0v14m-9 0V16a9 9 0 0 1 18 0v14"
            stroke="currentColor"
            strokeWidth={0.9}
            strokeLinecap="round"
          />
        </svg>
      )}
    </div>
  );
}
