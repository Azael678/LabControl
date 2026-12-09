// Insignia de estado — colores semánticos por tipo de estado
import React from 'react';

type StatusVariant =
  | 'Disponible' | 'Reservado' | 'EnPrestamo' | 'Danado' | 'EnMantenimiento' | 'DadoDeBaja'
  | 'Pendiente' | 'Aprobada' | 'Rechazada' | 'Cancelada' | 'CanceladaPorEncargado'
  | 'Devuelto' | 'ConIncidencia' | 'Cancelado'
  | 'Abierta' | 'Cerrada'
  | 'activo' | 'inactivo'
  | 'bloqueado' | 'habilitado'
  | 'vencido' | 'vigente';

interface StatusBadgeProps {
  status: string;
  variant?: StatusVariant;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, variant, className }) => {
  const v = variant || (status as StatusVariant);

  const styles: Record<StatusVariant, { bg: string; text: string; border: string }> = {
    Disponible: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
    Reservado: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    EnPrestamo: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
    Danado: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
    EnMantenimiento: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
    DadoDeBaja: { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
    Pendiente: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
    Aprobada: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    Rechazada: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
    Cancelada: { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
    CanceladaPorEncargado: { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
    Devuelto: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
    ConIncidencia: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
    Cancelado: { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
    Abierta: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
    Cerrada: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
    activo: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
    inactivo: { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
    bloqueado: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
    habilitado: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
    vencido: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
    vigente: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
  };

  const style = styles[v] || styles.Disponible;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style.bg} ${style.text} ${style.border} ${className || ''}`}
    >
      {status}
    </span>
  );
};

export default StatusBadge;
