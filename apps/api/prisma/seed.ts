import 'dotenv/config';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma';

const pool = new Pool({ connectionString: process.env['DATABASE_URL'] });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const DEFAULT_CATEGORIES = [
  { name: 'Electricity', nameUrdu: 'بجلی', icon: 'zap', color: '#F59E0B' },
  { name: 'Gas', nameUrdu: 'گیس', icon: 'flame', color: '#EF4444' },
  { name: 'Internet', nameUrdu: 'انٹرنیٹ', icon: 'wifi', color: '#3B82F6' },
  { name: 'Phone', nameUrdu: 'فون', icon: 'phone', color: '#8B5CF6' },
  { name: 'Grocery', nameUrdu: 'گروسری', icon: 'shopping-cart', color: '#10B981' },
  { name: 'Transport', nameUrdu: 'سواری', icon: 'car', color: '#F97316' },
  { name: 'Rent', nameUrdu: 'کرایہ', icon: 'home', color: '#6B7280' },
  { name: 'School Fees', nameUrdu: 'فیس', icon: 'book', color: '#EC4899' },
  { name: 'Medical', nameUrdu: 'طبی', icon: 'heart', color: '#EF4444' },
  { name: 'Food & Dining', nameUrdu: 'کھانا', icon: 'utensils', color: '#FBBF24' },
  { name: 'Shopping', nameUrdu: 'خریداری', icon: 'shopping-bag', color: '#A78BFA' },
  { name: 'Recharge', nameUrdu: 'ریچارج', icon: 'battery-charging', color: '#34D399' },
  { name: 'Other', nameUrdu: 'دیگر', icon: 'more-horizontal', color: '#9CA3AF' },
];

async function main() {
  console.log('Seeding default categories...');
  await prisma.category.deleteMany({ where: { familyId: null } });
  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((c) => ({ ...c, familyId: null })),
  });
  console.log(`Seeded ${DEFAULT_CATEGORIES.length} categories.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
