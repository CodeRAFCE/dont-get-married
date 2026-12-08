import Link from "next/link";
import shared from "../auth.module.css";

type SwitchPromptProps = { prompt: string; linkLabel: string; href: string };

/** "New to Make My Marriage? Create an account" style link between screens. */
export function SwitchPrompt({ prompt, linkLabel, href }: SwitchPromptProps) {
  return (
    <p className="mt-5 text-center text-[0.9375rem] text-muted-foreground">
      {prompt}{" "}
      <Link className={shared.textLink} href={href}>
        {linkLabel}
      </Link>
    </p>
  );
}
