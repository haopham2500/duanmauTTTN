import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { TrendingUp, Target, Percent, Clock, Trophy, AlertCircle } from 'lucide-react'
import api from '../services/api'
import { formatCurrency } from '../utils/format'

export default function DashboardPage({ focusSection = 'all' }) {
  const now = new Date()
  const defaultMonth = focusSection === 'ranking' ? String(now.getMonth() + 1) : 'all'
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(defaultMonth)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setMonth(focusSection === 'ranking' ? String(now.getMonth() + 1) : 'all')
  }, [focusSection])

  useEffect(() => {
    setLoading(true)
    api
      .get('/dashboard/overview', { params: { year, month } })
      .then((res) => setData(res.data))
      .finally(() => setLoading(false))
  }, [year, month])

  if (loading || !data) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Đang tổng hợp dữ liệu báo cáo...
      </div>
    )
  }

  const cards = data.kpi_cards

  return (
    <div className="space-y-6">
      {/* Period Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {focusSection === 'ranking'
              ? 'Xếp hạng & Hiệu suất đội Sales'
              : focusSection === 'lost-reasons'
                ? 'Phân tích nguyên nhân trượt đơn'
                : 'Báo cáo tổng quan kinh doanh'}
          </h2>
          <p className="text-xs text-slate-500">
            Kỳ báo cáo: {month === 'all' ? `Cả năm ${year}` : `Tháng ${month}/${year}`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
          >
            <option value="all">Cả năm</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>Tháng {m}</option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
          >
            {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => (
              <option key={y} value={y}>Năm {y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Doanh thu thực tế</span>
            <TrendingUp className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{formatCurrency(cards.actual_revenue)}</div>
          <div className="mt-1 text-xs text-slate-500">{cards.orders_count} đơn hàng đã chốt</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">So với chỉ tiêu KPI</span>
            <Target className="h-5 w-5 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-indigo-700">{cards.kpi_attainment_percent}%</div>
          <div className="mt-1 text-xs text-slate-500">Mục tiêu: {formatCurrency(cards.kpi_target)}</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Tỷ lệ chuyển đổi (Win Rate)</span>
            <Percent className="h-5 w-5 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{cards.conversion_rate}%</div>
          <div className="mt-1 text-xs text-slate-500">
            {cards.won_opportunities} thắng / {cards.total_opportunities} cơ hội ({cards.lost_opportunities} trượt)
          </div>
        </div>

        <Link
          to="/approvals"
          className="rounded-xl border border-amber-200 bg-amber-50/50 p-5 shadow-xs transition hover:bg-amber-50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-800">Báo giá chờ phê duyệt</span>
            <Clock className="h-5 w-5 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-700">{cards.pending_approvals}</div>
          <div className="mt-1 text-xs font-medium text-amber-700 underline">Đi tới hàng đợi duyệt →</div>
        </Link>
      </div>

      {/* Revenue vs KPI Chart */}
      {focusSection === 'all' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="mb-4 text-sm font-bold text-slate-900">Biểu đồ Doanh thu thực tế vs Chỉ tiêu KPI ({year})</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_revenue_vs_kpi} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => (v >= 1_000_000 ? `${Math.round(v / 1_000_000)}tr` : v)}
                />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Legend />
                <Bar dataKey="target" name="Chỉ tiêu KPI" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="revenue" name="Doanh thu thực tế" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Sales Ranking & Lost Reasons */}
      <div className="grid gap-6 lg:grid-cols-2">
        {(focusSection === 'all' || focusSection === 'ranking') && (
          <div className={`rounded-xl border border-slate-200 bg-white p-5 shadow-xs ${focusSection === 'ranking' ? 'lg:col-span-2' : ''}`}>
            <div className="mb-4 flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />
              <h3 className="text-sm font-bold text-slate-900">Bảng xếp hạng nhân viên Sales</h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2">#</th>
                    <th className="py-2">Nhân viên</th>
                    <th className="py-2 text-right">Doanh thu</th>
                    <th className="py-2 text-right">% KPI</th>
                    <th className="py-2 text-right">Win Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data.sales_ranking || []).map((s, idx) => (
                    <tr key={s.user_id}>
                      <td className="py-2.5 font-bold text-slate-500">#{idx + 1}</td>
                      <td className="py-2.5">
                        <div className="font-medium text-slate-900">{s.name}</div>
                        <div className="text-xs text-slate-400">{s.won_orders} đơn chốt</div>
                      </td>
                      <td className="py-2.5 text-right font-semibold text-emerald-700">{formatCurrency(s.revenue)}</td>
                      <td className="py-2.5 text-right font-semibold text-indigo-700">{s.kpi_percent}%</td>
                      <td className="py-2.5 text-right text-slate-700">{s.conversion_rate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(focusSection === 'all' || focusSection === 'lost-reasons') && (
          <div className={`rounded-xl border border-slate-200 bg-white p-5 shadow-xs ${focusSection === 'lost-reasons' ? 'lg:col-span-2' : ''}`}>
            <div className="mb-4 flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-rose-500" />
              <h3 className="text-sm font-bold text-slate-900">Thống kê nguyên nhân trượt đơn (Lost Reasons)</h3>
            </div>

            {(data.lost_reasons || []).length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">
                Chưa có cơ hội nào bị trượt trong kỳ báo cáo này.
              </div>
            ) : (
              <div className="space-y-3">
                {data.lost_reasons.map((item, idx) => (
                  <div key={idx} className="rounded-lg border border-rose-100 bg-rose-50/40 p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-900">{item.reason}</span>
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                        {item.count} cơ hội
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      Giá trị ước tính bị mất: <strong className="text-rose-700">{formatCurrency(item.lost_value)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
