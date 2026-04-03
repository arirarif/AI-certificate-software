// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import {
  StatusBadge,
  getStatusLabel,
} from "../../src/components/application/StatusBadge";

// Without globals:true, @testing-library auto-cleanup doesn't fire — do it explicitly
afterEach(() => cleanup());

// ── StatusBadge rendering ────────────────────────────────────────────────────

describe("StatusBadge — known statuses", () => {
  it.each([
    ["DRAFT", "Draft"],
    ["SUBMITTED", "Submitted"],
    ["WITHDRAWN", "Withdrawn"],
    ["ACCEPTED", "Accepted"],
    ["REJECTED", "Rejected"],
    ["REJECTED_A", "Rejected (Acceptance)"],
    ["DOCUMENT_REQUIRED", "Document Required"],
    ["RECEIVED_DOCUMENTS", "Documents Received"],
    ["FOR_APPROVAL", "For Approval"],
    ["PENDING", "Pending"],
    ["APPROVED", "Approved"],
    ["HEARING", "Panel Review"],
    ["APPROVED_HEARING", "Approved (Post-Hearing)"],
    ["DOCUMENT_REQUIRED_A", "Additional Docs Required"],
    ["RECEIVED_DOCUMENTS_A", "Additional Docs Received"],
    ["REVIEW", "Under Review"],
    ["REVIEW_DOCUMENT_REQUIRED", "Review Doc Required"],
    ["REVIEW_DOCUMENT_RECEIVED", "Review Doc Received"],
  ])("renders '%s' → '%s'", (status, expectedLabel) => {
    render(<StatusBadge status={status} />);
    expect(screen.getByText(expectedLabel)).toBeInTheDocument();
  });
});

describe("StatusBadge — fallback", () => {
  it("renders the raw status code for an unknown status", () => {
    render(<StatusBadge status="CUSTOM_STATE_XYZ" />);
    expect(screen.getByText("CUSTOM_STATE_XYZ")).toBeInTheDocument();
  });
});

describe("StatusBadge — size prop", () => {
  it("uses px-2.5 for default size", () => {
    render(<StatusBadge status="DRAFT" />);
    const badge = screen.getByText("Draft");
    expect(badge.className).toContain("px-2.5");
  });

  it("uses px-2 (not px-2.5) for sm size", () => {
    render(<StatusBadge status="DRAFT" size="sm" />);
    const badge = screen.getByText("Draft");
    expect(badge.className).toContain("px-2");
    expect(badge.className).not.toContain("px-2.5");
  });

  it("renders as an inline span", () => {
    render(<StatusBadge status="APPROVED" />);
    const badge = screen.getByText("Approved");
    expect(badge.tagName).toBe("SPAN");
  });
});

// ── getStatusLabel ────────────────────────────────────────────────────────────

describe("getStatusLabel", () => {
  it.each([
    ["APPROVED", "Approved"],
    ["REJECTED", "Rejected"],
    ["DRAFT", "Draft"],
    ["FOR_APPROVAL", "For Approval"],
    ["HEARING", "Panel Review"],
    ["REVIEW", "Under Review"],
    ["REVIEW_DOCUMENT_REQUIRED", "Review Doc Required"],
    ["REJECTED_A", "Rejected (Acceptance)"],
  ])("returns '%s' label for %s", (status, expected) => {
    expect(getStatusLabel(status)).toBe(expected);
  });

  it("returns the raw code for an unknown status", () => {
    expect(getStatusLabel("UNKNOWN_CODE")).toBe("UNKNOWN_CODE");
  });

  it("returns empty string for empty string input", () => {
    expect(getStatusLabel("")).toBe("");
  });
});
