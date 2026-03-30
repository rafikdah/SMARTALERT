import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const dept = await prisma.departement.create({
    data: { nom: 'Production' }
  });

  const shift = await prisma.shift.create({
    data: {
      nom: 'Matin',
      heureDebut: new Date('2024-01-01T06:00:00'),
      heureFin: new Date('2024-01-01T14:00:00'),
    }
  });

  await prisma.user.create({
    data: {
      nom: 'Rafik',
      prenom: 'Admin',
      email: 'admin@smartalert.com',
      matricule: 'ADM001',
      passwordHash: await bcrypt.hash('rafik123', 10),
      role: 'PLANT_MANAGER',
      departementId: dept.id,
      shiftId: shift.id,
    }
  });

  console.log('✅ Seed terminé !');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());