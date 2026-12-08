import { useEffect, useState } from 'react'
import { Eye, PackageCheck, Search, ShoppingBag, Truck, X } from 'lucide-react'
import api from '../../services/api'
import { formatCurrency, formatDateTime, ORDER_STATUS_META } from '../../utils/format'

const ORDER_STATUSES = ['confirmed', 'delivering', 'completed', 'cancelled']

export default function SalesOrdersPage() {
  const [orders, setOrders] = useState([])
  const [counts, setCounts] = useState({
    all: 0,
    confirmed: 0,
    delivering: 0,
    completed: 0,
    cancelled: 0,
    total_revenue: 0,
  })
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [flash, setFlash] = useState(null)
  const [selectedOrder, setSelectedOrder] = useState(null)

  const loadOrders = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/sales/orders', {
        params: { status: statusFilter, search: search || undefined, per_page: 50 },
      })
      setOrders(data.orders?.data || [])
      setCounts(
        data.counts || {
          all: 0,
          confirmed: 0,
          delivering: 0,
          completed: 0,
          cancelled: 0,
          total_revenue: 0,
        }
      )
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể tải danh sách đơn hàng.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [statusFilter])

  const handleStatusChange = async (order, newStatus) => {
    if (order.status === newStatus) return
    try {
      await api.patch(`/sales/orders/${order.id}/status`, { status: newStatus })
      setFlash({
        type: 'success',
        text: `Đã cập nhật trạng thái đơn ${order.order_code} sang "${ORDER_STATUS_META[newStatus]?.label}".`,
      })
      await loadOrders()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể cập nhật trạng thái đơn hàng.' })
    }
  }

  const tabs = [
    { key: 'all', label: 'Tất cả', count: counts.all },
    { key: 'confirmed', label: 'Đã xác nhận', count: counts.confirmed },
    { key: 'delivering', label: 'Đang giao hàng', count: counts.delivering },
    { key: 'completed', label: 'Hoàn thành', count: counts.completed },
    { key: 'cancelled', label: 'Đã hủy', count: counts.cancelled },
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Tổng đơn hàng</span>
            <ShoppingBag className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{counts.all}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Đang giao hàng</span>
            <Truck className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-700">{counts.delivering}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Hoàn thành</span>
            <PackageCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700">{counts.completed}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">Tổng doanh số (trừ hủy)</div>
          <div className="mt-2 text-xl font-bold text-indigo-700">{formatCurrency(counts.total_revenue)}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setStatusFilter(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                statusFilter === t.key
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  statusFilter === t.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            loadOrders()
          }}
          className="relative"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã đơn, mã báo giá, xưởng may..."
            className="w-64 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
          />
        </form>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Mã đơn hàng</th>
              <th className="px-4 py-3">Báo giá gốc</th>
              <th className="px-4 py-3">Khách hàng</th>
              <th className="px-4 py-3 text-right">Tổng giá trị</th>
              <th className="px-4 py-3">Ngày chốt đơn</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Chi tiết</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Đang tải danh sách đơn hàng...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Chưa có đơn hàng nào. Hãy vào mục &ldquo;Báo giá của tôi&rdquo; để chốt đơn từ báo giá đã duyệt.
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const stMeta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.confirmed
                return (
                  <tr key={order.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono font-bold text-indigo-600">{order.order_code}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {order.quotation?.quote_code} (v{order.quotation?.version})
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{order.customer?.company_name || '—'}</div>
                      <div className="text-xs text-slate-500">
                        {order.customer?.contact_person} • {order.customer?.contact_phone}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {formatCurrency(order.total_amount)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDateTime(order.confirmed_at)}</td>
                    <td className="px-4 py-3">
                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChange(order, e.target.value)}
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold outline-none ${stMeta.badge}`}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st} className="bg-white text-slate-800">
                            {ORDER_STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        title="Xem chi tiết đơn hàng"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-mono text-base font-bold text-indigo-700">
                  Đơn hàng {selectedOrder.order_code}
                </h2>
                <p className="text-xs text-slate-500">
                  Chốt từ báo giá {selectedOrder.quotation?.quote_code} (v{selectedOrder.quotation?.version}) •{' '}
                  {formatDateTime(selectedOrder.confirmed_at)}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-sm">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <div className="font-bold text-slate-900">{selectedOrder.customer?.company_name}</div>
                <div className="mt-1 text-slate-600">
                  Người liên hệ: {selectedOrder.customer?.contact_person} — {selectedOrder.customer?.contact_phone}
                </div>
                <div className="mt-1 text-slate-600">Nhân viên phụ trách: {selectedOrder.sales?.name}</div>
              </div>

              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-slate-100 uppercase text-slate-600">
                  <tr>
                    <th className="p-2.5">Sản phẩm</th>
                    <th className="p-2.5 text-center">SL</th>
                    <th className="p-2.5 text-right">Đơn giá</th>
                    <th className="p-2.5 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {selectedOrder.quotation?.items?.map((it) => (
                    <tr key={it.id}>
                      <td className="p-2.5">
                        <div className="font-semibold text-slate-900">{it.product?.name}</div>
                        <div className="text-[11px] text-slate-500">SKU: {it.product?.sku}</div>
                      </td>
                      <td className="p-2.5 text-center">{it.quantity}</td>
                      <td className="p-2.5 text-right">{formatCurrency(it.unit_price)}</td>
                      <td className="p-2.5 text-right font-semibold">{formatCurrency(it.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end border-t border-slate-200 pt-3 text-base font-bold text-indigo-700">
                Tổng thanh toán: {formatCurrency(selectedOrder.total_amount)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
