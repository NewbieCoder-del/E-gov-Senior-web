import {
  LayoutDashboard,
  FileText,
  Landmark,
  HeartHandshake,
  MessageSquare,
  User,
  ShieldCheck,
} from 'lucide-react'

export interface NavItem {
  id: string
  label: string
  path: string
  icon: React.ElementType
  description: string
}

export const navItems: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
    description: 'Overview of your services',
  },
  {
    id: 'documents',
    label: 'Documents',
    path: '/documents',
    icon: FileText,
    description: 'Manage your documents',
  },
  {
    id: 'schemes',
    label: 'Schemes',
    path: '/schemes',
    icon: Landmark,
    description: 'Government schemes',
  },
  {
    id: 'pension',
    label: 'Pension',
    path: '/pension',
    icon: HeartHandshake,
    description: 'Pension services',
  },
  {
    id: 'insurance',
    label: 'Insurance',
    path: '/insurance',
    icon: ShieldCheck,
    description: 'Insurance services',
  },
  {
    id: 'assistant',
    label: 'Assistant',
    path: '/assistant',
    icon: MessageSquare,
    description: 'AI-powered help',
  },
  {
    id: 'profile',
    label: 'Profile',
    path: '/profile',
    icon: User,
    description: 'Your account',
  },
]
