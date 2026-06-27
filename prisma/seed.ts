import 'dotenv/config';
import { PrismaClient } from '../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter } as never);

// ── Data ──────────────────────────────────────────────────────────

const CATEGORIES = [
  { name: 'Brakes',          nameFa: 'ترمز',            slug: 'brakes' },
  { name: 'Engine',          nameFa: 'موتور',           slug: 'engine' },
  { name: 'Suspension',      nameFa: 'تعلیق و فرمان',  slug: 'suspension' },
  { name: 'Electrical',      nameFa: 'برق خودرو',       slug: 'electrical' },
  { name: 'Filters',         nameFa: 'فیلترها',         slug: 'filters' },
  { name: 'Lighting',        nameFa: 'روشنایی',         slug: 'lighting' },
  { name: 'Cooling System',  nameFa: 'سیستم خنک‌کاری', slug: 'cooling' },
  { name: 'Transmission',    nameFa: 'گیربکس',          slug: 'transmission' },
  { name: 'Exhaust',         nameFa: 'اگزوز',           slug: 'exhaust' },
  { name: 'Body & Exterior', nameFa: 'بدنه و اکستریور', slug: 'body-exterior' },
];

const CAR_BRANDS: { name: string; nameFa: string; models: { name: string; nameFa: string; yearFrom: number; yearTo?: number }[] }[] = [
  {
    name: 'IKCO', nameFa: 'ایران خودرو',
    models: [
      { name: 'Peugeot 206',   nameFa: 'پژو ۲۰۶',   yearFrom: 2000 },
      { name: 'Peugeot 405',   nameFa: 'پژو ۴۰۵',   yearFrom: 1992 },
      { name: 'Samand',        nameFa: 'سمند',       yearFrom: 2002 },
      { name: 'Dena',          nameFa: 'دنا',        yearFrom: 2014 },
      { name: 'Runna',         nameFa: 'رانا',       yearFrom: 2008 },
      { name: 'Tara',          nameFa: 'تارا',       yearFrom: 2021 },
    ],
  },
  {
    name: 'SAIPA', nameFa: 'سایپا',
    models: [
      { name: 'Pride',         nameFa: 'پراید',      yearFrom: 1993, yearTo: 2019 },
      { name: 'Tiba',          nameFa: 'تیبا',       yearFrom: 2009 },
      { name: 'Shahin',        nameFa: 'شاهین',      yearFrom: 2021 },
      { name: 'Quick',         nameFa: 'کوییک',      yearFrom: 2018 },
      { name: 'Saina',         nameFa: 'ساینا',      yearFrom: 2014 },
    ],
  },
  {
    name: 'Toyota', nameFa: 'تویوتا',
    models: [
      { name: 'Camry',         nameFa: 'کمری',       yearFrom: 1982 },
      { name: 'Corolla',       nameFa: 'کرولا',      yearFrom: 1966 },
      { name: 'Land Cruiser',  nameFa: 'لندکروزر',   yearFrom: 1951 },
      { name: 'Prado',         nameFa: 'پرادو',      yearFrom: 1984 },
      { name: 'Yaris',         nameFa: 'یاریس',      yearFrom: 1999 },
      { name: 'RAV4',          nameFa: 'رَوْ فور',    yearFrom: 1994 },
      { name: 'Hilux',         nameFa: 'هایلوکس',    yearFrom: 1968 },
    ],
  },
  {
    name: 'Hyundai', nameFa: 'هیوندای',
    models: [
      { name: 'Sonata',        nameFa: 'سوناتا',     yearFrom: 1985 },
      { name: 'Elantra',       nameFa: 'النترا',     yearFrom: 1990 },
      { name: 'Tucson',        nameFa: 'توسان',      yearFrom: 2004 },
      { name: 'Santa Fe',      nameFa: 'سانتافه',    yearFrom: 2000 },
      { name: 'Accent',        nameFa: 'اکسنت',      yearFrom: 1994 },
      { name: 'i20',           nameFa: 'آی ۲۰',      yearFrom: 2008 },
    ],
  },
  {
    name: 'Kia', nameFa: 'کیا',
    models: [
      { name: 'Cerato',        nameFa: 'سراتو',      yearFrom: 2003 },
      { name: 'Sportage',      nameFa: 'اسپورتیج',   yearFrom: 1993 },
      { name: 'Sorento',       nameFa: 'سورنتو',     yearFrom: 2002 },
      { name: 'Pride (Kia)',   nameFa: 'پراید کیا',  yearFrom: 1987, yearTo: 2000 },
      { name: 'Optima',        nameFa: 'اوپتیما',    yearFrom: 2000 },
    ],
  },
  {
    name: 'Nissan', nameFa: 'نیسان',
    models: [
      { name: 'Patrol',        nameFa: 'پاترول',     yearFrom: 1951 },
      { name: 'Pickup',        nameFa: 'وانت نیسان', yearFrom: 1970 },
      { name: 'Maxima',        nameFa: 'ماکسیما',    yearFrom: 1981 },
      { name: 'X-Trail',       nameFa: 'ایکس تریل', yearFrom: 2000 },
      { name: 'Juke',          nameFa: 'جوک',        yearFrom: 2010 },
    ],
  },
  {
    name: 'Volkswagen', nameFa: 'فولکس‌واگن',
    models: [
      { name: 'Passat',        nameFa: 'پاسات',      yearFrom: 1973 },
      { name: 'Golf',          nameFa: 'گلف',        yearFrom: 1974 },
      { name: 'Tiguan',        nameFa: 'تیگوان',     yearFrom: 2007 },
      { name: 'Jetta',         nameFa: 'جتا',        yearFrom: 1979 },
    ],
  },
  {
    name: 'BMW', nameFa: 'بی‌ام‌و',
    models: [
      { name: '3 Series',      nameFa: 'سری ۳',      yearFrom: 1975 },
      { name: '5 Series',      nameFa: 'سری ۵',      yearFrom: 1972 },
      { name: '7 Series',      nameFa: 'سری ۷',      yearFrom: 1977 },
      { name: 'X5',            nameFa: 'ایکس ۵',     yearFrom: 1999 },
    ],
  },
  {
    name: 'Mercedes-Benz', nameFa: 'مرسدس بنز',
    models: [
      { name: 'C-Class',       nameFa: 'کلاس C',     yearFrom: 1993 },
      { name: 'E-Class',       nameFa: 'کلاس E',     yearFrom: 1993 },
      { name: 'S-Class',       nameFa: 'کلاس S',     yearFrom: 1972 },
      { name: 'GLC',           nameFa: 'GLC',        yearFrom: 2015 },
    ],
  },
  {
    name: 'Mazda', nameFa: 'مزدا',
    models: [
      { name: 'Mazda 3',       nameFa: 'مزدا ۳',     yearFrom: 2003 },
      { name: 'Mazda 6',       nameFa: 'مزدا ۶',     yearFrom: 2002 },
      { name: 'CX-5',          nameFa: 'سی‌ایکس ۵',  yearFrom: 2012 },
      { name: 'Mazda 2',       nameFa: 'مزدا ۲',     yearFrom: 2007 },
    ],
  },
  {
    name: 'Mitsubishi', nameFa: 'میتسوبیشی',
    models: [
      { name: 'Lancer',        nameFa: 'لنسر',       yearFrom: 1973 },
      { name: 'Galant',        nameFa: 'گالانت',     yearFrom: 1969 },
      { name: 'Pajero',        nameFa: 'پاجرو',      yearFrom: 1982 },
      { name: 'Outlander',     nameFa: 'اوتلندر',    yearFrom: 2001 },
    ],
  },
  {
    name: 'Honda', nameFa: 'هوندا',
    models: [
      { name: 'Accord',        nameFa: 'آکورد',      yearFrom: 1976 },
      { name: 'Civic',         nameFa: 'سیویک',      yearFrom: 1972 },
      { name: 'CR-V',          nameFa: 'سی آر وی',  yearFrom: 1995 },
    ],
  },
  {
    name: 'Peugeot', nameFa: 'پژو',
    models: [
      { name: '206',           nameFa: '۲۰۶',        yearFrom: 1998 },
      { name: '207',           nameFa: '۲۰۷',        yearFrom: 2006 },
      { name: '301',           nameFa: '۳۰۱',        yearFrom: 2012 },
      { name: '2008',          nameFa: '۲۰۰۸',       yearFrom: 2013 },
      { name: '3008',          nameFa: '۳۰۰۸',       yearFrom: 2008 },
      { name: '405',           nameFa: '۴۰۵',        yearFrom: 1987 },
    ],
  },
];

