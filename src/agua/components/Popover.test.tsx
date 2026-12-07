import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Button, command, label, Popover, Pressable, prose } from "../index";

describe("Agua Popover", () => {
  test("forwards Base UI Popover trigger attributes through Agua Button without exposing className", () => {
    const closedHtml = renderToStaticMarkup(
      <Popover
        trigger={
          <Button
            kind="label"
            variant="glass"
            command={command("Filter view")}
          />
        }
        title={label("View filters")}
        description={prose("Narrow items by source or status.")}
      />,
    );

    expect(closedHtml).toContain("Filter view");
    expect(closedHtml).toContain('aria-haspopup="dialog"');
    expect(closedHtml).toContain('aria-expanded="false"');
    expect(closedHtml).toContain('class="agua-button"');
  });

  test("forwards trigger attributes through icon-only Button (with Tooltip) and Pressable", () => {
    const iconHtml = renderToStaticMarkup(
      <Popover
        trigger={
          <Button
            kind="icon"
            variant="glass"
            command={command("Inspect popover rules")}
            icon={<svg viewBox="0 0 20 20" aria-hidden="true" />}
          />
        }
        title={label("No close buttons")}
      />,
    );

    expect(iconHtml).toContain('aria-label="Inspect popover rules"');
    expect(iconHtml).toContain('aria-haspopup="dialog"');
    expect(iconHtml).toContain('aria-expanded="false"');

    const pressableHtml = renderToStaticMarkup(
      <Popover
        trigger={
          <Pressable aria-label={label("Account menu")}>
            <span>LN</span>
          </Pressable>
        }
        title={label("Account")}
      />,
    );

    expect(pressableHtml).toContain('aria-label="Account menu"');
    expect(pressableHtml).toContain('aria-haspopup="dialog"');
    expect(pressableHtml).toContain('class="agua-pressable"');
  });

  test("never leaks internal Agua props onto the rendered trigger button", () => {
    const html = renderToStaticMarkup(
      <Popover
        open
        onOpenChange={() => {}}
        trigger={
          <Button
            kind="label"
            variant="glass"
            command={command("Sort order")}
          />
        }
        title={label("Sort order")}
      />,
    );

    expect(html).toContain('data-base-ui-click-trigger=""');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).not.toContain("command=");
    expect(html).not.toContain("onPress=");
    expect(html).not.toContain("Popover.Close");
  });
});
