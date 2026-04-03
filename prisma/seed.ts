import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { config } from "dotenv";
import path from "node:path";

config({ path: path.join(process.cwd(), ".env") });

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  // ── 1. ROLES ────────────────────────────────────────────────────────────────
  const roles = [
    { code: "R001", name: "Super Admin" },
    { code: "R002", name: "Admin" },
    { code: "R003", name: "Receiver" },
    { code: "R004", name: "Approver" },
    { code: "R005", name: "Applicant" },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: {},
      create: { code: role.code, name: role.name },
    });
  }
  console.log("✅ Roles seeded");

  // ── 2. OFFICES ───────────────────────────────────────────────────────────────
  const hq = await prisma.office.upsert({
    where: { code: "HQ" },
    update: {},
    create: {
      name: "Headquarters",
      code: "HQ",
      type: "commissionerate",
      emailAddress: "hq@arir-development.local",
    },
  });

  await prisma.office.upsert({
    where: { code: "STN-01" },
    update: {},
    create: {
      name: "Station One",
      code: "STN-01",
      type: "station",
      parentId: hq.id,
    },
  });

  await prisma.office.upsert({
    where: { code: "STN-02" },
    update: {},
    create: {
      name: "Station Two",
      code: "STN-02",
      type: "station",
      parentId: hq.id,
    },
  });
  console.log("✅ Offices seeded");

  // ── 3. SUPER ADMIN LOGIN + REGISTRATION ─────────────────────────────────────
  const superAdminRole = await prisma.role.findUniqueOrThrow({
    where: { code: "R001" },
  });

  const passwordHash = await bcrypt.hash("Admin@1234", 12);

  const superAdminLogin = await prisma.login.upsert({
    where: { userId: "superadmin" },
    update: {},
    create: {
      userId: "superadmin",
      password: passwordHash,
      status: "active",
      roleId: superAdminRole.id,
      createdBy: "seed",
    },
  });

  await prisma.registration.upsert({
    where: { loginId: superAdminLogin.id },
    update: {},
    create: {
      loginId: superAdminLogin.id,
      name: "Super Administrator",
      email: "superadmin@arir-development.local",
      designation: "System Administrator",
      status: "active",
      createdBy: "seed",
    },
  });
  console.log("✅ Super admin seeded  (userId: superadmin / password: Admin@1234)");

  // ── 4. EMAIL TEMPLATES ───────────────────────────────────────────────────────
  const templates = [
    {
      key: "application_submitted",
      subject: "Application {{no}} Submitted",
      bodyHtml: `<p>Dear {{name}},</p><p>Your application <strong>{{no}}</strong> has been successfully submitted and is under review.</p><p>Thank you.</p>`,
    },
    {
      key: "document_required",
      subject: "Documents Required for Application {{no}}",
      bodyHtml: `<p>Dear {{name}},</p><p>Additional documents are required for your application <strong>{{no}}</strong>.</p><p>Please log in to upload the required documents.</p>`,
    },
    {
      key: "application_accepted",
      subject: "Your Application {{no}} Has Been Accepted",
      bodyHtml: `<p>Dear {{name}},</p><p>Your application <strong>{{no}}</strong> has been accepted and forwarded for approval.</p>`,
    },
    {
      key: "application_approved",
      subject: "Application {{no}} Approved",
      bodyHtml: `<p>Dear {{name}},</p><p>We are pleased to inform you that your application <strong>{{no}}</strong> has been approved.</p>`,
    },
    {
      key: "application_rejected",
      subject: "Application {{no}} Decision",
      bodyHtml: `<p>Dear {{name}},</p><p>After careful review, your application <strong>{{no}}</strong> has not been approved. Please log in to view the decision details.</p>`,
    },
    {
      key: "hearing_required",
      subject: "Hearing Scheduled — Application {{no}}",
      bodyHtml: `<p>Dear {{name}},</p><p>A hearing has been scheduled for your application <strong>{{no}}</strong>. Please log in for details.</p>`,
    },
    {
      key: "review_document_required",
      subject: "Review Documents Required — Application {{no}}",
      bodyHtml: `<p>Dear {{name}},</p><p>Additional documents are required for the review of application <strong>{{no}}</strong>. Please log in to submit them.</p>`,
    },
  ];

  for (const tpl of templates) {
    await prisma.messageTemplate.upsert({
      where: { key: tpl.key },
      update: {},
      create: {
        key: tpl.key,
        subject: tpl.subject,
        bodyHtml: tpl.bodyHtml,
        createdBy: "seed",
      },
    });
  }
  console.log("✅ Email templates seeded");

  // ── 5. META PROPERTIES ───────────────────────────────────────────────────────
  const metaProps = [
    {
      key: "document_types",
      description: "List of accepted document types for applications",
      value: [
        "Invoice",
        "Packing List",
        "Bill of Lading",
        "Certificate of Origin",
        "Technical Datasheet",
        "Lab Test Report",
        "Authorization Letter",
        "Other",
      ],
    },
    {
      key: "instructions",
      description: "Applicant instructions shown on public page",
      value:
        "To apply for an AI Safety Certificate, please register and complete the application form with accurate AI system information and ISO/IEC classification details. Upload all supporting documentation before submission.",
    },
    {
      key: "welcome_message",
      description: "Welcome message shown on dashboard",
      value: "Welcome to the NEXUS AI Safety Certification Portal.",
    },
  ];

  for (const meta of metaProps) {
    await prisma.metaProperty.upsert({
      where: { key: meta.key },
      update: {},
      create: {
        key: meta.key,
        value: meta.value,
        description: meta.description,
      },
    });
  }
  console.log("✅ Meta properties seeded");

  // ── 6. FILE SEQUENCE (current year) ─────────────────────────────────────────
  const currentYear = new Date().getFullYear();
  await prisma.fileSequence.upsert({
    where: { year: currentYear },
    update: {},
    create: { year: currentYear, sequence: 0 },
  });
  console.log("✅ File sequence seeded");

  console.log("\n🎉 Seed complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