// Iran provinces and major cities
const PROVINCES: { name: string; nameFa: string; cities: { name: string; nameFa: string }[] }[] = [
  { name: 'Tehran',         nameFa: 'تهران',          cities: [{ name: 'Tehran',       nameFa: 'تهران' }, { name: 'Rey',          nameFa: 'ری' }, { name: 'Shemiranat', nameFa: 'شمیرانات' }, { name: 'Karaj', nameFa: 'کرج' }] },
  { name: 'Isfahan',        nameFa: 'اصفهان',         cities: [{ name: 'Isfahan',      nameFa: 'اصفهان' }, { name: 'Kashan',       nameFa: 'کاشان' }, { name: 'Najafabad', nameFa: 'نجف‌آباد' }] },
  { name: 'Fars',           nameFa: 'فارس',           cities: [{ name: 'Shiraz',       nameFa: 'شیراز' }, { name: 'Marvdasht',    nameFa: 'مرودشت' }] },
  { name: 'Khorasan Razavi',nameFa: 'خراسان رضوی',   cities: [{ name: 'Mashhad',      nameFa: 'مشهد' }, { name: 'Neyshabur',    nameFa: 'نیشابور' }, { name: 'Sabzevar', nameFa: 'سبزوار' }] },
  { name: 'East Azerbaijan',nameFa: 'آذربایجان شرقی', cities: [{ name: 'Tabriz',       nameFa: 'تبریز' }, { name: 'Maragheh',     nameFa: 'مراغه' }] },
  { name: 'West Azerbaijan',nameFa: 'آذربایجان غربی', cities: [{ name: 'Urmia',        nameFa: 'ارومیه' }, { name: 'Khoy',        nameFa: 'خوی' }] },
  { name: 'Gilan',          nameFa: 'گیلان',          cities: [{ name: 'Rasht',        nameFa: 'رشت' }, { name: 'Anzali',       nameFa: 'انزلی' }] },
  { name: 'Mazandaran',     nameFa: 'مازندران',       cities: [{ name: 'Sari',         nameFa: 'ساری' }, { name: 'Babol',        nameFa: 'بابل' }, { name: 'Amol', nameFa: 'آمل' }] },
  { name: 'Khuzestan',      nameFa: 'خوزستان',        cities: [{ name: 'Ahvaz',        nameFa: 'اهواز' }, { name: 'Dezful',       nameFa: 'دزفول' }] },
  { name: 'Kerman',         nameFa: 'کرمان',          cities: [{ name: 'Kerman',       nameFa: 'کرمان' }] },
  { name: 'Kermanshah',     nameFa: 'کرمانشاه',       cities: [{ name: 'Kermanshah',   nameFa: 'کرمانشاه' }] },
  { name: 'Yazd',           nameFa: 'یزد',            cities: [{ name: 'Yazd',         nameFa: 'یزد' }, { name: 'Meybod',       nameFa: 'میبد' }] },
  { name: 'Semnan',         nameFa: 'سمنان',          cities: [{ name: 'Semnan',       nameFa: 'سمنان' }, { name: 'Shahroud',     nameFa: 'شاهرود' }] },
  { name: 'Golestan',       nameFa: 'گلستان',         cities: [{ name: 'Gorgan',       nameFa: 'گرگان' }] },
  { name: 'Alborz',         nameFa: 'البرز',          cities: [{ name: 'Karaj',        nameFa: 'کرج' }] },
  { name: 'Qom',            nameFa: 'قم',             cities: [{ name: 'Qom',          nameFa: 'قم' }] },
  { name: 'Qazvin',         nameFa: 'قزوین',          cities: [{ name: 'Qazvin',       nameFa: 'قزوین' }] },
  { name: 'Hamadan',        nameFa: 'همدان',          cities: [{ name: 'Hamadan',      nameFa: 'همدان' }] },
  { name: 'Lorestan',       nameFa: 'لرستان',         cities: [{ name: 'Khorramabad',  nameFa: 'خرم‌آباد' }] },
  { name: 'Bushehr',        nameFa: 'بوشهر',          cities: [{ name: 'Bushehr',      nameFa: 'بوشهر' }] },
];

