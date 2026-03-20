'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  AlertTriangle,
  BarChart3,
  Handshake,
  CreditCard,
  Warehouse,
  Truck,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, disabled: false },
  { href: '/dashboard/inventory', label: 'Inventory', icon: Package, disabled: false },
  { href: '/dashboard/alerts', label: 'Alerts', icon: AlertTriangle, disabled: false },
  { href: '/dashboard/analytics', label: 'Analytics', icon: BarChart3, disabled: false },
  { href: '/dashboard/matches', label: 'Matches', icon: Handshake, disabled: false },
  { href: '/dashboard/billing', label: 'Billing', icon: CreditCard, disabled: false },
  { href: '/dashboard/shipments', label: 'Shipments', icon: Truck, disabled: false },
  { href: '/dashboard/counterparties', label: 'Counterparties', icon: Users, disabled: false },
  { href: '/dashboard/warehouses', label: 'Warehouses', icon: Warehouse, disabled: false },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-56 flex-col border-r bg-muted/30">
      <div className="flex h-14 items-center border-b px-4">
        <Link href="/dashboard" className="flex items-center gap-2 font-bold">
          <Package className="h-5 w-5" />
          MetalFlow
        </Link>
      </div>
      <nav className="flex-1 space-y-1 p-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.disabled ? '#' : item.href}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                item.disabled && 'pointer-events-none opacity-40',
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
              {item.disabled && (
                <span className="ml-auto text-xs">Soon</span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
