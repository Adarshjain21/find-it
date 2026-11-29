/**
 * Idempotent dev seed: 1 University + 3 Colleges (two under the university, one standalone),
 * per-college locations + a single SUPER_ADMIN + per-college ADMIN/MODERATOR/SECURITY/USER users.
 * Safe to re-run.
 */
import { PrismaClient, UserRole, Language } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const UNIVERSITY = {
  slug: 'demo-university',
  name: 'Demo University',
  city: 'New Delhi',
  state: 'Delhi',
  country: 'India',
};

const COLLEGES = [
  {
    slug: 'demo-engineering-college',
    name: 'Demo Engineering College',
    universitySlug: 'demo-university' as string | null,
    centroidLat: 28.5449,
    centroidLng: 77.1926,
    contactEmail: 'help@eng.demo-university.edu',
  },
  {
    slug: 'demo-business-college',
    name: 'Demo Business College',
    universitySlug: 'demo-university' as string | null,
    centroidLat: 28.5580,
    centroidLng: 77.2000,
    contactEmail: 'help@business.demo-university.edu',
  },
  {
    slug: 'standalone-polytechnic',
    name: 'Standalone Polytechnic',
    universitySlug: null as string | null,
    centroidLat: 28.6000,
    centroidLng: 77.2500,
    contactEmail: 'help@polytech.demo.local',
  },
];

const LOCATION_TEMPLATES = [
  { slug: 'main-library', name: 'Main Library', dLat: 0.0012, dLng: 0.0002, aliases: ['library', 'central library'] },
  { slug: 'cafeteria', name: 'Cafeteria', dLat: -0.0004, dLng: 0.0005, aliases: ['canteen', 'food court', 'mess'] },
  { slug: 'admin-block', name: 'Admin Block', dLat: 0.0003, dLng: -0.0005, aliases: ['administration', 'office block'] },
  { slug: 'sports-complex', name: 'Sports Complex', dLat: -0.0009, dLng: 0.0014, aliases: ['gym', 'ground', 'playground'] },
  { slug: 'hostel-a', name: 'Hostel A', dLat: -0.0014, dLng: -0.0008, aliases: ['boys hostel'] },
  { slug: 'parking-lot', name: 'Parking Lot', dLat: -0.0007, dLng: 0.0009, aliases: ['parking', 'bike stand'] },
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

async function seedUniversity() {
  return prisma.university.upsert({
    where: { slug: UNIVERSITY.slug },
    update: {
      name: UNIVERSITY.name,
      city: UNIVERSITY.city,
      state: UNIVERSITY.state,
      country: UNIVERSITY.country,
    },
    create: UNIVERSITY,
  });
}

async function seedColleges(universityId: string) {
  const out: { id: string; slug: string; centroidLat: number; centroidLng: number }[] = [];
  for (const c of COLLEGES) {
    const college = await prisma.college.upsert({
      where: { slug: c.slug },
      update: { name: c.name, timezone: 'Asia/Kolkata' },
      create: {
        slug: c.slug,
        name: c.name,
        timezone: 'Asia/Kolkata',
        centroidLat: c.centroidLat,
        centroidLng: c.centroidLng,
        contactEmail: c.contactEmail,
        universityId: c.universitySlug === UNIVERSITY.slug ? universityId : null,
      },
    });
    out.push({
      id: college.id,
      slug: college.slug,
      centroidLat: c.centroidLat,
      centroidLng: c.centroidLng,
    });
  }
  return out;
}

async function seedLocations(college: { id: string; centroidLat: number; centroidLng: number }) {
  for (const t of LOCATION_TEMPLATES) {
    const lat = college.centroidLat + t.dLat;
    const lng = college.centroidLng + t.dLng;
    await prisma.collegeLocation.upsert({
      where: { collegeId_slug: { collegeId: college.id, slug: t.slug } },
      update: { name: t.name, aliases: t.aliases, lat, lng },
      create: {
        collegeId: college.id,
        slug: t.slug,
        name: t.name,
        aliases: t.aliases,
        lat,
        lng,
      },
    });
    await prisma.$executeRawUnsafe(
      `UPDATE college_locations
          SET geom = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
        WHERE college_id = $3::uuid AND slug = $4`,
      lng,
      lat,
      college.id,
      t.slug,
    );
  }
}

async function seedCategories() {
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

async function seedUser(
  email: string,
  name: string,
  role: UserRole,
  password: string,
  collegeId: string | null,
) {
  const hash = await argon2.hash(password, { type: argon2.argon2id });
  const user = await prisma.user.upsert({
    where: { email },
    update: { role, isActive: true, isEmailVerified: true, collegeId },
    create: {
      email,
      passwordHash: hash,
      role,
      isEmailVerified: true,
      collegeId,
    },
  });
  await prisma.userProfile.upsert({
    where: { userId: user.id },
    update: { displayName: name, language: Language.en },
    create: {
      userId: user.id,
      displayName: name,
      language: Language.en,
    },
  });
  return user;
}

async function seedUsers(colleges: { id: string; slug: string }[]) {
  await seedUser('platform@demo.local', 'Platform Super-Admin', UserRole.SUPER_ADMIN, 'ChangeMe!123', null);

  for (const c of colleges) {
    const s = c.slug;
    await seedUser(`admin.${s}@demo.local`, `${s} Admin`, UserRole.ADMIN, 'ChangeMe!123', c.id);
    await seedUser(`moderator.${s}@demo.local`, `${s} Moderator`, UserRole.MODERATOR, 'ChangeMe!123', c.id);
    await seedUser(`security.${s}@demo.local`, `${s} Security`, UserRole.SECURITY, 'ChangeMe!123', c.id);
    await seedUser(`alice.${s}@demo.local`, `Alice at ${s}`, UserRole.USER, 'ChangeMe!123', c.id);
    await seedUser(`bob.${s}@demo.local`, `Bob at ${s}`, UserRole.USER, 'ChangeMe!123', c.id);
  }
}

async function main() {
  console.log('Seeding university…');
  const university = await seedUniversity();

  console.log('Seeding colleges…');
  const colleges = await seedColleges(university.id);

  console.log('Seeding college locations…');
  for (const c of colleges) {
    await seedLocations(c);
  }

  console.log('Seeding item categories…');
  await seedCategories();

  console.log('Seeding demo users…');
  await seedUsers(colleges);

  console.log('\nSeed complete.');
  console.log('Super-admin : platform@demo.local  /  ChangeMe!123');
  console.log('Per-college pattern: {admin,moderator,security,alice,bob}.<college-slug>@demo.local');
  console.log('College slugs: demo-engineering-college, demo-business-college, standalone-polytechnic');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
