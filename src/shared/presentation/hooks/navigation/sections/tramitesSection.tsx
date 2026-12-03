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
  Zap
} from 'lucide-react';
import { MdOutlineWaterDrop } from 'react-icons/md';
import { FaWheelchair } from 'react-icons/fa';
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
        generateTramiteMenu(
          <XCircle size={18} />,
          'Suspensión',
          'suspension_servicio',
          { general: '/procedures/suspension' },
          true
        ),
        generateTramiteMenu(
          <Heart size={18} />,
          'Tercera Edad',
          'beneficio_tercera_edad',
          { general: '/procedures/tercera-edad' },
          true
        ),
        generateTramiteMenu(
          <FaWheelchair size={16} />,
          'Discapacidad',
          'beneficio_discapacidad',
          { general: '/procedures/discapacidad' },
          true
        ),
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
