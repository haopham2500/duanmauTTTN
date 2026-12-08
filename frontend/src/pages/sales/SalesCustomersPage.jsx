import { useEffect, useState } from 'react'
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Circle,
  Edit3,
  MessageSquarePlus,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import api from '../../services/api'
import { ACTIVITY_TYPE_META, CUSTOMER_TYPE_META, formatDateTime } from '../../utils/format'

const EMPTY_CUSTOMER = {
  company_name: '',
  tax_code: '',
  address: '',
  factory_scale: '',
  contact_person: '',
  contact_phone: '',
  contact_email: '',
  type: 'new',
}

const EMPTY_ACTIVITY = {
  activity_type: 'call',
  notes: '',
  next_follow_up_at: '',
  is_completed: false,
}

export default function SalesCustomersPage() {
  const [customers, setCustomers] = useState([])
  const [counts, setCounts] = useState({ all: 0, new: 0, potential: 0, loyal: 0 })
  const [followUps, setFollowUps] = useState([])
  const [typeFilter, setTypeFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [flash, setFlash] = useState(null)

  const [showCustomerModal, setShowCustomerModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [customerForm, setCustomerForm] = useState(EMPTY_CUSTOMER)
  const [savingCustomer, setSavingCustomer] = useState(false)

  const [activeCustomer, setActiveCustomer] = useState(null)
  const [activities, setActivities] = useState([])
  const [loadingActivities, setLoadingActivities] = useState(false)
  const [activityForm, setActivityForm] = useState(EMPTY_ACTIVITY)
  const [editingActivityId, setEditingActivityId] = useState(null)
  const [savingActivity, setSavingActivity] = useState(false)

  const loadData = async () => {
    setLoading(true)
    try {
      const [custRes, followRes] = await Promise.all([
        api.get('/sales/customers', {
          params: { type: typeFilter, search: search || undefined, per_page: 50 },
        }),
        api.get('/sales/activities/follow-ups', { params: { limit: 8 } }),
      ])
      setCustomers(custRes.data.customers?.data || [])
      setCounts(custRes.data.counts || { all: 0, new: 0, potential: 0, loyal: 0 })
      setFollowUps(followRes.data.data || [])
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể tải danh sách khách hàng.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [typeFilter])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    loadData()
  }

  const openCreateCustomer = () => {
    setEditingCustomer(null)
    setCustomerForm(EMPTY_CUSTOMER)
    setShowCustomerModal(true)
  }

  const openEditCustomer = (c) => {
    setEditingCustomer(c)
    setCustomerForm({
      company_name: c.company_name || '',
      tax_code: c.tax_code || '',
      address: c.address || '',
      factory_scale: c.factory_scale || '',
      contact_person: c.contact_person || '',
      contact_phone: c.contact_phone || '',
      contact_email: c.contact_email || '',
      type: c.type || 'new',
    })
    setShowCustomerModal(true)
  }

  const handleSaveCustomer = async (e) => {
    e.preventDefault()
    setSavingCustomer(true)
    try {
      if (editingCustomer) {
        await api.put(`/sales/customers/${editingCustomer.id}`, customerForm)
        setFlash({ type: 'success', text: 'Đã cập nhật hồ sơ khách hàng.' })
      } else {
        await api.post('/sales/customers', customerForm)
        setFlash({ type: 'success', text: 'Đã thêm khách hàng mới thành công.' })
      }
      setShowCustomerModal(false)
      await loadData()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể lưu khách hàng.' })
    } finally {
      setSavingCustomer(false)
    }
  }

  const handleDeleteCustomer = async (customer) => {
    if (!window.confirm(`Xác nhận xóa hồ sơ khách hàng "${customer.company_name}"?`)) return
    try {
      await api.delete(`/sales/customers/${customer.id}`)
      setFlash({ type: 'success', text: `Đã xóa khách hàng ${customer.company_name}.` })
      await loadData()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể xóa khách hàng.' })
    }
  }

  const openActivitiesModal = async (customer) => {
    setActiveCustomer(customer)
    setEditingActivityId(null)
    setActivityForm(EMPTY_ACTIVITY)
    setLoadingActivities(true)
    try {
      const { data } = await api.get(`/sales/customers/${customer.id}/activities`)
      setActivities(data.data || [])
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể tải lịch sử tương tác.' })
    } finally {
      setLoadingActivities(false)
    }
  }

  const handleSaveActivity = async (e) => {
    e.preventDefault()
    if (!activeCustomer) return
    setSavingActivity(true)
    try {
      const payload = {
        ...activityForm,
        next_follow_up_at: activityForm.next_follow_up_at || null,
      }
      if (editingActivityId) {
        await api.put(`/sales/activities/${editingActivityId}`, payload)
        setFlash({ type: 'success', text: 'Đã cập nhật tương tác.' })
      } else {
        await api.post(`/sales/customers/${activeCustomer.id}/activities`, payload)
        setFlash({ type: 'success', text: 'Đã ghi nhận lịch sử tương tác mới.' })
      }
      setEditingActivityId(null)
      setActivityForm(EMPTY_ACTIVITY)
      const { data } = await api.get(`/sales/customers/${activeCustomer.id}/activities`)
      setActivities(data.data || [])
      await loadData()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể lưu tương tác.' })
    } finally {
      setSavingActivity(false)
    }
  }

  const handleToggleActivityComplete = async (activityId) => {
    try {
      await api.patch(`/sales/activities/${activityId}/toggle-complete`)
      if (activeCustomer) {
        const { data } = await api.get(`/sales/customers/${activeCustomer.id}/activities`)
        setActivities(data.data || [])
      }
      await loadData()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể cập nhật trạng thái nhắc lịch.' })
    }
  }

  const handleDeleteActivity = async (activityId) => {
    if (!window.confirm('Xác nhận xóa ghi nhận tương tác này?')) return
    try {
      await api.delete(`/sales/activities/${activityId}`)
      if (activeCustomer) {
        const { data } = await api.get(`/sales/customers/${activeCustomer.id}/activities`)
        setActivities(data.data || [])
      }
      await loadData()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể xóa tương tác.' })
    }
  }

  const startEditActivity = (act) => {
    setEditingActivityId(act.id)
    setActivityForm({
      activity_type: act.activity_type || 'call',
      notes: act.notes || '',
      next_follow_up_at: act.next_follow_up_at
        ? new Date(act.next_follow_up_at).toISOString().slice(0, 16)
        : '',
      is_completed: Boolean(act.is_completed),
    })
  }

  const tabs = [
    { key: 'all', label: 'Tất cả', count: counts.all },
    { key: 'new', label: 'Khách mới', count: counts.new },
    { key: 'potential', label: 'Tiềm năng', count: counts.potential },
    { key: 'loyal', label: 'Thân thiết', count: counts.loyal },
  ]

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

      {followUps.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-900">
            <CalendarClock className="h-4 w-4 text-amber-600" />
            Lịch nhắc chăm sóc (Follow-up) chưa hoàn thành ({followUps.length})
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {followUps.map((f) => {
              const typeMeta = ACTIVITY_TYPE_META[f.activity_type] || ACTIVITY_TYPE_META.call
              const isOverdue = f.next_follow_up_at && new Date(f.next_follow_up_at) < new Date()
              return (
                <div
                  key={f.id}
                  className="flex items-start justify-between gap-2 rounded-lg border border-amber-200/80 bg-white p-3 text-xs shadow-2xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${typeMeta.badge}`}>
                        {typeMeta.label}
                      </span>
                      <span className={`font-medium ${isOverdue ? 'text-rose-600' : 'text-slate-500'}`}>
                        {formatDateTime(f.next_follow_up_at)}
                      </span>
                    </div>
                    <div className="mt-1 truncate font-semibold text-slate-800">
                      {f.customer?.company_name}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-slate-600">{f.notes}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleActivityComplete(f.id)}
                    title="Đánh dấu đã hoàn thành"
                    className="shrink-0 rounded-md border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTypeFilter(t.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                typeFilter === t.key
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {t.label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  typeFilter === t.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm xưởng may, MST, SĐT..."
              className="w-60 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </form>

          <button
            type="button"
            onClick={openCreateCustomer}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Thêm khách hàng
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Xưởng may / Doanh nghiệp</th>
              <th className="px-4 py-3">Người liên hệ</th>
              <th className="px-4 py-3">Quy mô & Địa chỉ</th>
              <th className="px-4 py-3">Phân loại</th>
              <th className="px-4 py-3 text-center">Tương tác / Cơ hội</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Đang tải danh sách khách hàng...
                </td>
              </tr>
            ) : customers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Chưa có hồ sơ khách hàng nào. Hãy nhấn &ldquo;Thêm khách hàng&rdquo; để bắt đầu.
                </td>
              </tr>
            ) : (
              customers.map((c) => {
                const typeMeta = CUSTOMER_TYPE_META[c.type] || CUSTOMER_TYPE_META.new
                return (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="flex items-start gap-2">
                        <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                        <div>
                          <div className="font-semibold text-slate-900">{c.company_name}</div>
                          {c.tax_code && <div className="text-xs text-slate-500">MST: {c.tax_code}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{c.contact_person}</div>
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <Phone className="h-3 w-3" /> {c.contact_phone}
                      </div>
                      {c.contact_email && <div className="text-xs text-slate-500">{c.contact_email}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{c.factory_scale || '—'}</div>
                      <div className="max-w-xs truncate text-xs text-slate-500">{c.address || '—'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${typeMeta.badge}`}>
                        {typeMeta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2 text-xs">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                          {c.activities_count ?? 0} tương tác
                        </span>
                        <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                          {c.opportunities_count ?? 0} cơ hội
                        </span>
                      </div>
                      {(c.pending_follow_ups_count ?? 0) > 0 && (
                        <div className="mt-1 text-[11px] font-medium text-amber-700">
                          {c.pending_follow_ups_count} lịch nhắc chờ xử lý
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openActivitiesModal(c)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          Tương tác
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditCustomer(c)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Chỉnh sửa"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomer(c)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Xóa"
                        >
                          <Trash2 className="h-4 w-4" />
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

      {showCustomerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-bold text-slate-900">
                {editingCustomer ? 'Cập nhật hồ sơ khách hàng' : 'Thêm khách hàng / Xưởng may mới'}
              </h2>
              <button
                onClick={() => setShowCustomerModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCustomer} className="space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tên công ty / Xưởng may <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerForm.company_name}
                    onChange={(e) => setCustomerForm({ ...customerForm, company_name: e.target.value })}
                    placeholder="VD: Công ty TNHH May Mặc Việt Tiến"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Mã số thuế</label>
                  <input
                    type="text"
                    value={customerForm.tax_code}
                    onChange={(e) => setCustomerForm({ ...customerForm, tax_code: e.target.value })}
                    placeholder="0312345678"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Quy mô xưởng</label>
                  <input
                    type="text"
                    value={customerForm.factory_scale}
                    onChange={(e) => setCustomerForm({ ...customerForm, factory_scale: e.target.value })}
                    placeholder="VD: 50-100 máy"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Người liên hệ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerForm.contact_person}
                    onChange={(e) => setCustomerForm({ ...customerForm, contact_person: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Số điện thoại <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerForm.contact_phone}
                    onChange={(e) => setCustomerForm({ ...customerForm, contact_phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Email liên hệ</label>
                  <input
                    type="email"
                    value={customerForm.contact_email}
                    onChange={(e) => setCustomerForm({ ...customerForm, contact_email: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phân loại</label>
                  <select
                    value={customerForm.type}
                    onChange={(e) => setCustomerForm({ ...customerForm, type: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="new">Khách mới</option>
                    <option value="potential">Tiềm năng</option>
                    <option value="loyal">Thân thiết</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Địa chỉ xưởng</label>
                  <input
                    type="text"
                    value={customerForm.address}
                    onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCustomerModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingCustomer}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {savingCustomer ? 'Đang lưu...' : editingCustomer ? 'Lưu thay đổi' : 'Tạo khách hàng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Lịch sử tương tác — {activeCustomer.company_name}
                </h2>
                <p className="text-xs text-slate-500">
                  Liên hệ: {activeCustomer.contact_person} ({activeCustomer.contact_phone})
                </p>
              </div>
              <button
                onClick={() => setActiveCustomer(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <form onSubmit={handleSaveActivity} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-600">
                    {editingActivityId ? 'Chỉnh sửa ghi nhận tương tác' : 'Ghi nhận tương tác mới'}
                  </span>
                  {editingActivityId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingActivityId(null)
                        setActivityForm(EMPTY_ACTIVITY)
                      }}
                      className="text-xs font-medium text-indigo-600 hover:underline"
                    >
                      Hủy sửa
                    </button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Hình thức</label>
                    <select
                      value={activityForm.activity_type}
                      onChange={(e) => setActivityForm({ ...activityForm, activity_type: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                    >
                      <option value="call">Gọi điện</option>
                      <option value="zalo">Nhắn Zalo</option>
                      <option value="meeting">Gặp trực tiếp</option>
                      <option value="email">Gửi Email</option>
                      <option value="site_survey">Khảo sát xưởng</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Nhắc lịch chăm sóc tiếp theo</label>
                    <input
                      type="datetime-local"
                      value={activityForm.next_follow_up_at}
                      onChange={(e) => setActivityForm({ ...activityForm, next_follow_up_at: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Nội dung trao đổi <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={activityForm.notes}
                    onChange={(e) => setActivityForm({ ...activityForm, notes: e.target.value })}
                    placeholder="Ghi chú nhu cầu máy may, số lượng chuyền, thời điểm đầu tư..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={activityForm.is_completed}
                      onChange={(e) => setActivityForm({ ...activityForm, is_completed: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    />
                    Đã hoàn thành lịch nhắc
                  </label>
                  <button
                    type="submit"
                    disabled={savingActivity}
                    className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {savingActivity ? 'Đang lưu...' : editingActivityId ? 'Cập nhật' : 'Lưu tương tác'}
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {loadingActivities ? (
                  <div className="py-6 text-center text-sm text-slate-500">Đang tải lịch sử...</div>
                ) : activities.length === 0 ? (
                  <div className="py-6 text-center text-sm text-slate-500">
                    Chưa có lịch sử tương tác nào cho khách hàng này.
                  </div>
                ) : (
                  activities.map((act) => {
                    const meta = ACTIVITY_TYPE_META[act.activity_type] || ACTIVITY_TYPE_META.call
                    return (
                      <div key={act.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}>
                              {meta.label}
                            </span>
                            <span className="text-xs text-slate-500">
                              {act.user?.name} • {formatDateTime(act.created_at)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleToggleActivityComplete(act.id)}
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                                act.is_completed
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                              }`}
                            >
                              {act.is_completed ? (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Hoàn thành
                                </>
                              ) : (
                                <>
                                  <Circle className="h-3.5 w-3.5" /> Chưa xong
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditActivity(act)}
                              className="rounded p-1 text-slate-500 hover:bg-slate-100"
                              title="Sửa"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteActivity(act.id)}
                              className="rounded p-1 text-rose-500 hover:bg-rose-50"
                              title="Xóa"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="mt-2 whitespace-pre-line text-sm text-slate-800">{act.notes}</p>
                        {act.next_follow_up_at && (
                          <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-700">
                            <CalendarClock className="h-3.5 w-3.5" />
                            Nhắc follow-up: <strong>{formatDateTime(act.next_follow_up_at)}</strong>
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
