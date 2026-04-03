import { NextRequest, NextResponse } from "next/server";
import chromium from "@sparticuz/chromium-min";
import puppeteer from "puppeteer-core";
import { db } from "@/lib/db";
import { requireRole, notFound, forbidden, serverError } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

function formatDate(d: Date | null | undefined): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(d));
}

function row(label: string, value: string | null | undefined) {
  return `
    <tr>
      <td style="width:40%;padding:6px 10px;font-weight:600;color:#374151;background:#f9fafb;border:1px solid #e5e7eb">${label}</td>
      <td style="padding:6px 10px;color:#111827;border:1px solid #e5e7eb">${value ?? "—"}</td>
    </tr>`;
}

function section(title: string, rows: string) {
  return `
    <div style="margin-bottom:20px">
      <div style="background:#1e40af;color:#fff;padding:8px 12px;font-size:13px;font-weight:700;letter-spacing:.5px;border-radius:4px 4px 0 0">
        ${title}
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:12px">${rows}</table>
    </div>`;
}

type FileDoc = { id: string; name: string; documentType: string; uploadedAt: string };

// GET /api/v1/reports/application-pdf/[id]
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R003", "R004", "R005"]);
    if ("status" in session) return session;

    const { id } = await params;

    const app = await db.application.findUnique({
      where: { id },
      include: {
        history: { orderBy: { changedOn: "asc" } },
        office: { select: { name: true, code: true } },
        ruling: true,
      },
    });

    if (!app) return notFound("Application not found");

    if (session.roleCode === "R005" && app.loginId !== session.sub) {
      return forbidden("Access denied");
    }

    const docs = Array.isArray(app.documents)
      ? (app.documents as FileDoc[])
      : [];

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 13px; color: #111827; padding: 32px; }
    h1 { font-size: 20px; font-weight: 700; color: #1e40af; margin-bottom: 4px; }
    .meta { font-size: 11px; color: #6b7280; margin-bottom: 24px; }
    .status-badge {
      display: inline-block;
      padding: 3px 10px;
      background: #dbeafe;
      color: #1e40af;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: .3px;
      margin-left: 8px;
    }
    footer { margin-top: 40px; border-top: 1px solid #e5e7eb; padding-top: 10px; font-size: 10px; color: #9ca3af; text-align: center; }
  </style>
</head>
<body>
  <h1>AI Safety Certification Application
    <span class="status-badge">${app.status.replace(/_/g, " ")}</span>
  </h1>
  <p class="meta">
    Reference: <strong>${app.referenceNo ?? "DRAFT"}</strong> &nbsp;|&nbsp;
    Category: ${app.category ?? "General"} &nbsp;|&nbsp;
    Generated: ${formatDate(new Date())}
  </p>

  ${section("Submitter Information", [
    row("Applicant Type", app.applicantType),
    row("Organisation / Institution", app.companyName),
    row("Primary Contact", app.contactPersonName),
    row("Designation", app.designation),
    row("Address", app.firmCompanyPersonAddress),
    row("Mobile", app.mobile),
    row("Telephone", app.telephone),
    row("Organisation ID (OID)", app.bin),
    row("Passport / National ID", app.identNo),
  ].join(""))}

  ${section("AI System / Model Details", [
    row("AI System / Model Name", app.productName),
    row("Version / Build No.", app.productBrandModelNo),
    row("Country of Development", app.productCountryOfOrigin),
    row("Reference / Part No.", app.productArtPartNo),
    row("Developing Organisation / Lab", app.productManufacturer),
    row("Deployment Use Case", app.productUsage),
    row("Form / State", app.productForm),
    row("Architecture Overview", app.productComposition),
    row("Technical Characteristics", app.productTechnicalCharacteristics),
    row("Documentation Details", app.productPackagingDetails),
  ].join(""))}

  ${section("ISO/IEC Classification", [
    row("ISO/IEC Code (Proposed)", app.hsCodeProposedByApplicant),
    row("ISO/IEC Code (Official)", app.hsCode),
    row("Review Jurisdiction / Office", app.customsStation),
    row("Deployment Scope", app.importExport),
    row("Office", app.office?.name),
  ].join(""))}

  ${section("Key Dates", [
    row("Submitted On", formatDate(app.submittedOn)),
    row("Accepted On", formatDate(app.acceptedOn)),
    row("Acceptance Deadline", formatDate(app.primaryReviewLastDate)),
    row("Final Decision Deadline", formatDate(app.ardsUnitDecisionLastDate)),
    row("Sent for Approval On", formatDate(app.sentForApprovalOn)),
    row("Approved On", formatDate(app.approvedOn)),
    row("Rejected On", formatDate(app.rejectedOn)),
    row("Certificate ID", app.rulingNo),
  ].join(""))}

  ${docs.length > 0 ? section("Attached Documents", docs.map((d, i) =>
    row(`#${i + 1} ${d.documentType}`, `${d.name} (uploaded ${formatDate(new Date(d.uploadedAt))})`
  )).join("")) : ""}

  ${app.history.length > 0 ? section("Activity Timeline", app.history.map((h) =>
    row(formatDate(h.changedOn), `${h.changeType ?? "Change"} — ${h.changedBy ?? ""}`)
  ).join("")) : ""}

  <footer>
    NEXUS · NASCA &nbsp;|&nbsp; Confidential &nbsp;|&nbsp; Printed ${formatDate(new Date())}
  </footer>
</body>
</html>`;

    const executablePath = await chromium.executablePath(
      process.env.CHROMIUM_PATH ||
        "https://github.com/Sparticuz/chromium/releases/download/v131.0.1/chromium-v131.0.1-pack.tar"
    );
    const browser = await puppeteer.launch({
      args: chromium.args,
      executablePath,
      headless: true,
    });
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: "domcontentloaded" });
      const pdfBuffer = await page.pdf({ format: "A4", printBackground: true, margin: { top: "10mm", bottom: "10mm", left: "10mm", right: "10mm" } });
      return new NextResponse(Buffer.from(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="application-${app.referenceNo ?? id}.pdf"`,
          "Cache-Control": "private, no-store",
        },
      });
    } finally {
      await browser.close();
    }
  } catch (err) {
    console.error("[GET /api/v1/reports/application-pdf]", err);
    return serverError();
  }
}
