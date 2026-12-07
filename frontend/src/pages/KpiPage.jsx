import { useEffect, useState } from 'react'
import { Save, Target } from 'lucide-react'
import api from '../services/api'
import { formatCurrency } from '../utils/format'

export default function KpiPage() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [items, setItems] = useState([])
  const [summary, setSummary] = useState({ total_target: 0, total_actual: 0, team_attainment_percent: 0 })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState(null)

  const loadKpi = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/sales-targets', { params: { year, month } })
      setItems(data.items || [])
      setSummary(data.summary || { total_target: 0, total_actual: 0, team_attainment_percent: 0 })
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể tải dữ liệu KPI.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadKpi()
  }, [year, month])

  const handleTargetChange = (userId, value) => {
    setItems((prev) =>
      prev.map((item) => (item.user_id === userId ? { ...item, target_amount: Number(value || 0) } : item))
    )
  }

  const handleSaveAll = async () => {
    setSaving(true)
    setFlash(null)
    try {
      const payload = {
        year,
        month,
        targets: items.map((i) => ({ user_id: i.user_id, target_amount: Number(i.target_amount || 0) })),
      }
      const { data } = await api.post('/sales-targets/bulk', payload)
      setItems(data.data?.items || items)
      setSummary(data.data?.summary || summary)
      setFlash({ type: 'success', text: `Đã lưu chỉ tiêu KPI tháng ${month}/${year} thành công.` })
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Lưu chỉ tiêu KPI thất bại.' })
    } finally {
      setSaving(false)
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

      {/* Filter & Save Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-slate-600">Tháng:</label>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>Tháng {m}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-slate-600">Năm:</label>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
            >
              {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={handleSaveAll}
          disabled={saving || loading}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Đang lưu KPI...' : 'Lưu toàn bộ chỉ tiêu'}
        </button>
      </div>

      {/* Team KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Tổng chỉ tiêu toàn đội (T{month}/{year})</div>
          <div className="mt-1 text-xl font-bold text-slate-900">{formatCurrency(summary.total_target)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Doanh thu thực tế đạt được</div>
          <div className="mt-1 text-xl font-bold text-emerald-700">{formatCurrency(summary.total_actual)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Tỷ lệ hoàn thành toàn đội</span>
            <Target className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-1 text-xl font-bold text-indigo-700">{summary.team_attainment_percent}%</div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${Math.min(summary.team_attainment_percent, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Sales KPI Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Nhân viên Sales</th>
              <th className="px-4 py-3 text-right">Chỉ tiêu KPI (VNĐ)</th>
              <th className="px-4 py-3 text-right">Doanh thu thực tế</th>
              <th className="px-4 py-3 text-center">Số đơn chốt</th>
              <th className="w-64 px-4 py-3">Tiến độ hoàn thành</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Đang tải bảng KPI...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Chưa có nhân viên Sales đang hoạt động.
                </td>
              </tr>
            ) : (
              items.map((row) => {
                const pct =
                  Number(row.target_amount) > 0
                    ? Math.round((Number(row.actual_revenue) / Number(row.target_amount)) * 1000) / 10
                    : 0
                const barColor = pct >= 100 ? 'bg-emerald-500' : pct >= 70 ? 'bg-indigo-500' : 'bg-amber-500'

                return (
                  <tr key={row.user_id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{row.name}</div>
                      <div className="text-xs text-slate-500">{row.email}</div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        min="0"
                        step="1000000"
                        value={row.target_amount}
                        onChange={(e) => handleTargetChange(row.user_id, e.target.value)}
                        className="w-44 rounded-lg border border-slate-300 px-3 py-1.5 text-right text-sm font-semibold text-slate-900 outline-none focus:border-indigo-500"
                      />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                      {formatCurrency(row.actual_revenue)}
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-slate-700">{row.order_count}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-700">{pct}%</span>
                        <span className="text-slate-400">
                          {pct >= 100 ? 'Đạt KPI' : `Thiếu ${formatCurrency(Math.max(0, row.target_amount - row.actual_revenue))}`}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                      </div>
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
