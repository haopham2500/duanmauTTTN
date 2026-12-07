import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Briefcase,
  Target,
  Package,
  Users,
  ShoppingBag,
  ChevronDown,
  ChevronRight,
  LogOut,
  X,
  Factory,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const ROLE_LABELS = {
  admin: { label: 'Quản trị viên', color: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30' },
  manager: { label: 'Sales Manager', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30' },
  sales: { label: 'Nhân viên Sales', color: 'bg-sky-500/20 text-sky-300 border-sky-400/30' },
}

export default function Sidebar({ collapsed, mobileOpen, onCloseMobile, onExpand }) {
  const { user, meta, hasRole, logout } = useAuth()
  const location = useLocation()

  const menuGroups = [
    {
      key: 'business',
      label: 'Quản lý Kinh doanh',
      icon: Briefcase,
      roles: ['admin', 'manager'],
      children: [
        { label: 'Giám sát Pipeline toàn đội', to: '/team-pipeline', roles: ['admin', 'manager'] },
        {
          label: 'Phê duyệt chiết khấu',
          to: '/approvals',
          roles: ['admin', 'manager'],
          badge: meta.pending_approvals_count,
        },
        { label: 'Phân bổ khách hàng', to: '/customers/allocation', roles: ['admin', 'manager'] },
      ],
    },
    {
      key: 'kpi-reports',
      label: 'Chỉ tiêu & Báo cáo',
      icon: Target,
      roles: ['admin', 'manager'],
      children: [
        { label: 'Thiết lập & Theo dõi KPI', to: '/kpi', roles: ['admin', 'manager'] },
        { label: 'Xếp hạng & Hiệu suất Sales', to: '/reports/ranking', roles: ['admin', 'manager'] },
        { label: 'Nguyên nhân trượt đơn', to: '/reports/lost-reasons', roles: ['admin', 'manager'] },
      ],
    },
    {
      key: 'products',
      label: 'Sản phẩm & Chính sách giá',
      icon: Package,
      roles: ['admin', 'manager'],
      children: [
        { label: 'Danh mục máy & phụ tùng', to: '/products', roles: ['admin', 'manager'] },
        { label: 'Danh mục thương hiệu', to: '/brands', roles: ['admin', 'manager'] },
      ],
    },
    {
      key: 'system',
      label: 'Hệ thống & Nhân sự',
      icon: Users,
      roles: ['admin'],
      children: [
        { label: 'Quản lý nhân sự', to: '/users', roles: ['admin'] },
        { label: 'Phân quyền & Hạn mức giá', to: '/users/permissions', roles: ['admin'] },
        { label: 'Cảnh báo & Thông báo', to: '/notifications', roles: ['admin'] },
      ],
    },
    {
      key: 'sales-core',
      label: 'Kinh doanh (Sales)',
      icon: ShoppingBag,
      roles: ['sales'],
      children: [
        { label: 'Hồ sơ khách hàng', to: '/sales/customers', roles: ['sales'] },
        { label: 'Sales Pipeline của tôi', to: '/sales/opportunities', roles: ['sales'] },
        { label: 'Báo giá của tôi', to: '/sales/quotations', roles: ['sales'] },
        { label: 'Đơn hàng', to: '/sales/orders', roles: ['sales'] },
      ],
    },
  ]

  const visibleGroups = menuGroups
    .filter((group) => hasRole(group.roles))
    .map((group) => ({
      ...group,
      children: group.children.filter((item) => hasRole(item.roles)),
    }))
    .filter((group) => group.children.length > 0)

  const [openGroups, setOpenGroups] = useState({
    business: true,
    'kpi-reports': false,
    products: false,
    system: false,
    'sales-core': true,
  })

  // Auto-open the dropdown group matching current route
  useEffect(() => {
    const activeGroup = visibleGroups.find((g) =>
      g.children.some((c) => location.pathname === c.to || location.pathname.startsWith(c.to + '/'))
    )
    if (activeGroup) {
      setOpenGroups((prev) => ({ ...prev, [activeGroup.key]: true }))
    }
  }, [location.pathname])

  const toggleGroup = (key) => {
    if (collapsed) {
      onExpand?.()
      setOpenGroups((prev) => ({ ...prev, [key]: true }))
      return
    }
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const primaryRole = user?.roles?.[0] || 'sales'
  const roleBadge = ROLE_LABELS[primaryRole] || ROLE_LABELS.sales

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-200 select-none">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Factory className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-wide text-white">SEW-CRM B2B</div>
              <div className="truncate text-[11px] text-slate-400">Thiết bị may mặc</div>
            </div>
          )}
        </div>
        {mobileOpen && (
          <button
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Đóng menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {/* Top-level Dashboard item */}
        {hasRole(['admin', 'manager']) && (
          <NavLink
            to="/dashboard"
            onClick={onCloseMobile}
            title={collapsed ? 'Tổng quan (Dashboard)' : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <LayoutDashboard className="h-5 w-5 shrink-0" />
            {!collapsed && <span className="truncate">Tổng quan (Dashboard)</span>}
          </NavLink>
        )}

        {/* Accordion Dropdown Groups */}
        <div className="space-y-1 pt-2">
          {visibleGroups.map((group) => {
            const Icon = group.icon
            const isOpen = !!openGroups[group.key]
            const hasActiveChild = group.children.some(
              (c) => location.pathname === c.to || location.pathname.startsWith(c.to + '/')
            )
            const groupBadgeCount = group.children.reduce((acc, c) => acc + (c.badge || 0), 0)

            return (
              <div key={group.key} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  title={collapsed ? group.label : undefined}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    hasActiveChild
                      ? 'bg-slate-800/90 text-white'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon className={`h-5 w-5 shrink-0 ${hasActiveChild ? 'text-indigo-400' : 'text-slate-400'}`} />
                    {!collapsed && <span className="truncate">{group.label}</span>}
                  </span>

                  {!collapsed && (
                    <span className="flex items-center gap-1.5">
                      {!isOpen && groupBadgeCount > 0 && (
                        <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                          {groupBadgeCount}
                        </span>
                      )}
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 text-slate-400 transition-transform" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-slate-400 transition-transform" />
                      )}
                    </span>
                  )}
                </button>

                {/* Dropdown Sub-menu items */}
                {!collapsed && isOpen && (
                  <div className="ml-4 space-y-0.5 border-l border-slate-800 pl-3 py-1">
                    {group.children.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/products' || item.to === '/users'}
                        onClick={onCloseMobile}
                        className={({ isActive }) =>
                          `flex items-center justify-between rounded-md px-3 py-2 text-[13px] transition-colors ${
                            isActive
                              ? 'bg-indigo-600/20 font-semibold text-indigo-300'
                              : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                          }`
                        }
                      >
                        <span className="truncate">{item.label}</span>
                        {item.badge > 0 && (
                          <span className="ml-2 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                            {item.badge}
                          </span>
                        )}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </nav>

      {/* Footer User Card */}
      <div className="border-t border-slate-800 p-3">
        {!collapsed ? (
          <div className="rounded-lg bg-slate-800/70 p-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-white">{user?.name}</div>
                <span
                  className={`mt-0.5 inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium ${roleBadge.color}`}
                >
                  {roleBadge.label}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              Đăng xuất
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={logout}
            title="Đăng xuất"
            className="flex w-full items-center justify-center rounded-lg p-2.5 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
          >
            <LogOut className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? 'w-[76px]' : 'w-[268px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={onCloseMobile} />
          <div className="relative z-10 h-full w-[268px]">{sidebarContent}</div>
        </div>
      )}
    </>
  )
}
