import React, { useEffect, useState } from 'react';
import { dashboardService } from '@/services/dashboardService';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Page, Loading, ErrorBox, apiMessage } from '@/features/shared/Page';

const AdminDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { dashboardService.admin().then(setData).catch(e => setError(apiMessage(e))).finally(() => setLoading(false)); }, []);
  if (loading) return <Loading />;
  const counts = data?.equipmentStatusCounts || {};
  return <Page title="Panel administrativo" subtitle="Resumen global del inventario y operación de laboratorios.">
    {error && <ErrorBox message={error} />}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{['Disponible','Reservado','EnPrestamo','Danado','EnMantenimiento','DadoDeBaja'].map(s => <div key={s} className="rounded-xl border bg-white p-5 shadow-sm"><StatusBadge status={s} /><p className="mt-3 text-3xl font-bold text-gray-900">{counts[s] || 0}</p><p className="text-xs text-gray-500">equipos</p></div>)}<div className="rounded-xl border border-red-200 bg-red-50 p-5"><p className="text-sm font-medium text-red-700">Préstamos vencidos</p><p className="mt-2 text-3xl font-bold text-red-800">{data?.overdueLoansCount || 0}</p></div><div className="rounded-xl border border-orange-200 bg-orange-50 p-5"><p className="text-sm font-medium text-orange-700">Incidencias abiertas</p><p className="mt-2 text-3xl font-bold text-orange-800">{data?.openIncidentsCount || 0}</p></div><div className="rounded-xl border border-blue-200 bg-blue-50 p-5"><p className="text-sm font-medium text-blue-700">Préstamos activos</p><p className="mt-2 text-3xl font-bold text-blue-800">{data?.activeLoansCount || 0}</p></div></div>
  </Page>;
};
export default AdminDashboard;