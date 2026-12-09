import { EquipmentStatus, LoanStatus, PrismaClient, RequestStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const DEMO_PASSWORD = 'DemoLab123!';

async function main() {
  const [adminRole, assistantRole, teacherRole, studentRole] = await Promise.all([
    prisma.role.findUniqueOrThrow({ where: { codigo: 'ACT-01' } }),
    prisma.role.findUniqueOrThrow({ where: { codigo: 'ACT-02' } }),
    prisma.role.findUniqueOrThrow({ where: { codigo: 'ACT-03' } }),
    prisma.role.findUniqueOrThrow({ where: { codigo: 'ACT-04' } }),
  ]);
  const computerLab = await prisma.laboratory.findUniqueOrThrow({
    where: { name: 'Laboratorio de Computación' },
  });

  const password = await bcrypt.hash(DEMO_PASSWORD, 10);
  const demoUsers = [
    { email: 'demo.docente@lab.com', name: 'Docente Demo', roleId: teacherRole.id, laboratoryId: null },
    { email: 'demo.estudiante@lab.com', name: 'Estudiante Demo', roleId: studentRole.id, laboratoryId: null },
    { email: 'demo.prestamos@lab.com', name: 'Estudiante con Préstamo Demo', roleId: studentRole.id, laboratoryId: null },
    { email: 'demo.incidencia@lab.com', name: 'Estudiante con Incidencia Demo', roleId: studentRole.id, laboratoryId: null },
    { email: 'demo.mora@lab.com', name: 'Estudiante con Préstamo Vencido Demo', roleId: studentRole.id, laboratoryId: null },
    { email: 'demo.encargado@lab.com', name: 'Encargado Demo', roleId: assistantRole.id, laboratoryId: computerLab.id },
    { email: 'demo.admin@lab.com', name: 'Administrador Demo', roleId: adminRole.id, laboratoryId: null },
  ];

  const users: Record<string, { id: number }> = {};
  for (const user of demoUsers) {
    const saved = await prisma.user.upsert({
      where: { email: user.email },
      update: { ...user, password, activo: true },
      create: { ...user, password, activo: true },
      select: { id: true },
    });
    users[user.email] = saved;
  }

  const teacherId = users['demo.docente@lab.com'].id;
  const assistantId = users['demo.encargado@lab.com'].id;
  const requestStudentId = users['demo.estudiante@lab.com'].id;
  const activeStudentId = users['demo.prestamos@lab.com'].id;
  const incidentStudentId = users['demo.incidencia@lab.com'].id;
  const overdueStudentId = users['demo.mora@lab.com'].id;
  const adminId = users['demo.admin@lab.com'].id;

  const equipmentData = [
    { code: 'DMO-001', name: 'Laptop Demo para solicitud pendiente', category: 'Computo', status: EquipmentStatus.Disponible },
    { code: 'DMO-002', name: 'Proyector Demo para solicitud rechazada', category: 'AudioVisual', status: EquipmentStatus.Disponible },
    { code: 'DMO-003', name: 'Generador Demo pendiente de entrega', category: 'Medicion', status: EquipmentStatus.Reservado },
    { code: 'DMO-004', name: 'Tablet Demo en préstamo activo', category: 'Computo', status: EquipmentStatus.EnPrestamo },
    { code: 'DMO-005', name: 'Multímetro Demo con incidencia', category: 'Medicion', status: EquipmentStatus.Danado },
    { code: 'DMO-006', name: 'Laptop Demo con préstamo vencido', category: 'Computo', status: EquipmentStatus.EnPrestamo },
    { code: 'DMO-007', name: 'Cámara Demo disponible', category: 'AudioVisual', status: EquipmentStatus.Disponible },
  ];

  const equipment: Record<string, { id: number }> = {};
  for (const item of equipmentData) {
    const laboratoryId = computerLab.id;
    equipment[item.code] = await prisma.equipment.upsert({
      where: { codigoInstitucional: item.code },
      update: {
        name: item.name,
        brand: 'LabControl',
        model: 'Demo',
        category: item.category,
        description: 'Equipo de demostración, creado por el seed de datos demo.',
        status: item.status,
        statusReason: null,
        laboratoryId,
        createdBy: adminId,
      },
      create: {
        codigoInstitucional: item.code,
        name: item.name,
        brand: 'LabControl',
        model: 'Demo',
        category: item.category,
        description: 'Equipo de demostración, creado por el seed de datos demo.',
        status: item.status,
        laboratoryId,
        createdBy: adminId,
      },
      select: { id: true },
    });
  }

  const now = Date.now();
  const dateInDays = (days: number) => new Date(now + days * 24 * 60 * 60 * 1000);
  const scenarios = [
    {
      marker: 'DEMO-SEED:PENDIENTE',
      code: 'DMO-001',
      studentId: requestStudentId,
      status: RequestStatus.Pendiente,
      dueDate: dateInDays(7),
      rejectionReason: null,
      loanStatus: null,
    },
    {
      marker: 'DEMO-SEED:RECHAZADA',
      code: 'DMO-002',
      studentId: requestStudentId,
      status: RequestStatus.Rechazada,
      dueDate: dateInDays(7),
      rejectionReason: 'La solicitud se rechaza para demostrar el flujo de autorización.',
      loanStatus: null,
    },
    {
      marker: 'DEMO-SEED:PENDIENTE-ENTREGA',
      code: 'DMO-003',
      studentId: requestStudentId,
      status: RequestStatus.Aprobada,
      dueDate: dateInDays(7),
      rejectionReason: null,
      loanStatus: LoanStatus.Reservado,
    },
    {
      marker: 'DEMO-SEED:PRESTAMO-ACTIVO',
      code: 'DMO-004',
      studentId: activeStudentId,
      status: RequestStatus.Aprobada,
      dueDate: dateInDays(5),
      rejectionReason: null,
      loanStatus: LoanStatus.EnPrestamo,
    },
    {
      marker: 'DEMO-SEED:INCIDENCIA-ABIERTA',
      code: 'DMO-005',
      studentId: incidentStudentId,
      status: RequestStatus.Aprobada,
      dueDate: dateInDays(5),
      rejectionReason: null,
      loanStatus: LoanStatus.ConIncidencia,
    },
    {
      marker: 'DEMO-SEED:PRESTAMO-VENCIDO',
      code: 'DMO-006',
      studentId: overdueStudentId,
      status: RequestStatus.Aprobada,
      dueDate: dateInDays(-3),
      rejectionReason: null,
      loanStatus: LoanStatus.EnPrestamo,
    },
  ];

  for (const scenario of scenarios) {
    const equipmentId = equipment[scenario.code].id;
    const request = await prisma.loanRequest.findFirst({ where: { reason: scenario.marker } });
    const savedRequest = request
      ? await prisma.loanRequest.update({
          where: { id: request.id },
          data: {
            equipmentId,
            studentId: scenario.studentId,
            teacherId,
            status: scenario.status,
            dueDate: scenario.dueDate,
            rejectionReason: scenario.rejectionReason,
          },
        })
      : await prisma.loanRequest.create({
          data: {
            equipmentId,
            studentId: scenario.studentId,
            teacherId,
            status: scenario.status,
            dueDate: scenario.dueDate,
            rejectionReason: scenario.rejectionReason,
            reason: scenario.marker,
          },
        });

    if (scenario.loanStatus) {
      const loanStatus = scenario.loanStatus as LoanStatus;
      const loan = await prisma.loan.upsert({
        where: { loanRequestId: savedRequest.id },
        update: {
          equipmentId,
          studentId: scenario.studentId,
          status: loanStatus,
          dueDate: scenario.dueDate,
          deliveredBy: loanStatus === LoanStatus.Reservado ? null : assistantId,
          deliveredAt: loanStatus === LoanStatus.Reservado ? null : dateInDays(-1),
          returnedBy: loanStatus === LoanStatus.ConIncidencia ? assistantId : null,
          returnedAt: loanStatus === LoanStatus.ConIncidencia ? dateInDays(-1) : null,
          returnNotes: loanStatus === LoanStatus.ConIncidencia ? 'Devolución con daño para demostración.' : null,
        },
        create: {
          loanRequestId: savedRequest.id,
          equipmentId,
          studentId: scenario.studentId,
          status: loanStatus,
          dueDate: scenario.dueDate,
          deliveredBy: loanStatus === LoanStatus.Reservado ? null : assistantId,
          deliveredAt: loanStatus === LoanStatus.Reservado ? null : dateInDays(-1),
          returnedBy: loanStatus === LoanStatus.ConIncidencia ? assistantId : null,
          returnedAt: loanStatus === LoanStatus.ConIncidencia ? dateInDays(-1) : null,
          returnNotes: loanStatus === LoanStatus.ConIncidencia ? 'Devolución con daño para demostración.' : null,
        },
        select: { id: true },
      });

      if (loanStatus === LoanStatus.ConIncidencia) {
        await prisma.incident.upsert({
          where: { loanId: loan.id },
          update: {
            equipmentId,
            studentId: scenario.studentId,
            status: 'Abierta',
            damageDescription: 'Daño de demostración: requiere revisión técnica.',
            reportedBy: assistantId,
            resolvedBy: null,
            resolvedAt: null,
            resolutionNotes: null,
          },
          create: {
            loanId: loan.id,
            equipmentId,
            studentId: scenario.studentId,
            status: 'Abierta',
            damageDescription: 'Daño de demostración: requiere revisión técnica.',
            reportedBy: assistantId,
          },
        });
      }
    }
  }

  console.log(`Demo seed listo: ${demoUsers.length} usuarios, ${equipmentData.length} equipos, solicitudes pendientes/rechazadas/aprobadas, préstamos activos y vencidos, incidencia abierta.`);
  console.log('Cuentas añadidas: demo.admin@lab.com, demo.encargado@lab.com, demo.docente@lab.com y cuatro estudiantes demo.');
}

main()
  .catch((error) => {
    console.error('Error al crear datos de demostración:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
