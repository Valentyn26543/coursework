import { PrismaClient, ChatType, MemberRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 12);

  const anna = await prisma.user.upsert({
    where: { email: 'anna@example.com' },
    update: {},
    create: {
      email: 'anna@example.com',
      username: 'anna',
      passwordHash,
      primaryLanguage: 'uk',
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@example.com' },
    update: {},
    create: {
      email: 'bob@example.com',
      username: 'bob',
      passwordHash,
      primaryLanguage: 'en',
    },
  });

  const existing = await prisma.chat.findFirst({
    where: {
      type: ChatType.DIRECT,
      members: { every: { userId: { in: [anna.id, bob.id] } } },
    },
  });

  if (!existing) {
    const chat = await prisma.chat.create({
      data: {
        type: ChatType.DIRECT,
        createdById: anna.id,
        members: {
          create: [
            { userId: anna.id, role: MemberRole.OWNER },
            { userId: bob.id, role: MemberRole.MEMBER },
          ],
        },
      },
    });

    await prisma.message.createMany({
      data: [
        {
          chatId: chat.id,
          senderId: anna.id,
          content: 'Привіт! Як справи?',
          sourceLanguage: 'uk',
        },
        {
          chatId: chat.id,
          senderId: bob.id,
          content: 'Hey! All good, working on a project.',
          sourceLanguage: 'en',
        },
      ],
    });
  }

  console.log('Seed complete. Users: anna@example.com / bob@example.com (password: password123)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
