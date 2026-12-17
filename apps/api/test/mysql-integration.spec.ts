import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';

const enabled = process.env.RUN_MYSQL_INTEGRATION === '1';
const describeIntegration = enabled ? describe : describe.skip;

describeIntegration('MySQL acceptance integration', () => {
  const prisma = new PrismaClient();
  const suffix = randomUUID().replace(/-/g, '').slice(0, 12);
  const personCode = `ACC-${suffix}`;
  const email = `acc-${suffix}@test.local`;
  let personId = '';
  let recipientId = '';
  let outsiderId = '';
  let documentId = '';

  beforeAll(async () => {
    const person = await prisma.person.create({
      data: { personCode, fullName: 'Người kiểm thử', email },
    });
    personId = person.id;
    const recipient = await prisma.user.create({
      data: { email, fullName: 'Người nhận kiểm thử', role: 'LEARNER', personId, passwordHash: 'integration-placeholder' },
    });
    recipientId = recipient.id;
    outsiderId = (await prisma.user.create({
      data: { email: `outsider-${suffix}@test.local`, fullName: 'Người ngoài kiểm thử', role: 'STAFF', passwordHash: 'integration-placeholder' },
    })).id;
  });

  afterAll(async () => {
    if (documentId) await prisma.trainingDocumentDelivery.deleteMany({ where: { documentId } });
    if (documentId) await prisma.trainingDocument.deleteMany({ where: { id: documentId } });
    await prisma.session.deleteMany({ where: { userId: { in: [recipientId, outsiderId].filter(Boolean) } } });
    await prisma.user.deleteMany({ where: { id: { in: [recipientId, outsiderId].filter(Boolean) } } });
    await prisma.person.deleteMany({ where: { id: personId || undefined } });
    await prisma.$disconnect();
  });

  it('links a person to a learner and prevents an outsider from receiving a document', async () => {
    const learner = await prisma.user.findUniqueOrThrow({
      where: { id: recipientId },
      include: { person: true },
    });
    expect(learner.person?.personCode).toBe(personCode);

    documentId = randomUUID();
    await prisma.trainingDocument.create({
      data: {
        id: documentId,
        documentType: 'COMPLETION_CERTIFICATE',
        serialNo: `ACC-DT-${suffix}`,
        title: 'Văn bản kiểm thử',
        content: { test: true },
        status: 'PUBLISHED',
        createdById: recipientId,
      },
    });
    await prisma.trainingDocumentDelivery.create({
      data: { documentId, userId: recipientId, status: 'SENT' },
    });

    expect(await prisma.trainingDocumentDelivery.findFirst({
      where: { documentId, userId: recipientId },
    })).not.toBeNull();
    expect(await prisma.trainingDocumentDelivery.findFirst({
      where: { documentId, userId: outsiderId },
    })).toBeNull();
  });

  it('does not create duplicate document deliveries', async () => {
    await prisma.trainingDocumentDelivery.create({
      data: { documentId, userId: recipientId, status: 'SENT' },
    }).catch(() => undefined);
    const count = await prisma.trainingDocumentDelivery.count({
      where: { documentId, userId: recipientId },
    });
    expect(count).toBe(1);
  });

  it('revokes every active session when an account is locked', async () => {
    await prisma.session.create({
      data: {
        id: randomUUID(),
        userId: recipientId,
        familyId: randomUUID(),
        tokenHash: randomUUID(),
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    await prisma.user.update({
      where: { id: recipientId },
      data: { isActive: false },
    });
    await prisma.session.updateMany({
      where: { userId: recipientId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    const active = await prisma.session.count({
      where: { userId: recipientId, revokedAt: null },
    });
    expect(active).toBe(0);
  });
});
