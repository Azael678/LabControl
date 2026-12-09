// Tabla reutilizable con columnas dinámicas, filas vacías y estados de carga
import React from 'react';

interface Column {
  key: string;
  label: string;
  className?: string;
  render?: (value: any, row: any) => React.ReactNode;
}

interface DataTableProps<T extends Record<string, any>> {
  columns: Column[];
  data: T[];
  loading?: boolean;
  emptyMessage?: string;
  rowClassName?: (row: T, index: number) => string;
}

export const DataTable: React.FC<DataTableProps<any>> = ({
  columns,
  data,
  loading = false,
  emptyMessage = 'No hay datos disponibles',
  rowClassName,
}) => {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-3 border-blue-600 border-t-transparent"></div>
          <span className="ml-3 text-sm text-gray-500">Cargando...</span>
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <p className="text-gray-500 text-sm">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-4 py-3 text-xs font-semibold text-gray-700 uppercase tracking-wider ${col.className || ''}`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {data.map((row, index) => (
            <tr
              key={index}
              className={`hover:bg-gray-50 transition-colors ${rowClassName ? rowClassName(row, index) : ''}`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-4 py-3 text-sm text-gray-600 ${col.className || ''}`}
                >
                  {col.render ? col.render(col.key === 'actions' ? null : row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable;