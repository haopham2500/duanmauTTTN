import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import AdminLayout from './components/layout/AdminLayout'
import ProtectedRoute from './components/layout/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import TeamPipelinePage from './pages/TeamPipelinePage'
import ApprovalsPage from './pages/ApprovalsPage'
import CustomerAllocationPage from './pages/CustomerAllocationPage'
import KpiPage from './pages/KpiPage'
import ProductsPage from './pages/ProductsPage'
import ProductFormPage from './pages/ProductFormPage'
import BrandsPage from './pages/BrandsPage'
import UsersPage from './pages/UsersPage'
import NotificationsPage from './pages/NotificationsPage'
import SalesCustomersPage from './pages/sales/SalesCustomersPage'
import SalesOpportunitiesPage from './pages/sales/SalesOpportunitiesPage'
import SalesQuotationsPage from './pages/sales/SalesQuotationsPage'
import SalesOrdersPage from './pages/sales/SalesOrdersPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Authenticated Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              {/* Manager + Admin routes (Người B - Hoàng Hào) */}
              <Route element={<ProtectedRoute allowedRoles={['admin', 'manager']} />}>
                <Route path="/dashboard" element={<DashboardPage focusSection="all" />} />
                <Route path="/team-pipeline" element={<TeamPipelinePage />} />
                <Route path="/approvals" element={<ApprovalsPage />} />
                <Route path="/customers/allocation" element={<CustomerAllocationPage />} />
                <Route path="/kpi" element={<KpiPage />} />
                <Route path="/reports/ranking" element={<DashboardPage focusSection="ranking" />} />
                <Route path="/reports/lost-reasons" element={<DashboardPage focusSection="lost-reasons" />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/brands" element={<BrandsPage />} />
              </Route>

              {/* Admin-only routes */}
              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route path="/products/create" element={<ProductFormPage />} />
                <Route path="/products/:id/edit" element={<ProductFormPage />} />
                <Route path="/users" element={<UsersPage />} />
                <Route path="/users/permissions" element={<UsersPage />} />
              </Route>

              <Route path="/notifications" element={<NotificationsPage />} />

              {/* Sales Core routes (Người A) */}
              <Route element={<ProtectedRoute allowedRoles={['sales', 'manager', 'admin']} />}>
                <Route path="/sales/customers" element={<SalesCustomersPage />} />
                <Route path="/sales/opportunities" element={<SalesOpportunitiesPage />} />
                <Route path="/sales/quotations" element={<SalesQuotationsPage />} />
                <Route path="/sales/orders" element={<SalesOrdersPage />} />
                <Route path="/sales/*" element={<Navigate to="/sales/customers" replace />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
