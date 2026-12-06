import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AccountAction } from "../components/account-action";
import shared from "../landing.module.css";
import { HeroShowcase } from "../previews/hero-showcase";
import styles from "./hero-section.module.css";

export function HeroSection() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={shared.wrap}>
        <p className={shared.eyebrow}>Wedding planning for Indian families</p>
        <h1 id="hero-title" className={cn(shared.display, styles.title)}>
          Every ceremony, every guest, <em>together</em> in one place.
        </h1>
        <p className={styles.intro}>
          Make My Marriage gives couples and families one shared space to plan
          each ceremony, invite every guest and keep every memory.
        </p>
        <div className={shared.actions}>
          <AccountAction intent="signup" size="xl" withArrow />
          <Button variant="outline" size="xl" asChild>
            <a href="#journey">Explore features</a>
          </Button>
        </div>
        <p className={styles.note}>
          <LockKeyhole size={16} aria-hidden="true" /> Your guests never need an
          account.
        </p>
        <HeroShowcase />
      </div>
    </section>
  );
}
