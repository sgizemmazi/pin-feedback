/**
 * Örnek veri: boş veritabanına deneme kayıtları ekler.
 * Çalıştırma: npm run db:seed
 * Her çalıştığında önce eski kayıtları siler, sonra yeniden ekler.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { hashPassword } from '../src/auth/password.js';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL as string });
const prisma = new PrismaClient({ adapter });

const DEMO_PASSWORD = 'demo1234';

const clearAll = async () => {
  // Önce başka tabloya bağlı olanlar silinir.
  await prisma.task.deleteMany();
  await prisma.pullRequest.deleteMany();
  await prisma.proposal.deleteMany();
  await prisma.message.deleteMany();
  await prisma.pin.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();
};

const main = async () => {
  await clearAll();
  const org = await prisma.organization.create({ data: { name: 'Acme Studio' } });

  const admin = await prisma.user.create({
    data: { email: 'admin@acme.studio', name: 'Ayşe Sarı', role: 'ADMIN', passwordHash: await hashPassword(DEMO_PASSWORD), organizationId: org.id },
  });
  const developer = await prisma.user.create({
    data: { email: 'deniz@acme.studio', name: 'Deniz Kaya', role: 'DEVELOPER', passwordHash: await hashPassword(DEMO_PASSWORD), organizationId: org.id },
  });
  const client = await prisma.user.create({
    data: { email: 'maya@rivermere.co', name: 'Maya', role: 'CLIENT', passwordHash: await hashPassword(DEMO_PASSWORD), organizationId: org.id },
  });

  const rivermere = await prisma.project.create({
    data: {
      name: 'Rivermere Architects',
      siteUrl: 'https://rivermere-architects.com',
      githubRepo: 'acme-studio/rivermere-site',
      organizationId: org.id,
      members: { create: [{ userId: developer.id }, { userId: client.id }] },
    },
  });
  await prisma.project.create({
    data: { name: 'Northfield Design', siteUrl: 'https://northfield.design', organizationId: org.id },
  });
  // Eklentiyi kendi bilgisayarında denemek için: npm run demo -w apps/extension
  await prisma.project.create({
    data: {
      name: 'Demo site (local)',
      siteUrl: 'http://localhost:5555',
      // Demo sitenin dosyaları bu repoda: apps/extension/demo. PR'lar buraya açılır.
      githubRepo: 'sgizemmazi/pin-feedback',
      organizationId: org.id,
      members: { create: [{ userId: developer.id }, { userId: client.id }] },
    },
  });

  await prisma.pin.create({
    data: {
      number: 2,
      pageUrl: 'https://rivermere-architects.com/',
      selector: 'section.hero h1',
      textSnippet: 'Architecture for lasting places',
      positionX: 0.22,
      positionY: 0.24,
      status: 'PREVIEW_READY',
      projectId: rivermere.id,
      createdById: client.id,
      messages: {
        create: [
          { authorType: 'USER', authorId: client.id, body: 'The headline feels too low on desktop. Can it align with the cards?' },
          { authorType: 'AI', body: 'I moved it up by reducing the top margin. Please check the preview on your screen.' },
        ],
      },
      proposals: {
        create: { cssChanges: { 'margin-top': '48px' }, targetSelector: 'section.hero h1' },
      },
    },
  });

  console.log(`Hazır. Giriş bilgileri (şifre hepsinde "${DEMO_PASSWORD}"):`);
  for (const user of [admin, developer, client]) console.log(`  ${user.role.padEnd(9)} ${user.email}`);
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
