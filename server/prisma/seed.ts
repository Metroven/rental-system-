import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, PropertyType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Never a fixed password: this file is public.
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 12) throw new Error('Set SEED_PASSWORD (at least 12 characters) before seeding');
  const passwordHash = await bcrypt.hash(password, 10);

  const upsertUser = (name: string, email: string, phone: string, role: 'ADMIN' | 'OWNER' | 'CLIENT') =>
    prisma.user.upsert({
      where: { email },
      update: {},
      create: { name, email, phone, role, passwordHash },
    });

  const admin = await upsertUser('Admin Taggi', 'admin@taggi.test', '255700000001', 'ADMIN');
  const owner = await upsertUser('Juma Owner', 'owner@taggi.test', '255700000002', 'OWNER');
  await upsertUser('Asha Juma', 'asha@taggi.test', '255700000003', 'CLIENT');

  if ((await prisma.property.count()) === 0) {
    const houses: Array<[string, PropertyType, number, number, string, string, number, number]> = [
      // title, type, rooms, rent (Tsh), area, address, lat, lng
      ['Chumba kizuri Sinza', 'ROOM', 1, 100000, 'Sinza', 'Sinza Mori, Kinondoni', -6.7783, 39.2339],
      ['Apartment Mikocheni', 'APARTMENT', 3, 500000, 'Mikocheni', 'Mikocheni B, Kinondoni', -6.7637, 39.2419],
      ['Nyumba ya kisasa Mbezi Beach', 'HOUSE', 4, 280000, 'Mbezi Beach', 'Africana Road, Kinondoni', -6.7217, 39.2161],
      ['Chumba Mwenge', 'ROOM', 1, 120000, 'Mwenge', 'Mwenge Mkwajuni, Kinondoni', -6.7691, 39.2441],
      ['Apartment Masaki', 'APARTMENT', 2, 650000, 'Masaki', 'Haile Selassie Road, Kinondoni', -6.7456, 39.2799],
      ['Nyumba Ubungo', 'HOUSE', 3, 350000, 'Ubungo', 'Ubungo Maji, Ubungo', -6.7955, 39.2217],
    ];
    for (const [i, h] of houses.entries()) {
      await prisma.property.create({
        data: {
          title: h[0], type: h[1], rooms: h[2], bathrooms: 1, rent: h[3], area: h[4], address: h[5],
          city: 'Dar es Salaam', lat: h[6], lng: h[7], status: 'AVAILABLE', ownerId: owner.id,
          description: 'Nyumba safi na salama, maji na umeme vinapatikana. Karibu na usafiri na maduka.',
          // Placeholder photos: replace with real uploads from the Add House screen.
          images: { create: [{ url: `https://picsum.photos/seed/taggi${i + 1}/800/600`, isCover: true }] },
        },
      });
    }
  }

  console.log('Seed done. Accounts (password: your SEED_PASSWORD):');
  console.log(` admin  ${admin.email}`);
  console.log(` owner  ${owner.email}`);
  console.log(' client asha@taggi.test');
}

main().finally(() => prisma.$disconnect());
