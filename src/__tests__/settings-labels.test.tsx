import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { SettingsPanel } from "@/components/SettingsPanel";

it("labels the settings inputs through key visibility and provider changes", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  localStorage.setItem("lol-argument-api-key", "demo-value");
  localStorage.setItem("lol-argument-settings", '{"provider":"openai"}');

  function clickButton(text: string) {
    const button = [...container.querySelectorAll("button")].find((item) =>
      item.textContent?.includes(text),
    );
    if (!button) throw new Error(`Missing button: ${text}`);
    act(() => button.click());
  }

  function labeledInput(name: string) {
    const label = [...container.querySelectorAll("label")].find(
      (item) => item.textContent?.trim() === name,
    );
    const input = label?.control;
    if (!(input instanceof HTMLInputElement)) {
      throw new Error(`Missing input for ${name}`);
    }
    expect(input.labels?.[0]).toBe(label);
    input.focus();
    expect(document.activeElement).toBe(input);
    return input;
  }

  try {
    act(() => root.render(<SettingsPanel />));
    clickButton("设置");
    const key = labeledInput("API Key");
    expect(key.type).toBe("password");
    expect(key.value).toBe("demo-value");
    const model = labeledInput("Model");
    expect(model).not.toBe(key);
    expect(container.textContent).not.toContain("Base URL");

    clickButton("显示");
    expect(labeledInput("API Key")).toBe(key);
    expect(key.type).toBe("text");
    clickButton("隐藏");
    expect(key.type).toBe("password");

    clickButton("Custom");
    const url = labeledInput("Base URL");
    expect(new Set([key.id, model.id, url.id]).size).toBe(3);
    clickButton("OpenAI");
    expect(container.contains(url)).toBe(false);
  } finally {
    act(() => root.unmount());
    container.remove();
    localStorage.removeItem("lol-argument-api-key");
    localStorage.removeItem("lol-argument-settings");
    vi.unstubAllGlobals();
  }
});
