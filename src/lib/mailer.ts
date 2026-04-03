import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST ?? "sandbox.smtp.mailtrap.io",
  port: Number(process.env.MAIL_PORT ?? 587),
  auth: {
    user: process.env.MAIL_USER ?? "",
    pass: process.env.MAIL_PASS ?? "",
  },
});

export interface MailOptions {
  to: string;
  subject: string;
  html: string;
}

export async function sendMail(options: MailOptions): Promise<void> {
  // Skip silently if MAIL_USER not configured (dev with no Mailtrap credentials)
  if (!process.env.MAIL_USER) {
    console.log(
      `[mail] MAIL_USER not set — skipping email to ${options.to}: "${options.subject}"`
    );
    return;
  }

  await transporter.sendMail({
    from: process.env.MAIL_FROM ?? "noreply@arir-development.local",
    to: options.to,
    subject: options.subject,
    html: options.html,
  });
}

// ──────────────────────────────────────────────
// Email template helpers
// ──────────────────────────────────────────────

export function applicationAcceptedEmail(refNo: string, productName: string): string {
  return `
    <p>Dear Applicant,</p>
    <p>Your advance ruling application <strong>${refNo ?? "—"}</strong>
       for <em>${productName ?? "your product"}</em> has been <strong>accepted</strong>
       and is now under review.</p>
    <p>You will be notified when a decision is made or if additional information is required.</p>
    <p>Thank you,<br/>NEXUS Team</p>
  `;
}

export function applicationRejectedEmail(refNo: string, reason: string): string {
  return `
    <p>Dear Applicant,</p>
    <p>We regret to inform you that your application <strong>${refNo ?? "—"}</strong>
       has been <strong>rejected</strong> at the acceptance stage.</p>
    <p><strong>Reason:</strong> ${reason}</p>
    <p>You may submit a new application with the required information addressed.</p>
    <p>Thank you,<br/>NEXUS Team</p>
  `;
}

export function documentsRequestedEmail(refNo: string, remarks: string): string {
  return `
    <p>Dear Applicant,</p>
    <p>Additional documents are required for your application <strong>${refNo ?? "—"}</strong>.</p>
    <p><strong>Details:</strong><br/>${remarks}</p>
    <p>Please log in to the portal and upload the required documents at your earliest convenience.</p>
    <p>Thank you,<br/>NEXUS Team</p>
  `;
}

export function sentForApprovalEmail(refNo: string): string {
  return `
    <p>Dear Applicant,</p>
    <p>Your application <strong>${refNo ?? "—"}</strong> has been forwarded to the
       Approver for a decision.</p>
    <p>You will be notified once a ruling has been issued.</p>
    <p>Thank you,<br/>NEXUS Team</p>
  `;
}
