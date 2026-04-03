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
    month: "long",
    year: "numeric",
  }).format(new Date(d));
}

// GET /api/v1/reports/ruling-pdf/[id]
// [id] = applicationId (the ruling is fetched via the application)
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await requireRole(req, ["R001", "R002", "R003", "R004", "R005"]);
    if ("status" in session) return session;

    const { id } = await params;

    const app = await db.application.findUnique({
      where: { id },
      include: { ruling: true, office: { select: { name: true } } },
    });

    if (!app) return notFound("Application not found");
    if (!app.ruling) return notFound("No ruling issued for this application");

    // Applicants can only access their own rulings
    if (session.roleCode === "R005" && app.loginId !== session.sub) {
      return forbidden("Access denied");
    }

    const ruling = app.ruling;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: "Times New Roman", Times, serif; font-size: 13px; color: #111827; padding: 48px; }
    .letterhead { text-align: center; margin-bottom: 32px; border-bottom: 3px double #1e40af; padding-bottom: 16px; }
    .letterhead h1 { font-size: 22px; font-weight: 700; color: #1e40af; letter-spacing: 1px; margin-bottom: 4px; }
    .letterhead p { font-size: 12px; color: #6b7280; }
    .ruling-number { text-align: center; font-size: 18px; font-weight: 700; margin: 24px 0 8px; color: #1e40af; }
    .subject { text-align: center; font-size: 13px; color: #374151; margin-bottom: 24px; }
    .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 12px; }
    .meta-table td { padding: 5px 10px; border: 1px solid #d1d5db; }
    .meta-table td:first-child { font-weight: 600; background: #f3f4f6; width: 35%; }
    .section-title { font-weight: 700; font-size: 13px; margin: 20px 0 6px; text-transform: uppercase; 
                     letter-spacing: .5px; color: #1e40af; border-bottom: 1px solid #bfdbfe; padding-bottom: 4px; }
    .decision-body { line-height: 1.8; white-space: pre-wrap; font-size: 13px; }
    .conditions { background: #fef9c3; padding: 12px; border-left: 4px solid #f59e0b; font-size: 12px; line-height: 1.6; }
    .signature { margin-top: 48px; display: flex; justify-content: flex-end; }
    .signature-box { text-align: center; border-top: 1px solid #374151; padding-top: 6px; width: 220px; font-size: 12px; }
    footer { margin-top: 40px; border-top: 1px solid #e5e7eb; padding-top: 8px; font-size: 10px; color: #9ca3af; text-align: center; }
    .confidential { display: block; text-align: center; font-size: 11px; font-weight: 700; letter-spacing: 2px; 
                    color: #dc2626; border: 1px solid #dc2626; padding: 3px 12px; margin: 0 auto 20px; width: fit-content; }
  </style>
</head>
<body>
  <div class="letterhead">
    <h1>NEXUS — AI SAFETY CERTIFICATION</h1>
    <p>National AI Safety Certification Authority (NASCA)</p>
  </div>

  <span class="confidential">CONFIDENTIAL</span>

  <div class="ruling-number">${ruling.rulingNo}</div>
  <div class="subject">
    Re: AI Safety Certificate — ${app.productName ?? "AI System Classification"}
  </div>

  <table class="meta-table">
    <tr><td>Application Reference</td><td>${app.referenceNo ?? "—"}</td></tr>
    <tr><td>Submitter / Organisation</td><td>${app.companyName ?? app.contactPersonName ?? "—"}</td></tr>
    <tr><td>AI System / Model Name</td><td>${app.productName ?? "—"}</td></tr>
    <tr><td>ISO/IEC Code (Proposed)</td><td>${app.hsCodeProposedByApplicant ?? "—"}</td></tr>
    <tr><td>ISO/IEC Code (Official)</td><td><strong>${ruling.hsCode ?? app.hsCode ?? "—"}</strong></td></tr>
    <tr><td>Deployment Scope</td><td>${app.importExport ?? "—"}</td></tr>
    <tr><td>Office</td><td>${app.office?.name ?? "—"}</td></tr>
    <tr><td>Decision Date</td><td>${formatDate(ruling.decisionDate ?? app.approvedOn)}</td></tr>
    <tr><td>Issued By</td><td>${ruling.issuedBy ?? app.approvedBy ?? "—"}</td></tr>
  </table>

  <div class="section-title">Certificate &amp; Decision</div>
  <p class="decision-body">${ruling.decisionText ? ruling.decisionText.replace(/</g, "&lt;").replace(/>/g, "&gt;") : "—"}</p>

  ${ruling.conditions ? `
  <div class="section-title">Conditions &amp; Notes</div>
  <div class="conditions">${ruling.conditions.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</div>
  ` : ""}

  <div class="signature">
    <div class="signature-box">
      <p>${ruling.issuedBy ?? app.approvedBy ?? "Approver"}</p>
      <p style="color:#6b7280;font-size:11px">Authorised Signatory</p>
    </div>
  </div>

  <footer>
    Certificate ID: ${ruling.rulingNo} &nbsp;|&nbsp; Issued ${formatDate(ruling.decisionDate ?? app.approvedOn)} &nbsp;|&nbsp; 
    This certificate is binding as per NASCA regulatory framework.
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
      const pdfBuffer = await page.pdf({
        format: "A4",
        printBackground: true,
        margin: { top: "15mm", bottom: "15mm", left: "15mm", right: "15mm" },
      });
      return new NextResponse(Buffer.from(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="ruling-${ruling.rulingNo.replace(/\//g, "-")}.pdf"`,
          "Cache-Control": "private, no-store",
        },
      });
    } finally {
      await browser.close();
    }
  } catch (err) {
    console.error("[GET /api/v1/reports/ruling-pdf]", err);
    return serverError();
  }
}
