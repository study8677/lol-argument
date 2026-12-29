import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { InputForm } from "@/components/InputForm";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

function typeInto(textarea: HTMLTextAreaElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    HTMLTextAreaElement.prototype,
    "value",
  )?.set;
  setter?.call(textarea, value);
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("InputForm character counter", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    localStorage.clear();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root.render(<InputForm onSubmit={() => {}} />);
    });
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  function textarea(): HTMLTextAreaElement {
    return container.querySelector("textarea")!;
  }

  function counterText(): string | undefined {
    const el = Array.from(container.querySelectorAll("div")).find(
      (d) =>
        d.children.length === 0 && /^\d+ 字$/.test((d.textContent ?? "").trim()),
    );
    return el?.textContent?.trim();
  }

  it("shows 0 字 for empty input", () => {
    expect(counterText()).toBe("0 字");
  });

  it.each([
    ["你好", "2 字"],
    ["𠮷", "1 字"],
    ["e\u0301", "1 字"],
    ["👍🏽", "1 字"],
    ["👩‍💻", "1 字"],
    ["你好𠮷👍🏽👩‍💻", "5 字"],
  ])("displays the grapheme count for %j", (value, expected) => {
    act(() => {
      typeInto(textarea(), value);
    });
    expect(textarea().value).toBe(value);
    expect(counterText()).toBe(expected);
  });

  it("keeps the original text and existing submit behavior", () => {
    localStorage.setItem("lol-argument-api-key", "test-key");
    act(() => {
      root.unmount();
    });
    root = createRoot(container);
    const onSubmit = vi.fn();
    act(() => {
      root.render(<InputForm onSubmit={onSubmit} />);
    });

    act(() => {
      typeInto(textarea(), "  你好𠮷👍🏽  ");
    });
    expect(counterText()).toBe("8 字");
    const submit = Array.from(container.querySelectorAll("button")).find((b) =>
      (b.textContent ?? "").includes("提交观点"),
    );
    expect(submit?.disabled).toBe(false);
    act(() => {
      submit?.click();
    });
    expect(onSubmit).toHaveBeenCalledWith("你好𠮷👍🏽", 3, "interactive");
  });
});
