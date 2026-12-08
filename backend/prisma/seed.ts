import { PrismaClient, EquipmentStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SALT_ROUNDS = 10;

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

async function main() {
  console.log('🌱 Iniciando seed idempotente...');

  const roleData = [
    { codigo: 'ACT-01', nombre: 'Administrador del Sistema' },
    { codigo: 'ACT-02', nombre: 'Encargado de Laboratorio' },
    { codigo: 'ACT-03', nombre: 'Docente' },
    { codigo: 'ACT-04', nombre: 'Estudiante' },
  ];

  const roles: Record<string, { id: number }> = {};
  for (const r of roleData) {
    const role = await prisma.role.upsert({
      where: { codigo: r.codigo },
      update: { nombre: r.nombre },
      create: r,
    });
    roles[r.codigo] = { id: role.id };
  }
  console.log(`✅ Roles: ${Object.keys(roles).length} creados/verificados`);

  const labData = [
    { name: 'Laboratorio de Computación', activo: true },
    { name: 'Laboratorio de Electrónica', activo: true },
  ];

  const labs: Record<string, { id: number }> = {};
  for (const l of labData) {
    const lab = await prisma.laboratory.upsert({
      where: { name: l.name },
      update: { activo: l.activo },
      create: l,
    });
    labs[l.name] = { id: lab.id };
  }
  console.log(`✅ Laboratorios: ${Object.keys(labs).length} creados/verificados`);

  const adminRoleId = roles['ACT-01'].id;
  const encargadoRoleId = roles['ACT-02'].id;
  const lab1Id = labs['Laboratorio de Computación'].id;

  const userData = [
    {
      email: 'admin@lab.com',
      password: 'Admin123!',
      name: 'Administrador del Sistema',
      roleId: adminRoleId,
      laboratoryId: null,
    },
    {
      email: 'encargado@lab.com',
      password: 'Encargado123!',
      name: 'Encargado de Laboratorio',
      roleId: encargadoRoleId,
      laboratoryId: lab1Id,
    },
    {
      email: 'docente@lab.com',
      password: 'Docente123!',
      name: 'Docente de Prueba',
      roleId: roles['ACT-03'].id,
      laboratoryId: null,
    },
    {
      email: 'estudiante@lab.com',
      password: 'Estudiante123!',
      name: 'Estudiante de Prueba',
      roleId: roles['ACT-04'].id,
      laboratoryId: null,
    },
  ];

  const users: Record<string, { id: number }> = {};
  for (const u of userData) {
    const hashedPassword = await hashPassword(u.password);
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        password: hashedPassword,
        name: u.name,
        roleId: u.roleId,
        laboratoryId: u.laboratoryId,
        activo: true,
      },
      create: {
        email: u.email,
        password: hashedPassword,
        name: u.name,
        roleId: u.roleId,
        laboratoryId: u.laboratoryId,
        activo: true,
      },
    });
    users[u.email] = { id: user.id };
  }
  console.log(`✅ Usuarios: ${Object.keys(users).length} creados/verificados`);

  const equipmentData = [
    { codigoInstitucional: 'EQ-001', name: 'Laptop Dell Latitude', brand: 'Dell', model: 'Latitude 5430', category: 'Computo', description: 'Laptop para prácticas de programación', status: EquipmentStatus.Disponible, statusReason: null, laboratoryId: labs['Laboratorio de Computación'].id },
    { codigoInstitucional: 'EQ-002', name: 'Proyector Epson', brand: 'Epson', model: 'PowerLite X49', category: 'AudioVisual', description: 'Proyector para presentaciones', status: EquipmentStatus.Disponible, statusReason: null, laboratoryId: labs['Laboratorio de Computación'].id },
    { codigoInstitucional: 'EQ-003', name: 'Osciloscopio Rigol', brand: 'Rigol', model: 'DS1054Z', category: 'Medicion', description: 'Osciloscopio digital 4 canales', status: EquipmentStatus.Disponible, statusReason: null, laboratoryId: labs['Laboratorio de Electrónica'].id },
    { codigoInstitucional: 'EQ-004', name: 'Multímetro Fluke', brand: 'Fluke', model: '117', category: 'Medicion', description: 'Multímetro digital True RMS', status: EquipmentStatus.EnMantenimiento, statusReason: 'Calibración periódica', laboratoryId: labs['Laboratorio de Electrónica'].id },
    { codigoInstitucional: 'EQ-005', name: 'Laptop HP EliteBook', brand: 'HP', model: 'EliteBook 840', category: 'Computo', description: 'Laptop para diseño y simulación', status: EquipmentStatus.DadoDeBaja, statusReason: 'Obsolescencia de hardware', laboratoryId: labs['Laboratorio de Computación'].id },
    { codigoInstitucional: 'EQ-006', name: 'Generador de Funciones', brand: 'Rigol', model: 'DG1022Z', category: 'Medicion', description: 'Generador de señales 20MHz', status: EquipmentStatus.Disponible, statusReason: null, laboratoryId: labs['Laboratorio de Electrónica'].id },
    { codigoInstitucional: 'EQ-007', name: 'Tablet iPad', brand: 'Apple', model: 'iPad 9th Gen', category: 'Computo', description: 'Tablet para lectura y consultas', status: EquipmentStatus.Disponible, statusReason: null, laboratoryId: labs['Laboratorio de Computación'].id },
    { codigoInstitucional: 'EQ-008', name: 'Soldadora Estacion', brand: 'Weller', model: 'WD1002', category: 'Herramienta', description: 'Estación de soldadura para electrónica', status: EquipmentStatus.EnMantenimiento, statusReason: 'Punta desgastada', laboratoryId: labs['Laboratorio de Electrónica'].id },
  ];

  const adminUserId = users['admin@lab.com'].id;
  let equipmentsCreated = 0;
  for (const e of equipmentData) {
    await prisma.equipment.upsert({
      where: { codigoInstitucional: e.codigoInstitucional },
      update: {
        name: e.name,
        brand: e.brand,
        model: e.model,
        category: e.category,
        description: e.description,
        status: e.status,
        statusReason: e.statusReason,
        laboratoryId: e.laboratoryId,
        createdBy: adminUserId,
      },
      create: {
        codigoInstitucional: e.codigoInstitucional,
        name: e.name,
        brand: e.brand,
        model: e.model,
        category: e.category,
        description: e.description,
        status: e.status,
        statusReason: e.statusReason,
        laboratoryId: e.laboratoryId,
        createdBy: adminUserId,
      },
    });
    equipmentsCreated++;
  }
  console.log(`✅ Equipos: ${equipmentsCreated} creados/verificados`);

  console.log('🎉 Seed completado exitosamente');
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });