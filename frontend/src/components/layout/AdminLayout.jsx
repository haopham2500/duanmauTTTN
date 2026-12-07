import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Bell, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import Sidebar from './Sidebar'
import { useAuth } from '../../context/AuthContext'

const ROUTE_TITLES = {
  '/dashboard': 'Tổng quan & Báo cáo',
  '/team-pipeline': 'Giám sát Pipeline toàn đội',
  '/approvals': 'Phê duyệt chiết khấu',
  '/customers/allocation': 'Phân bổ & Điều chuyển khách hàng',
  '/kpi': 'Thiết lập & Theo dõi KPI',
  '/reports/ranking': 'Xếp hạng & Hiệu suất Sales',
  '/reports/lost-reasons': 'Phân tích nguyên nhân trượt đơn',
  '/products': 'Danh mục sản phẩm & Chính sách giá',
  '/products/create': 'Thêm sản phẩm mới',
  '/brands': 'Quản lý Danh mục Thương hiệu',
  '/users': 'Quản lý nhân sự',
  '/users/permissions': 'Phân quyền & Hạn mức chiết khấu',
  '/notifications': 'Trung tâm thông báo & Cảnh báo',
  '/sales/customers': 'Hồ sơ khách hàng (Sales)',
  '/sales/opportunities': 'Sales Pipeline của tôi',
  '/sales/quotations': 'Báo giá của tôi',
  '/sales/orders': 'Đơn hàng của tôi',
}

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, meta } = useAuth()
  const location = useLocation()

  const pageTitle = ROUTE_TITLES[location.pathname] || 'SEW-CRM B2B'

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onExpand={() => setCollapsed(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {/* Mobile menu trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Mở menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Desktop collapse trigger */}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:inline-flex"
              title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            >
              {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
            </button>

            <h1 className="truncate text-base font-semibold text-slate-800 sm:text-lg">{pageTitle}</h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/notifications"
              className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              title="Thông báo & Cảnh báo"
            >
              <Bell className="h-5 w-5" />
              {meta.unread_notifications_count > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {meta.unread_notifications_count}
                </span>
              )}
            </Link>

            <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex">
              <div className="text-right">
                <div className="text-sm font-medium text-slate-800">{user?.name}</div>
                <div className="text-xs text-slate-500">{user?.email}</div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
