import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Plus, Search, ShieldCheck, UserCheck, UserX, Pencil, X, Check } from 'lucide-react'
import api from '../services/api'

const ROLE_BADGES = {
  admin: 'bg-indigo-100 text-indigo-700',
  manager: 'bg-emerald-100 text-emerald-700',
  sales: 'bg-sky-100 text-sky-700',
}

const ROLE_DESCRIPTIONS = {
  admin: {
    title: 'Quản trị viên (Admin)',
    summary: 'Toàn quyền quản trị hệ thống, tài khoản nhân sự, danh mục sản phẩm, giá sàn và báo cáo toàn công ty.',
    discountHint: 'Hạn mức CK thường dùng: đến 20%',
    accent: 'border-t-indigo-600',
  },
  manager: {
    title: 'Quản lý Kinh doanh (Sales Manager)',
    summary: 'Giám sát Pipeline toàn đội, phê duyệt chiết khấu vượt mức, phân bổ khách hàng và giao KPI cho Sales.',
    discountHint: 'Hạn mức CK thường dùng: 12% – 15%',
    accent: 'border-t-emerald-600',
  },
  sales: {
    title: 'Nhân viên Kinh doanh (Sales)',
    summary: 'Chỉ quản lý hồ sơ khách hàng được giao, lịch sử tương tác, lập báo giá nhiều phiên bản và chốt đơn.',
    discountHint: 'Hạn mức CK mặc định: 5%',
    accent: 'border-t-sky-600',
  },
}

const PERMISSION_LABELS = {
  'users.view': 'Xem danh sách nhân sự',
  'users.manage': 'Thêm, sửa, khóa tài khoản & phân quyền',
  'products.view': 'Xem danh mục sản phẩm & bảng giá',
  'products.manage': 'Quản lý sản phẩm, thương hiệu & giá sàn',
  'customers.view_all': 'Xem toàn bộ khách hàng công ty',
  'customers.view_own': 'Xem khách hàng được phân công',
  'customers.manage': 'Thêm, sửa khách hàng & lịch sử tương tác',
  'customers.allocate': 'Phân bổ & điều chuyển khách hàng',
  'opportunities.view_all': 'Giám sát Pipeline toàn đội',
  'opportunities.view_own': 'Xem cơ hội bán hàng cá nhân',
  'opportunities.manage': 'Tạo & cập nhật cơ hội bán hàng',
  'quotations.view_all': 'Xem toàn bộ báo giá công ty',
  'quotations.view_own': 'Xem báo giá cá nhân',
  'quotations.manage': 'Lập báo giá, xuất PDF & gửi email',
  'quotations.approve': 'Phê duyệt / từ chối chiết khấu vượt mức',
  'orders.view_all': 'Xem toàn bộ đơn hàng công ty',
  'orders.view_own': 'Xem đơn hàng cá nhân',
  'orders.manage': 'Chuyển báo giá thành đơn hàng',
  'kpi.manage': 'Thiết lập & theo dõi chỉ tiêu KPI',
  'dashboard.view': 'Xem Dashboard & báo cáo doanh thu',
}

