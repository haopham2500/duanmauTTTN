import { useEffect, useState } from 'react'
import { ArrowRightLeft, Search, Users } from 'lucide-react'
import api from '../services/api'
import { CUSTOMER_TYPE_META } from '../utils/format'

export default function CustomerAllocationPage() {
  const [customers, setCustomers] = useState([])
  const [salesList, setSalesList] = useState([])
  const [summary, setSummary] = useState({ total: 0, unassigned: 0, assigned: 0 })
  const [loading, setLoading] = useState(true)

  const [allocationFilter, setAllocationFilter] = useState('')
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState([])
  const [targetSalesId, setTargetSalesId] = useState('')
  const [transferOpps, setTransferOpps] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [flash, setFlash] = useState(null)

  const loadData = async () => {
    setLoading(true)
    try {
      const [custRes, salesRes] = await Promise.all([
        api.get('/customers/allocation', { params: { allocation: allocationFilter, search, per_page: 50 } }),
        api.get('/sales-staff'),
      ])
      setCustomers(custRes.data.customers?.data || [])
      setSummary(custRes.data.summary || { total: 0, unassigned: 0, assigned: 0 })
      setSalesList(salesRes.data.data || [])
      setSelectedIds([])
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể tải danh sách khách hàng.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [allocationFilter])

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const toggleSelectAll = () => {
    if (selectedIds.length === customers.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(customers.map((c) => c.id))
    }
  }

  const handleBulkAssign = async (e) => {
    e.preventDefault()
    if (selectedIds.length === 0 || !targetSalesId) return
    setProcessing(true)
    try {
      const { data } = await api.post('/customers/bulk-assign', {
        customer_ids: selectedIds,
        assigned_to: Number(targetSalesId),
        transfer_open_opportunities: transferOpps,
      })
      setFlash({ type: 'success', text: data.message })
      loadData()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Điều chuyển thất bại.' })
    } finally {
      setProcessing(false)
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

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Tổng số xưởng may / khách hàng</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{summary.total}</div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
          <div className="text-xs font-medium text-amber-800">Chưa có Sales phụ trách</div>
          <div className="mt-1 text-2xl font-bold text-amber-700">{summary.unassigned}</div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
          <div className="text-xs font-medium text-emerald-800">Đã phân bổ</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{summary.assigned}</div>
        </div>
      </div>

      {/* Filter & Bulk Reassignment Bar */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: '', label: 'Tất cả' },
              { key: 'unassigned', label: `Chưa phân bổ (${summary.unassigned})` },
              { key: 'assigned', label: 'Đã phân bổ' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setAllocationFilter(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                  allocationFilter === tab.key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              loadData()
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên xưởng, MST, liên hệ..."
              className="w-64 rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </form>
        </div>

        {/* Bulk Action Form */}
        <form
          onSubmit={handleBulkAssign}
          className="flex flex-wrap items-center gap-3 rounded-lg border border-indigo-100 bg-indigo-50/60 p-3"
        >
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-900">
            <Users className="h-4 w-4" />
            Đã chọn: {selectedIds.length} khách hàng
          </span>

          <select
            value={targetSalesId}
            onChange={(e) => setTargetSalesId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
          >
            <option value="">-- Chọn Sales tiếp nhận --</option>
            {salesList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.email})
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={transferOpps}
              onChange={(e) => setTransferOpps(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Chuyển kèm các cơ hội đang mở
          </label>

          <button
            type="submit"
            disabled={processing || selectedIds.length === 0 || !targetSalesId}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <ArrowRightLeft className="h-4 w-4" />
            {processing ? 'Đang chuyển...' : 'Phân bổ / Điều chuyển'}
          </button>
        </form>
      </div>

      {/* Customers Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={customers.length > 0 && selectedIds.length === customers.length}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
              </th>
              <th className="px-4 py-3">Doanh nghiệp / Xưởng may</th>
              <th className="px-4 py-3">Người liên hệ</th>
              <th className="px-4 py-3">Phân loại</th>
              <th className="px-4 py-3">Sales đang phụ trách</th>
              <th className="px-4 py-3 text-center">Cơ hội / Đơn hàng</th>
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
                  Không có khách hàng nào.
                </td>
              </tr>
            ) : (
              customers.map((c) => {
                const typeMeta = CUSTOMER_TYPE_META[c.type] || CUSTOMER_TYPE_META.new
                return (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(c.id)}
                        onChange={() => toggleSelect(c.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{c.company_name}</div>
                      <div className="text-xs text-slate-500">
                        Quy mô: {c.factory_scale || '—'} · MST: {c.tax_code || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{c.contact_person}</div>
                      <div className="text-xs text-slate-500">{c.contact_phone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${typeMeta.badge}`}>
                        {typeMeta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {c.assigned_sales ? (
                        <div>
                          <div className="font-medium text-slate-900">{c.assigned_sales.name}</div>
                          <div className="text-xs text-slate-500">{c.assigned_sales.email}</div>
                        </div>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          Chưa phân bổ
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-slate-600">
                      {c.opportunities_count} cơ hội · {c.orders_count} đơn
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
