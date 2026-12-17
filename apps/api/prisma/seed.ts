import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { hash } from '@node-rs/argon2';

const prisma = new PrismaClient();

async function main() {
  const password = process.env.SEED_PASSWORD ?? (process.env.NODE_ENV === 'production' ? '' : 'ChangeMe!234');
  if (password.length < 12) throw new Error('Đặt SEED_PASSWORD (>= 12 ký tự) khi seed ở production');
  const passwordHash = await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });

  const units = await Promise.all(
    [['NCKH', 'Phòng Nghiên cứu khoa học'], ['NOI', 'Khoa Nội'], ['NGOAI', 'Khoa Ngoại']].map(([code, name]) =>
      prisma.orgUnit.upsert({ where: { code }, update: { name }, create: { code, name } }),
    ),
  );
  const [nckh, noi, ngoai] = units;

  const users = [
    ['admin@example.vn', 'Quản trị hệ thống', 'ADMIN_TECH', null],
    ['lanhdao@example.vn', 'Lãnh đạo viện', 'MANAGER', nckh.id],
    ['canbo.nckh@example.vn', 'Cán bộ phòng NCKH', 'OFFICER_NCKH', nckh.id],
    ['truongkhoa.noi@example.vn', 'Trưởng khoa Nội', 'UNIT_HEAD', noi.id],
    ['bacsi.noi@example.vn', 'Bác sĩ khoa Nội', 'STAFF', noi.id],
    ['bacsi.ngoai@example.vn', 'Bác sĩ khoa Ngoại', 'STAFF', ngoai.id],
  ] as const;
  for (const [email, fullName, role, orgUnitId] of users) {
    await prisma.user.upsert({ where: { email }, update: { fullName, role, orgUnitId }, create: { email, fullName, role, orgUnitId, passwordHash } });
  }
  console.log(`Seed xong: ${units.length} đơn vị, ${users.length} tài khoản (mật khẩu: giá trị SEED_PASSWORD hoặc mặc định dev).`);
}

main().finally(() => prisma.$disconnect());
