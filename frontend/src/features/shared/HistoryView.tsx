import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { historyService } from '@/services/historyService';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { HistoryResponse } from '@/types/api';
import { Page, Loading, ErrorBox, Empty, Panel, dateLabel, input, button, apiMessage } from './Page';

const initialData: HistoryResponse = { requests: [], loans: [], incidents: [] };
export const HistoryView: React.FC<{ kind: 'equipment' | 'student'; fixedId?: number }> = ({ kind, fixedId }) => {
  const params = useParams(); const initial = fixedId || Number(params.id) || '';
  const [id, setId] = useState(String(initial)); const [data, setData] = useState<HistoryResponse>(initialData); const [loading, setLoading] = useState(false); const [error, setError] = useState(''); const [consulted, setConsulted] = useState(false);
  const load = useCallback(async (target: string) => { if (!target) return; setLoading(true); setError(''); try { setData(await historyService[kind](Number(target))); setConsulted(true); } catch (e) { setError(apiMessage(e)); setData(initialData); } finally { setLoading(false); } }, [kind]);
  useEffect(() => { if (initial) load(String(initial)); }, [initial, load]);
  const empty = !data.requests.length && !data.loans.length && !data.incidents.length;
  return <Page title={kind === 'equipment' ? 'Historial del equipo' : 'Historial del estudiante'} subtitle="Solicitudes, préstamos e incidencias registrados cronológicamente.">
    {!fixedId && <Panel><form className="flex flex-col gap-3 sm:flex-row" onSubmit={e => { e.preventDefault(); load(id); }}><label className="sr-only" htmlFor="history-id">Identificador</label><input id="history-id" className={input} type="number" min="1" required value={id} onChange={e => setId(e.target.value)} placeholder={`ID de ${kind === 'equipment' ? 'equipo' : 'estudiante'}`} /><button className={button}>Consultar historial</button></form></Panel>}
    {error && <ErrorBox message={error} />}{loading ? <Loading /> : !consulted ? <Empty>Ingrese un identificador para consultar.</Empty> : empty ? <Empty>No hay eventos para este historial.</Empty> : <>
      <HistorySection title="Solicitudes" rows={data.requests.map(r => ({ id:r.id, date:r.createdAt, status:r.status, detail:r.reason, actor:r.student?.name || `Estudiante #${r.studentId}` }))} />
      <HistorySection title="Préstamos" rows={data.loans.map(l => ({ id:l.id, date:l.createdAt, status:l.status, detail:`Compromiso: ${dateLabel(l.dueDate)}${l.returnNotes ? ` · ${l.returnNotes}` : ''}`, actor:l.student?.name || `Estudiante #${l.studentId}` }))} />
      <HistorySection title="Incidencias" rows={data.incidents.map(i => ({ id:i.id, date:i.createdAt, status:i.status, detail:i.description, actor:i.student?.name || `Estudiante #${i.studentId}` }))} />
    </>}
  </Page>;
};
const HistorySection: React.FC<{ title:string; rows:Array<{id:number;date:string;status:string;detail:string;actor:string}> }> = ({ title, rows }) => <Panel title={`${title} (${rows.length})`}>{rows.length === 0 ? <Empty>Sin registros.</Empty> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase"><tr><th className="p-3">ID</th><th className="p-3">Fecha</th><th className="p-3">Estado</th><th className="p-3">Actor</th><th className="p-3">Detalle</th></tr></thead><tbody className="divide-y">{rows.map(r => <tr key={r.id}><td className="p-3">#{r.id}</td><td className="p-3 whitespace-nowrap">{dateLabel(r.date)}</td><td className="p-3"><StatusBadge status={r.status} /></td><td className="p-3">{r.actor}</td><td className="p-3">{r.detail}</td></tr>)}</tbody></table></div>}</Panel>;
export default HistoryView;