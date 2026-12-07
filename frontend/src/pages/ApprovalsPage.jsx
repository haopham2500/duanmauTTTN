import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Eye, XCircle, X } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { formatCurrency, formatDate, QUOTATION_STATUS_META } from '../utils/format'

export default function ApprovalsPage() {
  const { refreshMe } = useAuth()
  const [statusTab, setStatusTab] = useState('pending_approval')
  const [quotations, setQuotations] = useState([])
  const [counts, setCounts] = useState({ pending_approval: 0, approved: 0, rejected: 0 })
  const [loading, setLoading] = useState(true)
  const [flash, setFlash] = useState(null)

  const [selected, setSelected] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [showRejectBox, setShowRejectBox] = useState(false)
  const [processing, setProcessing] = useState(false)

  const loadApprovals = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/approvals', { params: { status: statusTab, per_page: 50 } })
      setQuotations(data.quotations?.data || [])
      setCounts(data.counts || { pending_approval: 0, approved: 0, rejected: 0 })
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể tải danh sách phê duyệt.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadApprovals()
  }, [statusTab])

  const handleApprove = async (quotation) => {
    setProcessing(true)
    try {
      await api.post(`/approvals/${quotation.id}/approve`)
      setFlash({ type: 'success', text: `Đã phê duyệt báo giá ${quotation.quote_code} (v${quotation.version}).` })
      setSelected(null)
      await Promise.all([loadApprovals(), refreshMe()])
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Phê duyệt thất bại.' })
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async (e) => {
    e.preventDefault()
    if (!selected) return
    setProcessing(true)
    try {
      await api.post(`/approvals/${selected.id}/reject`, { rejection_reason: rejectReason })
      setFlash({ type: 'success', text: `Đã từ chối báo giá ${selected.quote_code} và gửi thông báo cho Sales.` })
      setSelected(null)
      setRejectReason('')
      setShowRejectBox(false)
      await Promise.all([loadApprovals(), refreshMe()])
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Từ chối thất bại.' })
    } finally {
      setProcessing(false)
    }
  }

  const tabs = [
    { key: 'pending_approval', label: 'Chờ phê duyệt', count: counts.pending_approval },
    { key: 'approved', label: 'Đã phê duyệt', count: counts.approved },
    { key: 'rejected', label: 'Đã từ chối', count: counts.rejected },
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

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setStatusTab(t.key)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              statusTab === t.key
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                statusTab === t.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Quotations List */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Mã báo giá</th>
              <th className="px-4 py-3">Khách hàng / Cơ hội</th>
              <th className="px-4 py-3">Sales lập</th>
              <th className="px-4 py-3 text-right">Chiết khấu & Tổng tiền</th>
              <th className="px-4 py-3">Cảnh báo chính sách giá</th>
              <th className="px-4 py-3 text-right">Xử lý</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Đang tải danh sách báo giá...
                </td>
              </tr>
            ) : quotations.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Không có báo giá nào trong mục này.
                </td>
              </tr>
            ) : (
              quotations.map((q) => {
                const flags = q.approval_flags || {}
                const statusMeta = QUOTATION_STATUS_META[q.status] || QUOTATION_STATUS_META.draft
                return (
                  <tr key={q.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold text-indigo-600">
                        {q.quote_code} <span className="text-xs text-slate-400">v{q.version}</span>
                      </div>
                      <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${statusMeta.badge}`}>
                        {statusMeta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{q.opportunity?.customer?.company_name || '—'}</div>
                      <div className="text-xs text-slate-500">{q.opportunity?.title}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{q.creator?.name}</div>
                      <div className="text-xs text-slate-500">Hạn mức: {flags.creator_max_discount ?? 5}%</div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="font-bold text-slate-900">{formatCurrency(q.total_amount)}</div>
                      <div className="text-xs font-semibold text-amber-700">
                        CK: {Number(q.discount_percent).toFixed(2)}% ({formatCurrency(q.discount_amount)})
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-1">
                        {flags.exceeds_discount_limit && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Vượt hạn mức CK ({q.discount_percent}% &gt; {flags.creator_max_discount}%)
                          </span>
                        )}
                        {flags.has_below_floor_price && (
                          <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Có {flags.below_floor_products?.length} SP dưới giá sàn
                          </span>
                        )}
                        {!flags.exceeds_discount_limit && !flags.has_below_floor_price && (
                          <span className="text-xs text-slate-400">Trong hạn mức</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          setSelected(q)
                          setShowRejectBox(false)
                          setRejectReason('')
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Xem & Xử lý
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Detail & Approve/Reject Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Chi tiết báo giá {selected.quote_code} (Phiên bản {selected.version})
                </h3>
                <p className="mt-0.5 text-sm text-slate-500">
                  Khách hàng: <strong>{selected.opportunity?.customer?.company_name}</strong> — Sales: {selected.creator?.name}
                </p>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Line Items */}
            <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Sản phẩm</th>
                    <th className="px-3 py-2 text-right">SL</th>
                    <th className="px-3 py-2 text-right">Giá sàn</th>
                    <th className="px-3 py-2 text-right">Đơn giá báo</th>
                    <th className="px-3 py-2 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(selected.items || []).map((item) => (
                    <tr key={item.id} className={item.is_below_floor ? 'bg-rose-50/80' : ''}>
                      <td className="px-3 py-2">
                        <div className="font-medium text-slate-900">{item.product?.name}</div>
                        {item.is_below_floor && (
                          <span className="text-[11px] font-semibold text-rose-600">⚠ Dưới giá sàn quy định</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">{item.quantity}</td>
                      <td className="px-3 py-2 text-right text-slate-500">
                        {formatCurrency(item.product?.floor_price)}
                      </td>
                      <td className={`px-3 py-2 text-right font-semibold ${item.is_below_floor ? 'text-rose-700' : 'text-slate-900'}`}>
                        {formatCurrency(item.unit_price)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold">{formatCurrency(item.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                <div><strong>Hiệu lực đến:</strong> {formatDate(selected.valid_until)}</div>
                <div className="mt-1"><strong>Điều khoản:</strong> {selected.terms_and_conditions || '—'}</div>
                {selected.rejection_reason && (
                  <div className="mt-2 rounded border border-rose-200 bg-rose-50 p-2 text-rose-700">
                    <strong>Lý do từ chối:</strong> {selected.rejection_reason}
                  </div>
                )}
              </div>
              <div className="space-y-1.5 rounded-lg bg-slate-50 p-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Tạm tính:</span>
                  <span>{formatCurrency(selected.subtotal)}</span>
                </div>
                <div className="flex justify-between text-amber-700">
                  <span>Chiết khấu ({selected.discount_percent}%):</span>
                  <span>- {formatCurrency(selected.discount_amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">VAT ({selected.vat_percent}%):</span>
                  <span>Đã tính</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-slate-900">
                  <span>Tổng thanh toán:</span>
                  <span>{formatCurrency(selected.total_amount)}</span>
                </div>
              </div>
            </div>

            {/* Manager Actions */}
            {selected.status === 'pending_approval' && (
              <div className="mt-6 border-t border-slate-200 pt-4">
                {showRejectBox ? (
                  <form onSubmit={handleReject} className="space-y-3">
                    <label className="block text-sm font-medium text-rose-700">
                      Nhập lý do từ chối báo giá (bắt buộc) *
                    </label>
                    <textarea
                      required
                      minLength={5}
                      rows={3}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="VD: Chiết khấu 8% vượt biên lợi nhuận cho phép, đề nghị giảm xuống tối đa 6%..."
                      className="w-full rounded-lg border border-rose-300 p-3 text-sm outline-none focus:border-rose-500"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowRejectBox(false)}
                        className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700"
                      >
                        Quay lại
                      </button>
                      <button
                        type="submit"
                        disabled={processing}
                        className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        {processing ? 'Đang xử lý...' : 'Xác nhận từ chối'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowRejectBox(true)}
                      className="inline-flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <XCircle className="h-4 w-4" />
                      Từ chối
                    </button>
                    <button
                      type="button"
                      disabled={processing}
                      onClick={() => handleApprove(selected)}
                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {processing ? 'Đang duyệt...' : 'Phê duyệt báo giá'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
