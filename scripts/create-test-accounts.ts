/**
 * Creates test accounts for all roles.
 * Usage: npx tsx scripts/create-test-accounts.ts
 */
import { db } from "../src/lib/db";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";

const PASSWORD = "Test@1234";

const accounts = [
  { userId: "admin1",    roleCode: "R002", name: "Test Admin",    email: "admin1@test.local" },
  { userId: "receiver1", roleCode: "R003", name: "Test Receiver", email: "receiver1@test.local" },
  { userId: "approver1", roleCode: "R004", name: "Test Approver", email: "approver1@test.local" },
  { userId: "applicant1",roleCode: "R005", name: "Test Applicant",email: "applicant1@test.local" },
];

async function main() {
  const hash = await bcrypt.hash(PASSWORD, 12);

  for (const acc of accounts) {
    const role = await db.role.findUniqueOrThrow({ where: { code: acc.roleCode } });

    const login = await db.login.upsert({
      where: { userId: acc.userId },
      update: { password: hash },
      create: {
        userId: acc.userId,
        password: hash,
        status: "active",
        roleId: role.id,
        createdBy: "test-seed",
      },
    });

    await db.registration.upsert({
      where: { loginId: login.id },
      update: {},
      create: {
        loginId: login.id,
        name: acc.name,
        email: acc.email,
        createdBy: "test-seed",
      },
    });

    console.log(`✅  ${acc.userId}  (${acc.roleCode} ${role.name}) – password: ${PASSWORD}`);
  }

  await db.$disconnect();
  console.log("\n📋 All test accounts ready!");
}

main().catch(console.error);