export default function UsersPage() {
  const location = useLocation()
  const isPermissionsTab = location.pathname === '/users/permissions'

  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [flash, setFlash] = useState(null)

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'sales',
    max_discount_percent: 5,
    is_active: true,
  })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const loadData = async () => {
    setLoading(true)
    try {
      const [usersRes, rolesRes] = await Promise.all([
        api.get('/users', { params: { search, role: roleFilter, per_page: 50 } }),
        api.get('/roles'),
      ])
      setUsers(usersRes.data.data || [])
      setRoles(rolesRes.data.data || [])
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể tải danh sách nhân sự.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [roleFilter])

  const openCreateModal = () => {
    setEditingUser(null)
    setForm({
      name: '',
      email: '',
      password: '',
      phone: '',
      role: 'sales',
      max_discount_percent: 5,
      is_active: true,
    })
    setFormError('')
    setModalOpen(true)
  }

  const openEditModal = (u) => {
    setEditingUser(u)
    setForm({
      name: u.name,
      email: u.email,
      password: '',
      phone: u.phone || '',
      role: u.roles?.[0]?.name || 'sales',
      max_discount_percent: Number(u.max_discount_percent ?? 5),
      is_active: !!u.is_active,
    })
    setFormError('')
    setModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      const payload = { ...form }
      if (editingUser && !payload.password) delete payload.password

      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, payload)
        setFlash({ type: 'success', text: 'Cập nhật nhân sự thành công.' })
      } else {
        await api.post('/users', payload)
        setFlash({ type: 'success', text: 'Thêm nhân sự mới thành công.' })
      }
      setModalOpen(false)
      loadData()
    } catch (err) {
      setFormError(err.response?.data?.message || 'Có lỗi xảy ra, vui lòng kiểm tra lại dữ liệu.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (u) => {
    try {
      const { data } = await api.patch(`/users/${u.id}/toggle-active`)
      setFlash({ type: 'success', text: data.message })
      loadData()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể cập nhật trạng thái.' })
    }
  }

  return (
    <div className="space-y-5">
      {flash && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
            flash.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span>{flash.text}</span>
          <button onClick={() => setFlash(null)} className="ml-4 font-bold">×</button>
        </div>
      )}

      {/* Role & Permissions Matrix Overview when on /users/permissions */}
      {isPermissionsTab && (
        <div className="grid gap-4 lg:grid-cols-3">
          {roles.map((r) => {
            const meta = ROLE_DESCRIPTIONS[r.name] || {
              title: r.name.toUpperCase(),
              summary: '',
              discountHint: '',
              accent: 'border-t-slate-400',
            }
            return (
              <div
                key={r.id}
                className={`flex flex-col rounded-xl border border-slate-200 border-t-4 ${meta.accent} bg-white p-5 shadow-xs`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 shrink-0 text-indigo-600" />
                    <h3 className="font-bold text-slate-900">{meta.title}</h3>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {r.permissions.length} quyền
                  </span>
                </div>

                {meta.summary && <p className="mt-2 text-xs leading-relaxed text-slate-600">{meta.summary}</p>}

                {meta.discountHint && (
                  <div className="mt-2.5 inline-block self-start rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    {meta.discountHint}
                  </div>
                )}

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Quyền hạn chi tiết
                  </div>
                  <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1 text-xs text-slate-700">
                    {r.permissions.map((perm) => (
                      <li key={perm} title={perm} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{PERMISSION_LABELS[perm] || perm}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              loadData()
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên, email, SĐT..."
              className="w-60 rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </form>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="">Tất cả vai trò</option>
            <option value="admin">Admin</option>
            <option value="manager">Manager</option>
            <option value="sales">Sales</option>
          </select>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Thêm nhân sự
        </button>
      </div>

      {/* Users Table (scrollable inside card with sticky header) */}
      <div className="max-h-[480px] overflow-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 shadow-2xs">
            <tr>
              <th className="px-4 py-3">Nhân sự</th>
              <th className="px-4 py-3">Số điện thoại</th>
              <th className="px-4 py-3">Vai trò</th>
              <th className="px-4 py-3 text-right">Hạn mức chiết khấu</th>
              <th className="px-4 py-3 text-center">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Đang tải dữ liệu nhân sự...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Không tìm thấy nhân sự nào.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const roleName = u.roles?.[0]?.name || 'sales'
                return (
                  <tr key={u.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{u.name}</div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u.phone || '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                          ROLE_BADGES[roleName] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {roleName}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">
                      {Number(u.max_discount_percent).toFixed(2)}%
                    </td>
                    <td className="px-4 py-3 text-center">
                      {u.is_active ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          Hoạt động
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-700">
                          Đã khóa
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openEditModal(u)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-600"
                          title="Chỉnh sửa"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleToggleActive(u)}
                          className={`rounded-lg border border-slate-200 p-1.5 ${
                            u.is_active
                              ? 'text-slate-600 hover:bg-rose-50 hover:text-rose-600'
                              : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-600'
                          }`}
                          title={u.is_active ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                        >
                          {u.is_active ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingUser ? 'Cập nhật nhân sự & phân quyền' : 'Thêm nhân sự mới'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Họ và tên *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Số điện thoại</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Email đăng nhập *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Mật khẩu {editingUser ? '(để trống nếu không đổi)' : '*'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Vai trò (Role) *</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="admin">Admin</option>
                    <option value="manager">Sales Manager</option>
                    <option value="sales">Sales</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Hạn mức chiết khấu tối đa (%) *</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    required
                    value={form.max_discount_percent}
                    onChange={(e) => setForm({ ...form, max_discount_percent: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Cho phép tài khoản đăng nhập (Đang hoạt động)
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? 'Đang lưu...' : editingUser ? 'Lưu thay đổi' : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
