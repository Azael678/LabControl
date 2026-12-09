import React, { useEffect, useState } from 'react';
import { requestService } from '@/services/requestService';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Request } from '@/types/api';
import { Page, Loading, ErrorBox, Empty, Panel, dateLabel, apiMessage } from '@/features/shared/Page';

const TeacherHistory: React.FC = () => {
  const [rows, setRows] = useState<Request[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { requestService.list().then(data => setRows(data.filter(r => ['Aprobada','Rechazada'].includes(r.status)))).catch(e => setError(apiMessage(e))).finally(() => setLoading(false)); }, []);
  return <Page title="Seguimiento de solicitudes atendidas" subtitle="Solicitudes dirigidas que ya fueron autorizadas o rechazadas.">
    {error && <ErrorBox message={error} />}{loading ? <Loading /> : rows.length === 0 ? <Empty>Aún no ha atendido solicitudes.</Empty> : <Panel><div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase"><tr><th className="p-3">Fecha</th><th className="p-3">Estudiante</th><th className="p-3">Equipo</th><th className="p-3">Estado</th><th className="p-3">Motivo de la solicitud</th></tr></thead><tbody className="divide-y">{rows.map(r => <tr key={r.id}><td className="p-3">{dateLabel(r.updatedAt)}</td><td className="p-3">{r.student?.name || `#${r.studentId}`}</td><td className="p-3">{r.equipment?.name || `#${r.equipmentId}`}</td><td className="p-3"><StatusBadge status={r.status} /></td><td className="p-3">{r.reason}</td></tr>)}</tbody></table></div></Panel>}
  </Page>;
};
export default TeacherHistory;