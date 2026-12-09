import React, { useCallback, useEffect, useState } from 'react';
import { loanService } from '@/services/loanService';
import { requestService } from '@/services/requestService';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Loan } from '@/types/api';
import { Page, Loading, ErrorBox, Empty, Panel, dateLabel, button, dangerButton, secondaryButton, apiMessage } from '@/features/shared/Page';
import { LoanActionModal } from './LoanModals';

const LabAssistantDashboard: React.FC = () => {
  const [pending, setPending] = useState<Loan[]>([]); const [active, setActive] = useState<Loan[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const [tab, setTab] = useState<'entrega'|'prestamo'>('entrega'); const [selected, setSelected] = useState<Loan | null>(null); const [mode, setMode] = useState<'deliver'|'return'>('deliver'); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { setLoading(true); try { const [p, a] = await Promise.all([loanService.pendingDelivery(), loanService.active()]); setPending(p); setActive(a); } catch (e) { setError(apiMessage(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const open = (loan: Loan, action: 'deliver'|'return') => { setSelected(loan); setMode(action); };
  const cancel = async (loan: Loan) => { if (!window.confirm('¿Cancelar la solicitud aprobada no recogida? El equipo quedará disponible.')) return; setBusy(true); try { await requestService.cancelByAssistant(loan.loanRequestId); setMessage('Solicitud cancelada y equipo liberado.'); await load(); } catch (e) { setError(apiMessage(e)); } finally { setBusy(false); } };
  return <Page title="Ventanilla del laboratorio" subtitle="Entregas, devoluciones y solicitudes aprobadas de su laboratorio.">
    {error && <ErrorBox message={error} />}{message && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{message}</div>}
    <div className="flex gap-2"><button className={tab === 'entrega' ? button : secondaryButton} onClick={() => setTab('entrega')}>Pendientes ({pending.length})</button><button className={tab === 'prestamo' ? button : secondaryButton} onClick={() => setTab('prestamo')}>En préstamo ({active.length})</button></div>
    {loading ? <Loading /> : tab === 'entrega' ? <Panel title="Préstamos aprobados pendientes de entrega">{pending.length === 0 ? <Empty>No hay entregas pendientes.</Empty> : <LoanTable rows={pending} action={l => <div className="flex gap-2"><button className={button} onClick={() => open(l, 'deliver')}>Entregar</button><button className={dangerButton} disabled={busy} onClick={() => cancel(l)}>Cancelar no reclamada</button></div>} />}</Panel> : <Panel title="Préstamos activos y devoluciones">{active.length === 0 ? <Empty>No hay préstamos activos.</Empty> : <LoanTable rows={active} overdue action={l => <button className={button} onClick={() => open(l, 'return')}>Registrar devolución</button>} />}</Panel>}
    <LoanActionModal loan={selected} mode={mode} onClose={() => setSelected(null)} onDone={async msg => { setSelected(null); setMessage(msg); await load(); }} />
  </Page>;
};
const LoanTable: React.FC<{ rows: Loan[]; action: (loan: Loan) => React.ReactNode; overdue?: boolean }> = ({ rows, action, overdue }) => <div className="overflow-x-auto"><table className="w-full min-w-[750px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase"><tr><th className="p-3">Estudiante</th><th className="p-3">Equipo</th><th className="p-3">Compromiso</th>{overdue && <th className="p-3">Estado</th>}<th className="p-3">Acciones</th></tr></thead><tbody className="divide-y">{rows.map(l => { const late = overdue && new Date(l.dueDate) < new Date(); return <tr key={l.id} className={late ? 'bg-red-50' : ''}><td className="p-3">{l.student?.name || `#${l.studentId}`}</td><td className="p-3">{l.equipment?.name || `#${l.equipmentId}`}</td><td className="p-3">{dateLabel(l.dueDate)}</td>{overdue && <td className="p-3"><StatusBadge status={late ? 'Vencido' : l.status} variant={late ? 'vencido' : undefined} /></td>}<td className="p-3">{action(l)}</td></tr>; })}</tbody></table></div>;
export default LabAssistantDashboard;