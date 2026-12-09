import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { historyService } from '@/services/historyService';
import { equipmentService } from '@/services/equipmentService';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Equipment, HistoryResponse } from '@/types/api';
import { Page, Loading, ErrorBox, Empty, Panel, dateLabel, input, button, apiMessage } from './Page';

const initialData: HistoryResponse = { requests: [], loans: [], incidents: [] };
export const HistoryView: React.FC<{ kind: 'equipment' | 'student'; fixedId?: number }> = ({ kind, fixedId }) => {
  const params = useParams(); const initial = fixedId || Number(params.id) || '';
  const [id, setId] = useState(String(initial)); const [data, setData] = useState<HistoryResponse>(initialData); const [loading, setLoading] = useState(false); const [error, setError] = useState(''); const [consulted, setConsulted] = useState(false);
  const [equipment, setEquipment] = useState<Equipment[]>([]); const [equipmentSearch, setEquipmentSearch] = useState(''); const [equipmentLoading, setEquipmentLoading] = useState(false);
  const load = useCallback(async (target: string) => { if (!target) return; setLoading(true); setError(''); try { setData(await historyService[kind](Number(target))); setConsulted(true); } catch (e) { setError(apiMessage(e)); setData(initialData); } finally { setLoading(false); } }, [kind]);
  useEffect(() => { if (initial) load(String(initial)); }, [initial, load]);
  useEffect(() => {
    if (kind !== 'equipment' || fixedId) return;
    setEquipmentLoading(true);
    equipmentService.list()
      .then(setEquipment)
      .catch(e => setError(apiMessage(e)))
      .finally(() => setEquipmentLoading(false));
  }, [fixedId, kind]);
  const matchingEquipment = kind === 'equipment'
    ? equipment.filter(item => `${item.codigoInstitucional} ${item.name}`.toLocaleLowerCase().includes(equipmentSearch.trim().toLocaleLowerCase()))
    : [];
  const empty = !data.requests.length && !data.loans.length && !data.incidents.length;
  return <Page title={kind === 'equipment' ? 'Historial del equipo' : 'Historial del estudiante'} subtitle="Solicitudes, préstamos e incidencias registrados cronológicamente.">
    {!fixedId && kind === 'equipment' && <Panel title="Buscar un equipo">
      <label className="mb-2 block text-sm font-medium text-gray-700" htmlFor="equipment-search">Escribe el nombre o código institucional</label>
      <input id="equipment-search" className={input} type="search" value={equipmentSearch} onChange={e => setEquipmentSearch(e.target.value)} placeholder="Ej.: Generador de Funciones o EQ-009" />
      {equipmentLoading ? <Loading /> : matchingEquipment.length === 0 ? <p className="mt-3 text-sm text-gray-500">No se encontraron equipos con ese nombre o código.</p> : <div className="mt-3 max-h-72 space-y-1 overflow-y-auto" aria-label="Equipos disponibles">
        {matchingEquipment.slice(0, 10).map(item => <button key={item.id} type="button" className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm hover:bg-blue-50 ${Number(id) === item.id ? 'border-blue-300 bg-blue-50' : 'border-gray-200 bg-white'}`} onClick={() => { setId(String(item.id)); setEquipmentSearch(item.codigoInstitucional); load(String(item.id)); }}>
          <span><strong className="mr-2">{item.codigoInstitucional}</strong>{item.name}</span><span className="shrink-0 text-xs text-gray-500">{item.status}</span>
        </button>)}
      </div>}
      {!equipmentLoading && matchingEquipment.length > 10 && <p className="mt-2 text-xs text-gray-500">Escribe más caracteres para acotar la búsqueda.</p>}
    </Panel>}
    {!fixedId && kind === 'student' && <Panel><form className="flex flex-col gap-3 sm:flex-row" onSubmit={e => { e.preventDefault(); load(id); }}><label className="sr-only" htmlFor="history-id">Identificador de estudiante</label><input id="history-id" className={input} type="number" min="1" required value={id} onChange={e => setId(e.target.value)} placeholder="ID de estudiante" /><button className={button}>Consultar historial</button></form></Panel>}
    {error && <ErrorBox message={error} />}{loading ? <Loading /> : !consulted ? <Empty>{kind === 'equipment' ? 'Busca por nombre o código y elige un equipo para consultar sus movimientos.' : 'Ingrese un identificador para consultar.'}</Empty> : empty ? <Empty>{kind === 'equipment' ? `Aún no hay movimientos registrados para ${data.equipment?.codigoInstitucional || 'este equipo'}. Los eventos aparecerán cuando se creen solicitudes, préstamos o incidencias.` : 'No hay eventos para este historial.'}</Empty> : <>
      <HistorySection title="Solicitudes" rows={data.requests.map(r => ({ id:r.id, date:r.createdAt, status:r.status, detail:r.reason, actor:r.student?.name || `Estudiante #${r.studentId}` }))} />
      <HistorySection title="Préstamos" rows={data.loans.map(l => ({ id:l.id, date:l.createdAt, status:l.status, detail:`Compromiso: ${dateLabel(l.dueDate)}${l.returnNotes ? ` · ${l.returnNotes}` : ''}`, actor:l.student?.name || `Estudiante #${l.studentId}` }))} />
      <HistorySection title="Incidencias" rows={data.incidents.map(i => ({ id:i.id, date:i.createdAt, status:i.status, detail:i.description, actor:i.student?.name || `Estudiante #${i.studentId}` }))} />
    </>}
  </Page>;
};
const HistorySection: React.FC<{ title:string; rows:Array<{id:number;date:string;status:string;detail:string;actor:string}> }> = ({ title, rows }) => <Panel title={`${title} (${rows.length})`}>{rows.length === 0 ? <Empty>Sin registros.</Empty> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase"><tr><th className="p-3">ID</th><th className="p-3">Fecha</th><th className="p-3">Estado</th><th className="p-3">Actor</th><th className="p-3">Detalle</th></tr></thead><tbody className="divide-y">{rows.map(r => <tr key={r.id}><td className="p-3">#{r.id}</td><td className="p-3 whitespace-nowrap">{dateLabel(r.date)}</td><td className="p-3"><StatusBadge status={r.status} /></td><td className="p-3">{r.actor}</td><td className="p-3">{r.detail}</td></tr>)}</tbody></table></div>}</Panel>;
export default HistoryView;