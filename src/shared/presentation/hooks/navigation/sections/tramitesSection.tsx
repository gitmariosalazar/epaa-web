import {
  ClipboardList,
  Users,
  XCircle,
  Heart,
  Wrench,
  FilePlus2,
  List as ListIcon,
  LayoutDashboard,
  FileText,
  History,
  Zap,
  Award
} from 'lucide-react';
import { MdOutlineWaterDrop } from 'react-icons/md';
import type { NavSection } from '@/shared/domain/models/Navigation';
import { generateTramiteMenu } from '../builders/tramiteMenuBuilder';
import { Search } from 'lucide-react';

export const getTramitesSection = (): NavSection => ({
  title: 'Trámites',
  hideTitle: true,
  items: [
    {
      icon: <ClipboardList size={20} />,
      label: 'Trámites',
      subItems: [
        // Acometidas: fully operational
        generateTramiteMenu(
          <MdOutlineWaterDrop size={18} />,
          'Acometidas',
          'nueva_acometida',
          { general: '/procedures/acometidas' },
          false
        ),
        // Cambio de Titular (Trámite 3): módulo 100% operativo
        {
          icon: <Users size={18} />,
          label: 'Cambio de Titular',
          subItems: [
            {
              icon: <FileText size={16} />,
              label: 'Requisitos',
              to: '/procedures/cambio-titular'
            },
            {
              icon: <FilePlus2 size={16} />,
              label: 'Nueva Solicitud',
              to: '/owner-process/new'
            },
            {
              icon: <ListIcon size={16} />,
              label: 'Solicitudes',
              to: '/owner-process/list'
            },
            {
              icon: <Zap size={16} />,
              label: 'Cambio Directo',
              to: '/owner-process/direct-change'
            },
            {
              icon: <History size={16} />,
              label: 'Kardex Histórico',
              to: '/owner-process/kardex'
            }
          ]
        },
        // Suspensión de Servicio (Trámite 7): módulo 100% operativo (Temporal y Definitiva)
        {
          icon: <XCircle size={18} />,
          label: 'Suspensión',
          subItems: [
            {
              icon: <FileText size={16} />,
              label: 'Requisitos',
              to: '/procedures/suspension'
            },
            {
              icon: <FilePlus2 size={16} />,
              label: 'Nueva Solicitud',
              to: '/suspension-process/new'
            },
            {
              icon: <ListIcon size={16} />,
              label: 'Solicitudes',
              to: '/suspension-process/list'
            },
            {
              icon: <Zap size={16} />,
              label: 'Suspensión Directa',
              to: '/suspension-process/direct'
            },
            {
              icon: <History size={16} />,
              label: 'Kardex Histórico',
              to: '/suspension-process/kardex'
            }
          ]
        },
        // Beneficios Sociales unificado (Tercera Edad Trámite 5 y Discapacidad Trámite 6)
        {
          icon: <Heart size={18} />,
          label: 'Beneficios',
          subItems: [
            {
              icon: <FileText size={16} />,
              label: 'Requisitos',
              to: '/procedures/benefits'
            },
            {
              icon: <FilePlus2 size={16} />,
              label: 'Nueva Solicitud',
              to: '/benefit-process/new'
            },
            {
              icon: <ListIcon size={16} />,
              label: 'Solicitudes',
              to: '/benefit-process/list'
            },
            {
              icon: <Zap size={16} />,
              label: 'Aplicación Directa',
              to: '/benefit-process/direct'
            },
            {
              icon: <Award size={16} />,
              label: 'Padrón de Beneficios',
              to: '/benefit-process/records'
            }
          ]
        },
        {
          icon: <Wrench size={18} />,
          label: 'Órdenes de Trabajo',
          subItems: [
            {
              icon: <LayoutDashboard size={16} />,
              label: 'Dashboard de OTs',
              to: '/work-orders/dashboard'
            },
            {
              icon: <FilePlus2 size={16} />,
              label: 'Nueva OT',
              to: '/work-orders/new'
            },
            {
              icon: <ListIcon size={16} />,
              label: 'Ver todas las OTs',
              to: '/work-orders/list'
            },
            {
              icon: <Search size={16} />,
              label: 'Buscar OT',
              to: '/work-orders/search'
            }
          ]
        }
      ]
    }
  ]
});
