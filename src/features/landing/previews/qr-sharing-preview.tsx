import { QrCode } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import shared from "./preview.module.css";
import styles from "./qr-sharing-preview.module.css";

/** Explains QR-code photo sharing for a single album. */
export function QrSharingPreview() {
  return (
    <Card className={cn(shared.card, styles.qrCard)}>
      <div className={styles.icon}>
        <QrCode size={44} aria-hidden="true" />
      </div>
      <div>
        <strong>QR photo sharing · Sangeet night</strong>
        <p>
          Anyone with the enabled QR can view and add photos to that album, with
          no account needed.
        </p>
      </div>
    </Card>
  );
}
