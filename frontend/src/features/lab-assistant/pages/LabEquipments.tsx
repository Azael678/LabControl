import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { EquipmentCatalog } from '@/features/shared/EquipmentCatalog';
import { ErrorBox } from '@/features/shared/Page';
const LabEquipments: React.FC = () => { const { user } = useAuth(); return user?.laboratoryId ? <EquipmentCatalog title="Equipos de mi laboratorio" readOnly laboratoryId={user.laboratoryId} /> : <ErrorBox message="Su cuenta no tiene un laboratorio asignado. Contacte al administrador." />; };
export default LabEquipments;