import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setLocale } from "@tabforge/core/i18n";
import App from "./App";
import { applyLocale, describeError, loadLocalePreference, resolveLocale } from "./i18n";

describe("UI language", () => {
  beforeEach(() => {
    localStorage.clear();
    applyLocale(resolveLocale(loadLocalePreference()));
  });
  afterEach(() => { cleanup(); localStorage.clear(); setLocale("zh-Hant"); });

  it("follows the system language until the user picks one, and remembers the choice", () => {
    render(<App />);
    expect(screen.getByRole("button", { name: /製譜/ })).toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox", { name: "語言" }), { target: { value: "en" } });
    expect(screen.getByRole("button", { name: /Write/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit song" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(localStorage.getItem("guitar-score.locale")).toBe("en");

    fireEvent.change(screen.getByRole("combobox", { name: "Language" }), { target: { value: "ar" } });
    expect(screen.getByRole("button", { name: "تحرير الأغنية" })).toBeInTheDocument();
    expect(document.documentElement.dir).toBe("rtl");

    fireEvent.change(screen.getByRole("combobox", { name: "اللغة" }), { target: { value: "system" } });
    expect(screen.getByRole("button", { name: /製譜/ })).toBeInTheDocument();
    expect(localStorage.getItem("guitar-score.locale")).toBeNull();
  });

  it("translates error codes from storage and the native side", () => {
    setLocale("en");
    expect(describeError(new Error("FILE_CONFLICT"))).toBe("The file was changed by another program.");
    expect(describeError("READ_FAILED: /songs/a.cho: permission denied")).toBe("Couldn't read the file. (/songs/a.cho: permission denied)");
    expect(describeError("disk on fire")).toBe("disk on fire");
  });
});
