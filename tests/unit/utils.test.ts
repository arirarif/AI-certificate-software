import { describe, it, expect } from "vitest";
import { cn } from "../../src/lib/utils";

describe("cn", () => {
  it("returns a single class unchanged", () => {
    expect(cn("text-red-500")).toBe("text-red-500");
  });

  it("joins multiple classes", () => {
    expect(cn("px-4", "py-2")).toBe("px-4 py-2");
  });

  it("resolves tailwind conflicts — last class wins", () => {
    // twMerge: bg-red-500 is overridden by bg-blue-500
    expect(cn("bg-red-500", "bg-blue-500")).toBe("bg-blue-500");
    expect(cn("p-4", "p-6")).toBe("p-6");
    expect(cn("text-sm", "text-lg")).toBe("text-lg");
  });

  it("skips falsy values (false, undefined, null)", () => {
    expect(cn("text-sm", false, undefined, null, "font-medium")).toBe(
      "text-sm font-medium"
    );
  });

  it("handles inline conditionals", () => {
    const active = true;
    const disabled = false;
    expect(cn("base", active && "active", disabled && "disabled")).toBe(
      "base active"
    );
  });

  it("deduplicates identical classes", () => {
    expect(cn("text-sm", "text-sm")).toBe("text-sm");
  });

  it("returns empty string when all inputs are falsy", () => {
    expect(cn(undefined, false, null)).toBe("");
  });

  it("handles no arguments", () => {
    expect(cn()).toBe("");
  });

  it("handles array of classes via clsx", () => {
    expect(cn(["px-2", "py-1"])).toBe("px-2 py-1");
  });

  it("merges object shorthand (clsx style)", () => {
    expect(cn({ "font-bold": true, italic: false })).toBe("font-bold");
  });
});
