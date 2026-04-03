import { db } from '../src/lib/db';

async function main() {
  const apps = await db.application.findMany({
    where: { status: 'Draft' },
    select: { id: true, status: true, productName: true },
    take: 4,
  });
  console.log('Apps:', apps.map(a => `${a.id.slice(0,8)} ${a.status}`).join(', '));

  if (apps[0]) {
    await db.application.update({ where: { id: apps[0].id }, data: { status: 'REJECTED' } });
    console.log(`Set ${apps[0].id.slice(0,8)} → REJECTED`);
  }

  await db.$disconnect();
  console.log('DONE');
}

main().catch(e => { console.error(e); process.exit(1); });
