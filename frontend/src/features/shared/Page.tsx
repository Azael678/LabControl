import React from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';

export function apiMessage(error: unknown): string {
  const e = error as { message?: string; code?: string };
  if (e?.code === 'FORBIDDEN') return 'No tiene permisos para realizar esta acción.';
  if (e?.code === 'NOT_FOUND') return 'El recurso solicitado no existe.';
  return e?.message || 'No se pudo completar la operación. Intente nuevamente.';
}

export const Page: React.FC<{ title: string; subtitle?: string; children: React.ReactNode }> = ({ title, subtitle, children }) => (
  <section className="space-y-5">
    <header><h1 className="text-2xl font-bold text-gray-900">{title}</h1>{subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}</header>
    {children}
  </section>
);

export const Loading: React.FC = () => <div className="flex items-center justify-center py-20 text-gray-500"><Loader2 className="animate-spin mr-2" size={22} /> Cargando información...</div>;
export const ErrorBox: React.FC<{ message: string }> = ({ message }) => <div role="alert" className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"><AlertCircle size={18} className="shrink-0" />{message}</div>;
export const Empty: React.FC<{ children?: React.ReactNode }> = ({ children = 'No hay registros para mostrar.' }) => <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">{children}</div>;
export const Panel: React.FC<{ title?: string; children: React.ReactNode; className?: string }> = ({ title, children, className = '' }) => <div className={`rounded-xl border border-gray-200 bg-white p-5 shadow-sm ${className}`}>{title && <h2 className="mb-4 text-lg font-semibold text-gray-900">{title}</h2>}{children}</div>;

export const input = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 disabled:bg-gray-100';
export const button = 'inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50';
export const dangerButton = 'inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50';
export const secondaryButton = 'inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50';
export function dateLabel(value?: string | null): string { return value ? new Date(value).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; }
export function isoDate(value: string): string { return new Date(`${value}T12:00:00`).toISOString(); }