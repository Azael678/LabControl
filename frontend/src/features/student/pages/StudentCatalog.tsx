import React, { useEffect, useState } from 'react';
import { EquipmentCatalog } from '@/features/shared/EquipmentCatalog';
import { Modal } from '@/components/ui/Modal';
import { userService } from '@/services/userService';
import { requestService } from '@/services/requestService';
import { rulesService } from '@/services/rulesService';
import type { Equipment } from '@/types/api';
import { ErrorBox, input, button, secondaryButton, isoDate, apiMessage } from '@/features/shared/Page';

const StudentCatalog: React.FC = () => {
  const [selected, setSelected] = useState<Equipment | null>(null); const [teachers, setTeachers] = useState<{id:number;name:string}[]>([]);
  const [teacherId, setTeacherId] = useState(''); const [dueDate, setDueDate] = useState(''); const [reason, setReason] = useState('');
  const [blocked, setBlocked] = useState(false); const [error, setError] = useState(''); const [success, setSuccess] = useState(''); const [saving, setSaving] = useState(false);
  useEffect(() => { Promise.all([userService.getTeachers(), rulesService.blockStatus()]).then(([t, b]) => { setTeachers(t); setBlocked(b.blocked); }).catch(e => setError(apiMessage(e))); }, []);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); if (!selected) return; if (new Date(`${dueDate}T23:59:59`) <= new Date()) { setError('La fecha de devolución debe ser futura.'); return; } setSaving(true); setError(''); try { await requestService.create({ equipmentId: selected.id, teacherId: Number(teacherId), dueDate: isoDate(dueDate), reason }); setSuccess(`Solicitud creada para ${selected.name}.`); setSelected(null); setTeacherId(''); setDueDate(''); setReason(''); } catch (err) { setError(apiMessage(err)); } finally { setSaving(false); } };
  return <><EquipmentCatalog title="Catálogo y solicitud de equipos" readOnly={false} requestDisabled={blocked} onRequest={setSelected} />
    {(error || success) && <div className="fixed bottom-4 right-4 z-40 max-w-md">{error ? <ErrorBox message={error} /> : <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">{success}</div>}</div>}
    <Modal isOpen={!!selected} onClose={() => setSelected(null)} title={`Solicitar ${selected?.name || 'equipo'}`}><form onSubmit={submit} className="space-y-4"><p className="text-sm text-gray-500">La solicitud quedará pendiente de autorización por el docente seleccionado.</p><label className="block text-sm font-medium">Docente autorizador<select required className={`${input} mt-1`} value={teacherId} onChange={e => setTeacherId(e.target.value)}><option value="">Seleccione un docente</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label><label className="block text-sm font-medium">Fecha compromiso de devolución<input required type="date" min={new Date(Date.now() + 86400000).toISOString().slice(0,10)} className={`${input} mt-1`} value={dueDate} onChange={e => setDueDate(e.target.value)} /></label><label className="block text-sm font-medium">Motivo académico<textarea required className={`${input} mt-1 min-h-24`} value={reason} onChange={e => setReason(e.target.value)} placeholder="Describa la actividad académica" /></label>{error && <ErrorBox message={error} />}<div className="flex justify-end gap-2"><button type="button" className={secondaryButton} onClick={() => setSelected(null)}>Cancelar</button><button className={button} disabled={saving || blocked}>{saving ? 'Enviando...' : 'Crear solicitud'}</button></div></form></Modal>
  </>;
};
export default StudentCatalog;