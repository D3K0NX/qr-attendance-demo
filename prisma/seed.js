const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const email = 'lecturer@cuk.ac.ke';
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name: 'Demo Lecturer', email, passwordHash, role: 'lecturer' },
  });
  console.log('Seeded lecturer:', user.email, 'password: Password123!');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
