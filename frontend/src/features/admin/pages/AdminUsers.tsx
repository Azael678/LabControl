import React, { useCallback, useEffect, useState } from 'react';
import { userService } from '@/services/userService';
import { labService } from '@/services/labService';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Laboratory, User } from '@/types/api';
import { ROLE_LABELS } from '@/types/api';
import { Page, Loading, ErrorBox, Empty, Panel, button, secondaryButton, apiMessage } from '@/features/shared/Page';
import { UserFormModal } from './UserFormModal';

const AdminUsers: React.FC = () => {
  const [rows, setRows] = useState<User[]>([]); const [labs, setLabs] = useState<Laboratory[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [editing, setEditing] = useState<User | null>(null); const [open, setOpen] = useState(false); const [temporary, setTemporary] = useState(''); const [copied, setCopied] = useState(false);
  const load = useCallback(async () => { setLoading(true); try { const [u,l] = await Promise.all([userService.list(),labService.list()]); setRows(u); setLabs(l); } catch (e) { setError(apiMessage(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const toggle = async (u: User) => { try { await userService.setActive(u.id,!u.activo); await load(); } catch (e) { setError(apiMessage(e)); } };
  const reset = async (u: User) => { if (!window.confirm(`¿Restablecer la contraseña de ${u.name}?`)) return; try { const r = await userService.resetPassword(u.id); setTemporary(r.temporaryPassword); setCopied(false); } catch (e) { setError(apiMessage(e)); } };
  const copy = async () => { try { await navigator.clipboard.writeText(temporary); setCopied(true); } catch { setError('No se pudo copiar. Seleccione la contraseña manualmente.'); } };
  return <Page title="Gestión de usuarios" subtitle="Cuentas, roles, estado y restablecimiento de contraseñas.">
    {error && <ErrorBox message={error} />}<div><button className={button} onClick={() => {setEditing(null);setOpen(true);}}>Nuevo usuario</button></div>
    {loading ? <Loading /> : rows.length === 0 ? <Empty>No hay usuarios registrados.</Empty> : <Panel><div className="overflow-x-auto"><table className="w-full min-w-[800px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase"><tr><th className="p-3">Nombre</th><th className="p-3">Correo</th><th className="p-3">Rol</th><th className="p-3">Laboratorio</th><th className="p-3">Estado</th><th className="p-3">Acciones</th></tr></thead><tbody className="divide-y">{rows.map(u => <tr key={u.id}><td className="p-3 font-medium">{u.name}</td><td className="p-3">{u.email}</td><td className="p-3">{ROLE_LABELS[u.role] || u.role}</td><td className="p-3">{labs.find(l => l.id === u.laboratoryId)?.name || '—'}</td><td className="p-3"><StatusBadge status={u.activo ? 'Activo' : 'Suspendido'} variant={u.activo ? 'activo' : 'inactivo'} /></td><td className="p-3"><div className="flex flex-wrap gap-2"><button className={secondaryButton} onClick={() => {setEditing(u);setOpen(true);}}>Editar</button><button className={secondaryButton} onClick={() => toggle(u)}>{u.activo ? 'Suspender' : 'Activar'}</button><button className={secondaryButton} onClick={() => reset(u)}>Restablecer clave</button></div></td></tr>)}</tbody></table></div></Panel>}
    <UserFormModal key={editing?.id || 'new'} user={editing} open={open} labs={labs} onClose={() => setOpen(false)} onSaved={async () => {setOpen(false);await load();}} />
    <Modal isOpen={!!temporary} onClose={() => setTemporary('')} title="Contraseña temporal generada"><div className="space-y-4"><p className="text-sm text-gray-600">Esta clave se muestra una sola vez. Entréguela al usuario por un medio seguro.</p><div className="rounded-lg border bg-gray-50 p-4 text-center font-mono text-lg font-bold tracking-wide select-all">{temporary}</div><button className={button} onClick={copy}>{copied ? 'Copiada' : 'Copiar contraseña'}</button></div></Modal>
  </Page>;
};
export default AdminUsers;