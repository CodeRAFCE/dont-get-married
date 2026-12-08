import type { ReactNode } from "react";
import shared from "../auth.module.css";

/** Screen title with its supporting line. */
export function FormHeading({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <>
      <h1 className={shared.title}>{title}</h1>
      <p className={shared.description}>{children}</p>
    </>
  );
}
