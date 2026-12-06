import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button, buttonVariants } from "@/components/ui/button";

describe("Button", () => {
  it("supports registry variants, icon sizes and slot composition", () => {
    expect(buttonVariants({ variant: "secondary", size: "icon" })).toContain(
      "size-11",
    );
    const markup = renderToStaticMarkup(
      createElement(
        Button,
        { asChild: true, variant: "secondary", size: "icon" },
        createElement("a", { href: "/" }, "Home"),
      ),
    );
    expect(markup).toMatch(/^<a /);
    expect(markup).toContain('data-size="icon"');
  });

  it("uses native disabled behavior for disabled actions", () => {
    const markup = renderToStaticMarkup(
      createElement(Button, { disabled: true }, "Save"),
    );
    expect(markup).toMatch(/^<button /);
    expect(markup).toContain('disabled=""');
    expect(markup).toContain('type="button"');
  });
});
