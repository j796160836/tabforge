import "@testing-library/jest-dom/vitest";

if (!globalThis.crypto.randomUUID) {
  Object.defineProperty(globalThis.crypto, "randomUUID", { value: () => "00000000-0000-4000-8000-000000000000" });
}

// The app follows the system language; the tests are written against the Traditional Chinese UI.
Object.defineProperty(navigator, "languages", { value: ["zh-TW"], configurable: true });
Object.defineProperty(navigator, "language", { value: "zh-TW", configurable: true });
