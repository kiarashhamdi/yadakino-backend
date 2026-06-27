/**
 * Yadakino seed script
 * Run: npx ts-node prisma/seed.ts
 * Or:  npm run seed
 *
 * Creates:
 *  - One ADMIN user (admin@yadakino.com / Admin@123456)
 *  - Default spare-parts categories
 *
 * Safe to run multiple times (uses upsert).
 */
import 'dotenv/config';
import { PrismaClient } from '../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma  = new PrismaClient({ adapter } as never);

const CATEGORIES = [
  { name: 'Brakes',           nameFa: 'ترمز',            slug: 'brakes' },
  { name: 'Engine',           nameFa: 'موتور',           slug: 'engine' },
  { name: 'Suspension',       nameFa: 'تعلیق و فرمان',  slug: 'suspension' },
  { name: 'Electrical',       nameFa: 'برق خودرو',       slug: 'electrical' },
  { name: 'Filters',          nameFa: 'فیلترها',         slug: 'filters' },
  { name: 'Lighting',         nameFa: 'روشنایی',         slug: 'lighting' },
  { name: 'Cooling System',   nameFa: 'سیستم خنک‌کاری', slug: 'cooling' },
  { name: 'Transmission',     nameFa: 'گیربکس',          slug: 'transmission' },
  { name: 'Exhaust',          nameFa: 'اگزوز',           slug: 'exhaust' },
  { name: 'Body & Exterior',  nameFa: 'بدنه و اکستریور', slug: 'body-exterior' },
];

async function main() {
  console.log('🌱 Seeding database...');

  // ── Admin user ──────────────────────────────────────────────────
  const hash = await bcrypt.hash('Admin@123456', 12);
  const admin = await prisma.user.upsert({
    where:  { email: 'admin@yadakino.com' },
    update: { role: 'ADMIN' },
    create: {
      email:        'admin@yadakino.com',
      passwordHash: hash,
      fullName:     'مدیر سیستم',
      role:         'ADMIN',
      isActive:     true,
      isVerified:   true,
    },
  });
  console.log(`✓ Admin user: ${admin.email}`);

  // ── Categories ──────────────────────────────────────────────────
  for (const cat of CATEGORIES) {
    await prisma.category.upsert({
      where:  { slug: cat.slug },
      update: { name: cat.name, nameFa: cat.nameFa },
      create: cat,
    });
  }
  console.log(`✓ ${CATEGORIES.length} categories seeded`);

  console.log('\n✅ Done! Admin credentials:');
  console.log('   Email:    admin@yadakino.com');
  console.log('   Password: Admin@123456');
  console.log('\n   ⚠️  Change the password after first login!');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
