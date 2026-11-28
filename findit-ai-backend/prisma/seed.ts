/**
 * Idempotent dev seed: one campus, locations, categories, demo users (admin/student).
 * No destructive operations. Safe to re-run.
 *
 * Phases 4-8 will add lost/found reports + known matching pairs for the evaluation dataset.
 */
import { PrismaClient, UserRole, Language } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const CAMPUS = {
  slug: 'demo-campus',
  name: 'Demo University – Main Campus',
  timezone: 'Asia/Kolkata',
  centroidLat: 28.5449,
  centroidLng: 77.1926,
};

const LOCATIONS = [
  { slug: 'main-library', name: 'Main Library', lat: 28.5461, lng: 77.1928, aliases: ['library', 'central library'] },
  { slug: 'cafeteria', name: 'Cafeteria', lat: 28.5445, lng: 77.1931, aliases: ['canteen', 'food court', 'mess'] },
  { slug: 'admin-block', name: 'Admin Block', lat: 28.5452, lng: 77.1921, aliases: ['administration', 'office block'] },
  { slug: 'sports-complex', name: 'Sports Complex', lat: 28.5440, lng: 77.1940, aliases: ['gym', 'ground', 'playground'] },
  { slug: 'hostel-a', name: 'Hostel A', lat: 28.5435, lng: 77.1918, aliases: ['boys hostel'] },
  { slug: 'parking-lot', name: 'Parking Lot', lat: 28.5442, lng: 77.1935, aliases: ['parking', 'bike stand'] },
];

const CATEGORIES = [
  { slug: 'electronics', name: 'Electronics', icon: 'cpu' },
  { slug: 'mobile-phone', name: 'Mobile Phone', icon: 'smartphone', parentSlug: 'electronics' },
  { slug: 'laptop', name: 'Laptop', icon: 'laptop', parentSlug: 'electronics' },
  { slug: 'headphones', name: 'Headphones / Earbuds', icon: 'headphones', parentSlug: 'electronics' },
  { slug: 'personal-items', name: 'Personal Items', icon: 'briefcase' },
  { slug: 'wallet', name: 'Wallet', icon: 'wallet', parentSlug: 'personal-items' },
  { slug: 'id-card', name: 'ID Card', icon: 'badge', parentSlug: 'personal-items' },
  { slug: 'keys', name: 'Keys', icon: 'key', parentSlug: 'personal-items' },
  { slug: 'bags', name: 'Bags / Backpacks', icon: 'backpack' },
  { slug: 'books', name: 'Books & Stationery', icon: 'book' },
  { slug: 'clothing', name: 'Clothing', icon: 'shirt' },
  { slug: 'eyewear', name: 'Eyewear', icon: 'glasses' },
  { slug: 'water-bottle', name: 'Water Bottle', icon: 'droplet' },
  { slug: 'umbrella', name: 'Umbrella', icon: 'umbrella' },
  { slug: 'other', name: 'Other', icon: 'help-circle' },
];

async function seedCampus() {
  return prisma.campus.upsert({
    where: { slug: CAMPUS.slug },
    update: { name: CAMPUS.name, timezone: CAMPUS.timezone },
    create: {
      slug: CAMPUS.slug,
      name: CAMPUS.name,
      timezone: CAMPUS.timezone,
      centroidLat: CAMPUS.centroidLat,
      centroidLng: CAMPUS.centroidLng,
      contactEmail: 'help@demo-campus.edu',
    },
  });
}

async function seedLocations(campusId: string) {
  for (const loc of LOCATIONS) {
    await prisma.campusLocation.upsert({
      where: { campusId_slug: { campusId, slug: loc.slug } },
      update: { name: loc.name, aliases: loc.aliases, lat: loc.lat, lng: loc.lng },
      create: {
        campusId,
        slug: loc.slug,
        name: loc.name,
        aliases: loc.aliases,
        lat: loc.lat,
        lng: loc.lng,
      },
    });
    // Populate the PostGIS geography point via raw SQL (Prisma can't write Unsupported columns).
    await prisma.$executeRawUnsafe(
      `UPDATE campus_locations
          SET geom = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
        WHERE campus_id = $3::uuid AND slug = $4`,
      loc.lng,
      loc.lat,
      campusId,
      loc.slug,
    );
  }
}

async function seedCategories() {
  // Two passes: parents first so children can reference them.
  for (const c of CATEGORIES.filter((c) => !c.parentSlug)) {
    await prisma.itemCategory.upsert({
      where: { slug: c.slug },
      update: { name: c.name, icon: c.icon },
      create: { slug: c.slug, name: c.name, icon: c.icon },
    });
  }
  for (const c of CATEGORIES.filter((c) => !!c.parentSlug)) {
    const parent = await prisma.itemCategory.findUnique({ where: { slug: c.parentSlug! } });
    await prisma.itemCategory.upsert({
      where: { slug: c.slug },
      update: { name: c.name, icon: c.icon, parentId: parent?.id ?? null },
      create: { slug: c.slug, name: c.name, icon: c.icon, parentId: parent?.id ?? null },
    });
  }
}

async function seedUsers(campusId: string) {
  const users: { email: string; name: string; role: UserRole; password: string }[] = [
    { email: 'admin@demo.local', name: 'Demo Admin', role: UserRole.ADMIN, password: 'ChangeMe!123' },
    { email: 'moderator@demo.local', name: 'Demo Moderator', role: UserRole.MODERATOR, password: 'ChangeMe!123' },
    { email: 'security@demo.local', name: 'Demo Security', role: UserRole.SECURITY, password: 'ChangeMe!123' },
    { email: 'alice@demo.local', name: 'Alice Student', role: UserRole.USER, password: 'ChangeMe!123' },
    { email: 'bob@demo.local', name: 'Bob Student', role: UserRole.USER, password: 'ChangeMe!123' },
  ];

  for (const u of users) {
    const hash = await argon2.hash(u.password, { type: argon2.argon2id });
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { role: u.role, isActive: true, isEmailVerified: true },
      create: {
        email: u.email,
        passwordHash: hash,
        role: u.role,
        isEmailVerified: true,
      },
    });
    await prisma.userProfile.upsert({
      where: { userId: user.id },
      update: { displayName: u.name, language: Language.en, campusId },
      create: {
        userId: user.id,
        displayName: u.name,
        language: Language.en,
        campusId,
      },
    });
  }
}

async function main() {
  console.log('Seeding demo campus…');
  const campus = await seedCampus();

  console.log('Seeding campus locations…');
  await seedLocations(campus.id);

  console.log('Seeding item categories…');
  await seedCategories();

  console.log('Seeding demo users…');
  await seedUsers(campus.id);

  console.log('Seed complete.');
  console.log('Login with: alice@demo.local / ChangeMe!123   (role: USER)');
  console.log('          : admin@demo.local / ChangeMe!123   (role: ADMIN)');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
