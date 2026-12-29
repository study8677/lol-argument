import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { InputForm } from "@/components/InputForm";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

function setInputValue(
  element: HTMLInputElement | HTMLTextAreaElement,
  value: string
) {
  const prototype =
    element instanceof HTMLTextAreaElement
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(prototype, "value");
  descriptor?.set?.call(element, value);
  element.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("InputForm custom rounds validation", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("lol-argument-api-key", "sk-test-key");
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    localStorage.clear();
  });

  function renderForm(onSubmit = vi.fn()) {
    act(() => {
      root.render(<InputForm onSubmit={onSubmit} />);
    });

    const textarea = container.querySelector("textarea")!;
    const roundsInput = container.querySelector(
      "#custom-rounds-input"
    ) as HTMLInputElement;
    const getSubmitButton = () =>
      Array.from(container.querySelectorAll("button")).find((btn) =>
        btn.textContent?.includes("提交观点")
      ) as HTMLButtonElement;
    const getPresetButton = (n: number) =>
      Array.from(container.querySelectorAll("button")).find(
        (btn) => btn.textContent?.trim() === `${n} 轮`
      ) as HTMLButtonElement;

    act(() => {
      setInputValue(textarea, "远程办公比集中办公更高效");
    });

    return { onSubmit, textarea, roundsInput, getSubmitButton, getPresetButton };
  }

  it("allows clearing the custom rounds field to an empty draft, replacing it, and blocks empty submission", () => {
    const { onSubmit, roundsInput, getSubmitButton } = renderForm();

    act(() => {
      setInputValue(roundsInput, "");
    });

    expect(roundsInput.value).toBe("");
    expect(roundsInput.getAttribute("aria-invalid")).toBe("true");
    expect(getSubmitButton().disabled).toBe(true);
    expect(container.querySelector("[role='alert']")?.textContent).toContain(
      "1-20"
    );

    act(() => {
      getSubmitButton().click();
    });
    expect(onSubmit).not.toHaveBeenCalled();

    act(() => {
      setInputValue(roundsInput, "12");
    });

    expect(roundsInput.value).toBe("12");
    expect(roundsInput.getAttribute("aria-invalid")).toBe("false");
    expect(getSubmitButton().disabled).toBe(false);
    expect(container.querySelector("[role='alert']")).toBeNull();

    act(() => {
      getSubmitButton().click();
    });
    expect(onSubmit).toHaveBeenCalledWith(
      "远程办公比集中办公更高效",
      12,
      "interactive"
    );
  });

  it("rejects fractional input like 1.5 without truncating to 1", () => {
    const { onSubmit, roundsInput, getSubmitButton } = renderForm();

    act(() => {
      setInputValue(roundsInput, "1.5");
    });

    expect(roundsInput.value).toBe("1.5");
    expect(roundsInput.getAttribute("aria-invalid")).toBe("true");
    expect(getSubmitButton().disabled).toBe(true);
    expect(container.querySelector("[role='alert']")?.textContent).toContain(
      "1-20"
    );

    act(() => {
      getSubmitButton().click();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("rejects exponent input like 1e1 without truncating to 1", () => {
    const { onSubmit, roundsInput, getSubmitButton } = renderForm();

    act(() => {
      setInputValue(roundsInput, "1e1");
    });

    expect(roundsInput.value).toBe("1e1");
    expect(roundsInput.getAttribute("aria-invalid")).toBe("true");
    expect(getSubmitButton().disabled).toBe(true);
    expect(container.querySelector("[role='alert']")?.textContent).toContain(
      "1-20"
    );

    act(() => {
      getSubmitButton().click();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("rejects out-of-range and signed boundary values with feedback", () => {
    const { onSubmit, roundsInput, getSubmitButton } = renderForm();

    for (const invalid of ["0", "21", "-1"]) {
      act(() => {
        setInputValue(roundsInput, invalid);
      });

      expect(roundsInput.value).toBe(invalid);
      expect(roundsInput.getAttribute("aria-invalid")).toBe("true");
      expect(getSubmitButton().disabled).toBe(true);
      expect(container.querySelector("[role='alert']")).not.toBeNull();

      act(() => {
        getSubmitButton().click();
      });
    }

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("accepts valid boundary whole decimal counts 1 and 20", () => {
    const { onSubmit, roundsInput, getSubmitButton } = renderForm();

    act(() => {
      setInputValue(roundsInput, "1");
    });
    expect(getSubmitButton().disabled).toBe(false);
    expect(container.querySelector("[role='alert']")).toBeNull();
    act(() => {
      getSubmitButton().click();
    });
    expect(onSubmit).toHaveBeenLastCalledWith(
      "远程办公比集中办公更高效",
      1,
      "interactive"
    );

    act(() => {
      setInputValue(roundsInput, "20");
    });
    expect(getSubmitButton().disabled).toBe(false);
    expect(container.querySelector("[role='alert']")).toBeNull();
    act(() => {
      getSubmitButton().click();
    });
    expect(onSubmit).toHaveBeenLastCalledWith(
      "远程办公比集中办公更高效",
      20,
      "interactive"
    );
  });

  it("preserves preset buttons and recovers from an invalid draft when a preset is clicked", () => {
    const { onSubmit, roundsInput, getSubmitButton, getPresetButton } =
      renderForm();

    expect(getPresetButton(3)).toBeDefined();
    expect(getPresetButton(5)).toBeDefined();
    expect(getPresetButton(7)).toBeDefined();

    act(() => {
      setInputValue(roundsInput, "1.5");
    });
    expect(getSubmitButton().disabled).toBe(true);
    expect(getPresetButton(3).className).not.toContain("text-amber-400");

    act(() => {
      getPresetButton(5).click();
    });
    expect(roundsInput.value).toBe("5");
    expect(getPresetButton(5).className).toContain("text-amber-400");
    expect(getSubmitButton().disabled).toBe(false);
    expect(container.querySelector("[role='alert']")).toBeNull();

    act(() => {
      getPresetButton(7).click();
    });
    expect(roundsInput.value).toBe("7");
    expect(getPresetButton(7).className).toContain("text-amber-400");

    act(() => {
      getSubmitButton().click();
    });
    expect(onSubmit).toHaveBeenCalledWith(
      "远程办公比集中办公更高效",
      7,
      "interactive"
    );
  });
});