// ── Seed ─────────────────────────────────────────────────────────

async function main() {
  console.log('🌱 Seeding Yadakino database...\n');

  // Admin user
  const hash = await bcrypt.hash('Admin@123456', 12);
  const admin = await prisma.user.upsert({
    where:  { email: 'admin@yadakino.com' },
    update: { role: 'ADMIN' },
    create: { email: 'admin@yadakino.com', passwordHash: hash, fullName: 'مدیر سیستم', role: 'ADMIN', isActive: true, isVerified: true },
  });
  console.log(`✓ Admin: ${admin.email}`);

  // Categories
  for (const cat of CATEGORIES) {
    await prisma.category.upsert({ where: { slug: cat.slug }, update: {}, create: cat });
  }
  console.log(`✓ ${CATEGORIES.length} categories`);

  // Car brands & models
  let modelCount = 0;
  for (const brandData of CAR_BRANDS) {
    const { models, ...brandInfo } = brandData;
    const brand = await prisma.carBrand.upsert({
      where:  { name: brandInfo.name },
      update: { nameFa: brandInfo.nameFa },
      create: brandInfo,
    });
    for (const model of models) {
      await prisma.carModel.upsert({
        where:  { brandId_name: { brandId: brand.id, name: model.name } },
        update: {},
        create: { ...model, brandId: brand.id },
      });
      modelCount++;
    }
  }
  console.log(`✓ ${CAR_BRANDS.length} car brands, ${modelCount} car models`);

  // Provinces & cities
  let cityCount = 0;
  for (const prov of PROVINCES) {
    const { cities, ...provInfo } = prov;
    const province = await prisma.province.upsert({
      where:  { name: provInfo.name },
      update: {},
      create: provInfo,
    });
    for (const city of cities) {
      await prisma.city.upsert({
        where:  { provinceId_name: { provinceId: province.id, name: city.name } },
        update: {},
        create: { ...city, provinceId: province.id },
      });
      cityCount++;
    }
  }
  console.log(`✓ ${PROVINCES.length} provinces, ${cityCount} cities`);

  console.log('\n✅ Seed complete!');
  console.log('   Admin login: admin@yadakino.com / Admin@123456');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
