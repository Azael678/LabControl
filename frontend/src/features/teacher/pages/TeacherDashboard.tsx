import React, { useCallback, useEffect, useState } from 'react';
import { requestService } from '@/services/requestService';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Request } from '@/types/api';
import { Page, Loading, ErrorBox, Empty, Panel, dateLabel, input, button, dangerButton, apiMessage } from '@/features/shared/Page';

const TeacherDashboard: React.FC = () => {
  const [rows, setRows] = useState<Request[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [filter, setFilter] = useState('Pendiente'); const [selected, setSelected] = useState<Request | null>(null); const [approving, setApproving] = useState<Request | null>(null); const [reason, setReason] = useState(''); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { setLoading(true); try { setRows(await requestService.list()); } catch (e) { setError(apiMessage(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const approve = async () => { if (!approving) return; setBusy(true); try { await requestService.approve(approving.id); setApproving(null); await load(); } catch (e) { setError(apiMessage(e)); } finally { setBusy(false); } };
  const reject = async (e: React.FormEvent) => { e.preventDefault(); if (!selected) return; setBusy(true); try { await requestService.reject(selected.id, reason); setSelected(null); setReason(''); await load(); } catch (err) { setError(apiMessage(err)); } finally { setBusy(false); } };
  const filtered = filter === 'Todas' ? rows : rows.filter(r => r.status === filter);
  return <Page title="Solicitudes dirigidas a mí" subtitle="Autorización académica de préstamos asignados por los estudiantes.">
    {error && <ErrorBox message={error} />}<div className="flex flex-wrap gap-2">{['Pendiente','Aprobada','Rechazada','Todas'].map(s => <button key={s} onClick={() => setFilter(s)} className={`rounded-lg px-3 py-2 text-sm ${filter === s ? 'bg-blue-600 text-white' : 'border bg-white text-gray-600'}`}>{s}</button>)}</div>
    {loading ? <Loading /> : filtered.length === 0 ? <Empty>No hay solicitudes en este estado.</Empty> : <Panel><div className="overflow-x-auto"><table className="w-full min-w-[750px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase"><tr><th className="p-3">Estudiante</th><th className="p-3">Equipo</th><th className="p-3">Compromiso</th><th className="p-3">Motivo</th><th className="p-3">Estado</th><th className="p-3">Acciones</th></tr></thead><tbody className="divide-y">{filtered.map(r => <tr key={r.id}><td className="p-3">{r.student?.name || `#${r.studentId}`}</td><td className="p-3">{r.equipment?.name || `#${r.equipmentId}`}</td><td className="p-3">{dateLabel(r.dueDate)}</td><td className="p-3 max-w-xs">{r.reason}</td><td className="p-3"><StatusBadge status={r.status} /></td><td className="p-3">{r.status === 'Pendiente' && <div className="flex gap-2"><button className={button} disabled={busy} onClick={() => setApproving(r)}>Autorizar</button><button className={dangerButton} disabled={busy} onClick={() => setSelected(r)}>Rechazar</button></div>}</td></tr>)}</tbody></table></div></Panel>}
    <ConfirmModal isOpen={!!approving} onCancel={() => setApproving(null)} onConfirm={approve} title="Autorizar solicitud" message={`¿Confirma la autorización del préstamo de ${approving?.equipment?.name || 'este equipo'}? El equipo quedará reservado.`} confirmLabel={busy ? 'Autorizando...' : 'Autorizar'} />
    <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Rechazar solicitud"><form onSubmit={reject} className="space-y-4"><p className="text-sm text-gray-600">Debe indicar el motivo académico del rechazo. Esta acción no se puede deshacer.</p><label className="block text-sm font-medium">Motivo obligatorio<textarea autoFocus required className={`${input} mt-1 min-h-28`} value={reason} onChange={e => setReason(e.target.value)} /></label><div className="flex justify-end gap-2"><button type="button" className={button} onClick={() => setSelected(null)}>Volver</button><button className={dangerButton} disabled={busy || !reason.trim()}>{busy ? 'Rechazando...' : 'Confirmar rechazo'}</button></div></form></Modal>
  </Page>;
};
export default TeacherDashboard;