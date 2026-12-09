import React, { useCallback, useEffect, useState } from 'react';
import { labService } from '@/services/labService';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Laboratory } from '@/types/api';
import { Page, Loading, ErrorBox, Empty, Panel, input, button, secondaryButton, apiMessage } from '@/features/shared/Page';

const AdminLaboratories: React.FC = () => {
  const [rows, setRows] = useState<Laboratory[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [editing, setEditing] = useState<Laboratory | null>(null); const [open, setOpen] = useState(false); const [name, setName] = useState(''); const [active, setActive] = useState(true); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { setLoading(true); try { setRows(await labService.list()); } catch (e) { setError(apiMessage(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const showForm = (lab?: Laboratory) => { setEditing(lab || null); setName(lab?.name || ''); setActive(lab?.activo ?? true); setOpen(true); setError(''); };
  const save = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); try { if (editing) await labService.update(editing.id, { name, activo: active }); else await labService.create({ name, activo: active }); setOpen(false); await load(); } catch (err) { setError(apiMessage(err)); } finally { setBusy(false); } };
  const toggle = async (lab: Laboratory) => { try { await labService.toggleActive(lab.id, !lab.activo); await load(); } catch (e) { setError(apiMessage(e)); } };
  return <Page title="Laboratorios" subtitle="Cree, edite y active o desactive espacios de laboratorio.">
    {error && <ErrorBox message={error} />}<div><button className={button} onClick={() => showForm()}>Nuevo laboratorio</button></div>
    {loading ? <Loading /> : rows.length === 0 ? <Empty>No hay laboratorios registrados.</Empty> : <Panel><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-gray-50 text-xs uppercase"><tr><th className="p-3">ID</th><th className="p-3">Nombre</th><th className="p-3">Estado</th><th className="p-3">Acciones</th></tr></thead><tbody className="divide-y">{rows.map(l => <tr key={l.id}><td className="p-3">#{l.id}</td><td className="p-3 font-medium">{l.name}</td><td className="p-3"><StatusBadge status={l.activo ? 'Activo' : 'Inactivo'} variant={l.activo ? 'activo' : 'inactivo'} /></td><td className="p-3"><div className="flex gap-2"><button className={secondaryButton} onClick={() => showForm(l)}>Editar</button><button className={l.activo ? secondaryButton : button} onClick={() => toggle(l)}>{l.activo ? 'Desactivar' : 'Activar'}</button></div></td></tr>)}</tbody></table></div></Panel>}
    <Modal isOpen={open} onClose={() => setOpen(false)} title={editing ? 'Editar laboratorio' : 'Nuevo laboratorio'}><form onSubmit={save} className="space-y-4"><label className="block text-sm font-medium">Nombre<input required className={`${input} mt-1`} value={name} onChange={e => setName(e.target.value)} /></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} /> Laboratorio activo</label><div className="flex justify-end gap-2"><button type="button" className={secondaryButton} onClick={() => setOpen(false)}>Cancelar</button><button className={button} disabled={busy || !name.trim()}>{busy ? 'Guardando...' : 'Guardar'}</button></div></form></Modal>
  </Page>;
};
export default AdminLaboratories;