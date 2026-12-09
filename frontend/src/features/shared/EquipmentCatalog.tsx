import React, { useEffect, useState } from 'react';
import { equipmentService } from '@/services/equipmentService';
import { labService } from '@/services/labService';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Equipment, Laboratory } from '@/types/api';
import { Page, Loading, ErrorBox, Empty, input, button, apiMessage } from './Page';

interface Props { title?: string; readOnly?: boolean; onRequest?: (equipment: Equipment) => void; requestDisabled?: boolean; laboratoryId?: number; }
export const EquipmentCatalog: React.FC<Props> = ({ title = 'Catálogo de equipos', readOnly = true, onRequest, requestDisabled, laboratoryId }) => {
  const [rows, setRows] = useState<Equipment[]>([]); const [labs, setLabs] = useState<Laboratory[]>([]);
  const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [filters, setFilters] = useState({ laboratoryId: laboratoryId ? String(laboratoryId) : '', category: '', status: '', search: '' });
  useEffect(() => { Promise.all([equipmentService.list(laboratoryId ? { laboratoryId } : undefined), labService.list()]).then(([e, l]) => { setRows(e); setLabs(l); }).catch(e => setError(apiMessage(e))).finally(() => setLoading(false)); }, [laboratoryId]);
  const filtered = rows.filter(e => (!filters.laboratoryId || e.laboratoryId === Number(filters.laboratoryId)) && (!filters.category || e.category.toLowerCase().includes(filters.category.toLowerCase())) && (!filters.status || e.status === filters.status) && (!filters.search || `${e.name} ${e.codigoInstitucional}`.toLowerCase().includes(filters.search.toLowerCase())));
  return <Page title={title} subtitle={readOnly ? 'Consulta de disponibilidad y estado operativo.' : 'Seleccione un equipo disponible para crear una solicitud.'}>
    {error && <ErrorBox message={error} />}{loading ? <Loading /> : <>
      <div className="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <select aria-label="Filtrar por laboratorio" className={input} value={filters.laboratoryId} disabled={!!laboratoryId} onChange={e => setFilters({ ...filters, laboratoryId: e.target.value })}><option value="">Todos los laboratorios</option>{labs.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        <input aria-label="Filtrar por categoría" className={input} placeholder="Categoría" value={filters.category} onChange={e => setFilters({ ...filters, category: e.target.value })} />
        <select aria-label="Filtrar por estado" className={input} value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}><option value="">Todos los estados</option>{['Disponible','Reservado','EnPrestamo','Danado','EnMantenimiento','DadoDeBaja'].map(s => <option key={s}>{s}</option>)}</select>
        <input aria-label="Buscar equipo" className={input} placeholder="Código o nombre" value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} />
      </div>
      {filtered.length === 0 ? <Empty>No hay equipos que coincidan con los filtros.</Empty> : <div className="overflow-x-auto rounded-xl border bg-white"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-600"><tr><th className="p-3">Código</th><th className="p-3">Equipo</th><th className="p-3">Categoría</th><th className="p-3">Laboratorio</th><th className="p-3">Estado</th>{!readOnly && <th className="p-3">Acción</th>}</tr></thead><tbody className="divide-y">{filtered.map(e => <tr key={e.id} className="hover:bg-gray-50"><td className="p-3 font-mono">{e.codigoInstitucional}</td><td className="p-3"><strong>{e.name}</strong><span className="block text-xs text-gray-500">{e.brand} {e.model}</span></td><td className="p-3">{e.category}</td><td className="p-3">{labs.find(l => l.id === e.laboratoryId)?.name || e.laboratoryId}</td><td className="p-3"><StatusBadge status={e.status} /></td>{!readOnly && <td className="p-3"><button className={button} disabled={e.status !== 'Disponible' || requestDisabled} title={requestDisabled ? 'Su cuenta está bloqueada' : ''} onClick={() => onRequest?.(e)}>{e.status === 'Disponible' ? 'Solicitar' : 'No disponible'}</button></td>}</tr>)}</tbody></table></div>}
    </>}
  </Page>;
};
export default EquipmentCatalog;