import React, { useCallback, useEffect, useState } from 'react';
import { dashboardService } from '@/services/dashboardService';
import { rulesService } from '@/services/rulesService';
import { requestService } from '@/services/requestService';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Loan, Request } from '@/types/api';
import { Page, Loading, ErrorBox, Empty, Panel, dateLabel, dangerButton, apiMessage } from '@/features/shared/Page';

const StudentDashboard: React.FC = () => {
  const [data, setData] = useState<{ requests: Request[]; activeLoans: Loan[] }>({ requests: [], activeLoans: [] });
  const [block, setBlock] = useState({ blocked: false, reasons: [] as string[] });
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [busy, setBusy] = useState<number>();
  const load = useCallback(async () => { setLoading(true); setError(''); try { const [d, b] = await Promise.all([dashboardService.student(), rulesService.blockStatus()]); setData({ requests: d.requests || [], activeLoans: d.activeLoans || [] }); setBlock(b); } catch (e) { setError(apiMessage(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const cancel = async (id: number) => { setBusy(id); try { await requestService.cancel(id); await load(); } catch (e) { setError(apiMessage(e)); } finally { setBusy(undefined); } };
  if (loading) return <Loading />;
  return <Page title="Mi panel" subtitle="Estado de cuenta, solicitudes y préstamos activos.">
    {error && <ErrorBox message={error} />}
    <div className={`rounded-xl border p-5 ${block.blocked ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'}`}><div className="flex items-center justify-between gap-4"><div><h2 className="font-semibold text-gray-900">Estado de mi cuenta</h2><p className="text-sm text-gray-600">{block.blocked ? 'No puede crear nuevas solicitudes hasta resolver estos pendientes.' : 'Su cuenta está habilitada para solicitar equipos.'}</p></div><StatusBadge status={block.blocked ? 'Bloqueado' : 'Habilitado'} variant={block.blocked ? 'bloqueado' : 'habilitado'} /></div>{block.reasons.length > 0 && <ul className="mt-3 list-disc pl-5 text-sm text-red-700">{block.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>}</div>
    <Panel title="Mis solicitudes">{data.requests.length === 0 ? <Empty>No tiene solicitudes registradas.</Empty> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase"><tr><th className="p-3">Equipo</th><th className="p-3">Compromiso</th><th className="p-3">Estado</th><th className="p-3">Acción</th></tr></thead><tbody className="divide-y">{data.requests.map(r => <tr key={r.id}><td className="p-3">{r.equipment?.name || `Equipo #${r.equipmentId}`}</td><td className="p-3">{dateLabel(r.dueDate)}</td><td className="p-3"><StatusBadge status={r.status} /></td><td className="p-3">{['Pendiente','Aprobada'].includes(r.status) && <button className={dangerButton} disabled={busy === r.id} onClick={() => cancel(r.id)}>{busy === r.id ? 'Cancelando...' : 'Cancelar'}</button>}</td></tr>)}</tbody></table></div>}</Panel>
    <Panel title="Préstamos activos">{data.activeLoans.length === 0 ? <Empty>No tiene préstamos activos.</Empty> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-gray-50 text-xs uppercase"><tr><th className="p-3">Equipo</th><th className="p-3">Vence</th><th className="p-3">Estado</th></tr></thead><tbody className="divide-y">{data.activeLoans.map(l => { const overdue = l.status === 'EnPrestamo' && new Date(l.dueDate) < new Date(); return <tr key={l.id} className={overdue ? 'bg-red-50' : ''}><td className="p-3">{l.equipment?.name || `Equipo #${l.equipmentId}`}</td><td className="p-3">{dateLabel(l.dueDate)}</td><td className="p-3"><StatusBadge status={overdue ? 'Vencido' : l.status} variant={overdue ? 'vencido' : undefined} /></td></tr>; })}</tbody></table></div>}</Panel>
  </Page>;
};
export default StudentDashboard;