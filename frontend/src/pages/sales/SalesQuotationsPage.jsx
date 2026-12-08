import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  CopyPlus,
  Download,
  Edit3,
  Eye,
  Lock,
  Mail,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { formatCurrency, formatDate, QUOTATION_STATUS_META } from '../../utils/format'

const defaultValidUntil = () => {
  const d = new Date()
  d.setDate(d.getDate() + 15)
  return d.toISOString().slice(0, 10)
}

const DEFAULT_TERMS =
  '- Giao hàng & lắp đặt tận xưởng trong vòng 7-10 ngày làm việc.\n- Bảo hành chính hãng 12 tháng theo tiêu chuẩn nhà sản xuất.\n- Thanh toán: Tạm ứng 30% khi xác nhận đơn hàng, 70% trước khi bàn giao.'

export default function SalesQuotationsPage() {
  const { user, refreshMe } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [quotations, setQuotations] = useState([])
  const [counts, setCounts] = useState({ all: 0 })
  const [opportunities, setOpportunities] = useState([])
  const [products, setProducts] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [flash, setFlash] = useState(null)

  const [detailData, setDetailData] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  const [showFormModal, setShowFormModal] = useState(false)
  const [editingQuotation, setEditingQuotation] = useState(null)
  const [form, setForm] = useState({
    opportunity_id: '',
    discount_percent: '0',
    vat_percent: '10',
    valid_until: defaultValidUntil(),
    terms_and_conditions: DEFAULT_TERMS,
    items: [{ product_id: '', quantity: 1, unit_price: 0, note: '' }],
  })
  const [saving, setSaving] = useState(false)

  const [emailQuotation, setEmailQuotation] = useState(null)
  const [emailForm, setEmailForm] = useState({ recipient_email: '', subject: '', message: '' })
  const [sendingEmail, setSendingEmail] = useState(false)
  const [actionBusy, setActionBusy] = useState(false)

  const opportunityFilter = searchParams.get('opportunity_id') || ''

  const loadData = async () => {
    setLoading(true)
    try {
      const [qRes, oppRes, prodRes] = await Promise.all([
        api.get('/sales/quotations', {
          params: {
            status: statusFilter,
            opportunity_id: opportunityFilter || undefined,
            search: search || undefined,
            per_page: 50,
          },
        }),
        api.get('/sales/opportunities'),
        api.get('/products', { params: { is_active: 1, per_page: 100 } }),
      ])
      setQuotations(qRes.data.quotations?.data || [])
      setCounts(qRes.data.counts || { all: 0 })
      setOpportunities(oppRes.data.opportunities || [])
      setProducts(prodRes.data.products?.data || [])
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể tải danh sách báo giá.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [statusFilter, opportunityFilter])

  const productMap = useMemo(() => {
    const map = {}
    for (const p of products) map[String(p.id)] = p
    return map
  }, [products])

  const openDetail = async (id) => {
    setLoadingDetail(true)
    try {
      const { data } = await api.get(`/sales/quotations/${id}`)
      setDetailData(data)
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể tải chi tiết báo giá.' })
    } finally {
      setLoadingDetail(false)
    }
  }

  const openCreateModal = () => {
    setEditingQuotation(null)
    const firstProd = products[0]
    setForm({
      opportunity_id: opportunityFilter || (opportunities[0]?.id ? String(opportunities[0].id) : ''),
      discount_percent: '0',
      vat_percent: '10',
      valid_until: defaultValidUntil(),
      terms_and_conditions: DEFAULT_TERMS,
      items: [
        {
          product_id: firstProd ? String(firstProd.id) : '',
          quantity: 1,
          unit_price: firstProd ? Number(firstProd.list_price) : 0,
          note: '',
        },
      ],
    })
    setShowFormModal(true)
  }

  const openEditModal = (q) => {
    setEditingQuotation(q)
    setForm({
      opportunity_id: String(q.opportunity_id || ''),
      discount_percent: String(q.discount_percent ?? 0),
      vat_percent: String(q.vat_percent ?? 10),
      valid_until: q.valid_until ? String(q.valid_until).slice(0, 10) : defaultValidUntil(),
      terms_and_conditions: q.terms_and_conditions || '',
      items: (q.items || []).map((it) => ({
        product_id: String(it.product_id),
        quantity: Number(it.quantity),
        unit_price: Number(it.unit_price),
        note: it.note || '',
      })),
    })
    setDetailData(null)
    setShowFormModal(true)
  }

  const handleItemChange = (index, field, value) => {
    setForm((prev) => {
      const next = [...prev.items]
      const updated = { ...next[index], [field]: value }
      if (field === 'product_id') {
        const prod = productMap[String(value)]
        if (prod) updated.unit_price = Number(prod.list_price)
      }
      next[index] = updated
      return { ...prev, items: next }
    })
  }

  const addItemRow = () => {
    const firstProd = products[0]
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          product_id: firstProd ? String(firstProd.id) : '',
          quantity: 1,
          unit_price: firstProd ? Number(firstProd.list_price) : 0,
          note: '',
        },
      ],
    }))
  }

  const removeItemRow = (index) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index),
    }))
  }

  const preview = useMemo(() => {
    const subtotal = form.items.reduce(
      (acc, it) => acc + Number(it.quantity || 0) * Number(it.unit_price || 0),
      0
    )
    const discPct = Number(form.discount_percent || 0)
    const vatPct = Number(form.vat_percent || 0)
    const discountAmount = Math.round((subtotal * discPct) / 100)
    const afterDiscount = Math.max(0, subtotal - discountAmount)
    const vatAmount = Math.round((afterDiscount * vatPct) / 100)
    const total = afterDiscount + vatAmount

    const maxDiscount = Number(user?.max_discount_percent ?? 5)
    const exceedsDiscount = discPct > maxDiscount
    const belowFloorCount = form.items.filter((it) => {
      const p = productMap[String(it.product_id)]
      return p && Number(p.floor_price) > 0 && Number(it.unit_price) < Number(p.floor_price)
    }).length

    return {
      subtotal,
      discountAmount,
      vatAmount,
      total,
      maxDiscount,
      exceedsDiscount,
      belowFloorCount,
      needsApproval: exceedsDiscount || belowFloorCount > 0,
    }
  }, [form, productMap, user])

  const handleSaveQuotation = async (submit) => {
    setSaving(true)
    try {
      const payload = {
        opportunity_id: Number(form.opportunity_id),
        discount_percent: Number(form.discount_percent || 0),
        vat_percent: Number(form.vat_percent || 0),
        valid_until: form.valid_until,
        terms_and_conditions: form.terms_and_conditions || null,
        submit,
        items: form.items.map((it) => ({
          product_id: Number(it.product_id),
          quantity: Number(it.quantity),
          unit_price: Number(it.unit_price),
          note: it.note || null,
        })),
      }

      const res = editingQuotation
        ? await api.put(`/sales/quotations/${editingQuotation.id}`, payload)
        : await api.post('/sales/quotations', payload)

      setFlash({ type: 'success', text: res.data.message || 'Đã lưu báo giá thành công.' })
      setShowFormModal(false)
      await Promise.all([loadData(), refreshMe()])
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể lưu báo giá.' })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (q) => {
    if (!window.confirm(`Xác nhận xóa báo giá ${q.quote_code} (v${q.version})?`)) return
    try {
      await api.delete(`/sales/quotations/${q.id}`)
      setFlash({ type: 'success', text: `Đã xóa báo giá ${q.quote_code} (v${q.version}).` })
      setDetailData(null)
      await loadData()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể xóa báo giá.' })
    }
  }

  const handleExportPdf = async (q) => {
    setActionBusy(true)
    try {
      const response = await api.get(`/sales/quotations/${q.id}/pdf`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${q.quote_code}-v${q.version}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setFlash({
        type: 'error',
        text: err.response?.data?.message || 'Không thể xuất PDF. Báo giá phải ở trạng thái Đã phê duyệt hoặc Đã gửi.',
      })
    } finally {
      setActionBusy(false)
    }
  }

  const openSendEmailModal = (q) => {
    setEmailQuotation(q)
    setEmailForm({
      recipient_email: q.opportunity?.customer?.contact_email || '',
      subject: `[SEW-CRM] Báo giá thiết bị may mặc ${q.quote_code} (v${q.version})`,
      message: '',
    })
  }

  const handleSendEmail = async (e) => {
    e.preventDefault()
    if (!emailQuotation) return
    setSendingEmail(true)
    try {
      const { data } = await api.post(`/sales/quotations/${emailQuotation.id}/send-email`, emailForm)
      setFlash({ type: 'success', text: data.message })
      setEmailQuotation(null)
      if (detailData?.quotation?.id === emailQuotation.id) {
        await openDetail(emailQuotation.id)
      }
      await loadData()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Gửi email báo giá thất bại.' })
    } finally {
      setSendingEmail(false)
    }
  }

  const handleCreateNewVersion = async (q) => {
    setActionBusy(true)
    try {
      const { data } = await api.post(`/sales/quotations/${q.id}/new-version`)
      setFlash({ type: 'success', text: data.message })
      await loadData()
      if (data.data) openEditModal(data.data)
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể tạo phiên bản mới.' })
    } finally {
      setActionBusy(false)
    }
  }

  const handleConvertToOrder = async (q) => {
    if (
      !window.confirm(
        `Chốt đơn hàng từ báo giá ${q.quote_code} (v${q.version}) với giá trị ${formatCurrency(q.total_amount)}?`
      )
    ) {
      return
    }
    setActionBusy(true)
    try {
      const { data } = await api.post(`/sales/quotations/${q.id}/convert-to-order`)
      setFlash({ type: 'success', text: data.message })
      setDetailData(null)
      await loadData()
      navigate('/sales/orders')
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể chốt đơn hàng.' })
    } finally {
      setActionBusy(false)
    }
  }

  const tabs = [
    { key: 'all', label: 'Tất cả', count: counts.all ?? 0 },
    { key: 'draft', label: 'Bản nháp', count: counts.draft ?? 0 },
    { key: 'pending_approval', label: 'Chờ duyệt', count: counts.pending_approval ?? 0 },
    { key: 'approved', label: 'Đã duyệt', count: counts.approved ?? 0 },
    { key: 'sent', label: 'Đã gửi', count: counts.sent ?? 0 },
    { key: 'rejected', label: 'Từ chối', count: counts.rejected ?? 0 },
    { key: 'accepted', label: 'Đã chốt đơn', count: counts.accepted ?? 0 },
    { key: 'expired', label: 'Hết hạn', count: counts.expired ?? 0 },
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

      {opportunityFilter && (
        <div className="flex items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm text-indigo-800">
          <span>Đang lọc báo giá theo cơ hội #{opportunityFilter}</span>
          <button onClick={() => setSearchParams({})} className="font-semibold text-indigo-700 hover:underline">
            Xem tất cả báo giá
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setStatusFilter(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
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

        <div className="flex items-center gap-2">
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
              placeholder="Tìm mã BG, khách hàng..."
              className="w-56 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </form>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Lập báo giá
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Mã báo giá</th>
              <th className="px-4 py-3">Khách hàng / Cơ hội</th>
              <th className="px-4 py-3 text-right">Tổng tiền & CK</th>
              <th className="px-4 py-3">Hiệu lực</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Đang tải danh sách báo giá...
                </td>
              </tr>
            ) : quotations.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Chưa có báo giá nào trong mục này.
                </td>
              </tr>
            ) : (
              quotations.map((q) => {
                const stMeta = QUOTATION_STATUS_META[q.status] || QUOTATION_STATUS_META.draft
                const perms = q.permissions || {}
                const flags = q.approval_flags || {}
                return (
                  <tr key={q.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold text-indigo-600">
                        {q.quote_code}{' '}
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] text-indigo-700">
                          v{q.version}
                        </span>
                      </div>
                      <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${stMeta.badge}`}>
                        {stMeta.label}
                      </span>
                      {q.status === 'rejected' && q.rejection_reason && (
                        <div className="mt-1 max-w-xs text-[11px] text-rose-600">
                          Lý do: {q.rejection_reason}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {q.opportunity?.customer?.company_name || '—'}
                      </div>
                      <div className="text-xs text-slate-500">{q.opportunity?.title}</div>
                      {(flags.exceeds_discount_limit || flags.has_below_floor_price) && (
                        <div className="mt-1 inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                          <AlertTriangle className="h-3 w-3" />
                          {flags.exceeds_discount_limit ? `CK ${q.discount_percent}% vượt hạn mức` : 'Có SP dưới giá sàn'}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="font-bold text-slate-900">{formatCurrency(q.total_amount)}</div>
                      <div className="text-xs text-slate-500">
                        CK: {Number(q.discount_percent).toFixed(1)}% • VAT: {Number(q.vat_percent).toFixed(0)}%
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>Đến: {formatDate(q.valid_until)}</div>
                      {q.order && (
                        <div className="mt-1 font-mono font-semibold text-emerald-700">
                          ĐH: {q.order.order_code}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetail(q.id)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Xem chi tiết"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {perms.can_edit && (
                          <button
                            type="button"
                            onClick={() => openEditModal(q)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            title="Chỉnh sửa"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        )}

                        {perms.can_create_version && (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => handleCreateNewVersion(q)}
                            className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100"
                            title="Tạo phiên bản mới (v+1)"
                          >
                            <CopyPlus className="h-3.5 w-3.5" />
                            v{q.version + 1}
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={!perms.can_export_pdf || actionBusy}
                          onClick={() => handleExportPdf(q)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold ${
                            perms.can_export_pdf
                              ? 'border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100'
                              : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400'
                          }`}
                          title={
                            perms.can_export_pdf
                              ? 'Xuất file PDF báo giá'
                              : 'Bị khóa: Chỉ được xuất PDF khi báo giá đã phê duyệt hoặc đã gửi'
                          }
                        >
                          {perms.can_export_pdf ? <Download className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                          PDF
                        </button>

                        <button
                          type="button"
                          disabled={!perms.can_send_email || actionBusy}
                          onClick={() => openSendEmailModal(q)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold ${
                            perms.can_send_email
                              ? 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                              : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400'
                          }`}
                          title={
                            perms.can_send_email
                              ? 'Gửi Email kèm PDF qua Queue'
                              : 'Bị khóa: Chỉ được gửi Email khi báo giá đã phê duyệt hoặc đã gửi'
                          }
                        >
                          <Mail className="h-3.5 w-3.5" />
                          Gửi Mail
                        </button>

                        {perms.can_convert_to_order && (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => handleConvertToOrder(q)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            title="Chuyển báo giá thành Đơn hàng"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                            Chốt đơn
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {editingQuotation
                    ? `Chỉnh sửa báo giá ${editingQuotation.quote_code} (v${editingQuotation.version})`
                    : 'Lập báo giá thiết bị may mặc mới'}
                </h2>
                <p className="text-xs text-slate-500">
                  Hạn mức chiết khấu tối đa của bạn: <strong>{preview.maxDiscount}%</strong>. Vượt hạn mức hoặc dưới giá sàn sẽ tự động gửi Manager duyệt.
                </p>
              </div>
              <button onClick={() => setShowFormModal(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {preview.needsApproval && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <div className="font-bold">Cảnh báo chính sách giá — Cần Manager phê duyệt</div>
                    <div>
                      {preview.exceedsDiscount && (
                        <span>Chiết khấu ({form.discount_percent}%) vượt hạn mức cho phép ({preview.maxDiscount}%). </span>
                      )}
                      {preview.belowFloorCount > 0 && (
                        <span>Có {preview.belowFloorCount} dòng sản phẩm có đơn giá thấp hơn giá sàn.</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Cơ hội bán hàng <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    disabled={Boolean(editingQuotation)}
                    value={form.opportunity_id}
                    onChange={(e) => setForm({ ...form, opportunity_id: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 disabled:bg-slate-100"
                  >
                    <option value="">-- Chọn cơ hội --</option>
                    {opportunities.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.code} — {o.title} ({o.customer?.company_name})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Hiệu lực đến *</label>
                  <input
                    type="date"
                    required
                    value={form.valid_until}
                    onChange={(e) => setForm({ ...form, valid_until: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">CK (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={form.discount_percent}
                      onChange={(e) => setForm({ ...form, discount_percent: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">VAT (%)</label>
                    <select
                      value={form.vat_percent}
                      onChange={(e) => setForm({ ...form, vat_percent: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm outline-none focus:border-indigo-500"
                    >
                      <option value="0">0%</option>
                      <option value="8">8%</option>
                      <option value="10">10%</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-600">Danh sách thiết bị / phụ tùng</span>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Plus className="h-3.5 w-3.5" /> Thêm dòng sản phẩm
                  </button>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Sản phẩm</th>
                        <th className="w-20 px-3 py-2">SL</th>
                        <th className="w-40 px-3 py-2">Đơn giá (VNĐ)</th>
                        <th className="w-36 px-3 py-2 text-right">Thành tiền</th>
                        <th className="w-36 px-3 py-2">Ghi chú</th>
                        <th className="w-10 px-2 py-2" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {form.items.map((item, idx) => {
                        const prod = productMap[String(item.product_id)]
                        const isBelowFloor =
                          prod && Number(prod.floor_price) > 0 && Number(item.unit_price) < Number(prod.floor_price)
                        return (
                          <tr key={idx}>
                            <td className="px-3 py-2">
                              <select
                                required
                                value={item.product_id}
                                onChange={(e) => handleItemChange(idx, 'product_id', e.target.value)}
                                className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs outline-none focus:border-indigo-500"
                              >
                                <option value="">-- Chọn máy / phụ tùng --</option>
                                {products.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    [{p.sku}] {p.name} ({p.brand})
                                  </option>
                                ))}
                              </select>
                              {prod && (
                                <div className="mt-0.5 text-[11px] text-slate-400">
                                  Niêm yết: {formatCurrency(prod.list_price)} • Giá sàn:{' '}
                                  <span className={isBelowFloor ? 'font-bold text-rose-600' : ''}>
                                    {formatCurrency(prod.floor_price)}
                                  </span>
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min="1"
                                required
                                value={item.quantity}
                                onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                                className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min="0"
                                step="100000"
                                required
                                value={item.unit_price}
                                onChange={(e) => handleItemChange(idx, 'unit_price', e.target.value)}
                                className={`w-full rounded border px-2 py-1.5 text-xs ${
                                  isBelowFloor ? 'border-rose-400 bg-rose-50 text-rose-800' : 'border-slate-300'
                                }`}
                              />
                              {isBelowFloor && (
                                <div className="mt-0.5 text-[10px] font-semibold text-rose-600">Dưới giá sàn!</div>
                              )}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-slate-800">
                              {formatCurrency(Number(item.quantity || 0) * Number(item.unit_price || 0))}
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                value={item.note}
                                onChange={(e) => handleItemChange(idx, 'note', e.target.value)}
                                placeholder="Ghi chú..."
                                className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                              />
                            </td>
                            <td className="px-2 py-2 text-center">
                              {form.items.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeItemRow(idx)}
                                  className="rounded p-1 text-rose-500 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Điều khoản giao hàng & bảo hành
                  </label>
                  <textarea
                    rows={4}
                    value={form.terms_and_conditions}
                    onChange={(e) => setForm({ ...form, terms_and_conditions: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Tạm tính:</span>
                    <span className="font-medium">{formatCurrency(preview.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-amber-700">
                    <span>Chiết khấu ({form.discount_percent}%):</span>
                    <span>-{formatCurrency(preview.discountAmount)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>VAT ({form.vat_percent}%):</span>
                    <span>{formatCurrency(preview.vatAmount)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-300 pt-2 text-base font-bold text-indigo-700">
                    <span>Tổng thanh toán:</span>
                    <span>{formatCurrency(preview.total)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-6 py-4">
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveQuotation(false)}
                className="rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
              >
                Lưu bản nháp
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveQuotation(true)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving
                  ? 'Đang xử lý...'
                  : preview.needsApproval
                  ? 'Trình Manager phê duyệt'
                  : 'Hoàn tất & Duyệt ngay'}
              </button>
            </div>
          </div>
        </div>
      )}

      {(detailData || loadingDetail) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-xl">
            {loadingDetail ? (
              <div className="p-10 text-center text-sm text-slate-500">Đang tải chi tiết báo giá...</div>
            ) : (
              detailData?.quotation && (
                <>
                  <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-mono text-base font-bold text-indigo-700">
                          {detailData.quotation.quote_code} (v{detailData.quotation.version})
                        </h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            (QUOTATION_STATUS_META[detailData.quotation.status] || QUOTATION_STATUS_META.draft).badge
                          }`}
                        >
                          {(QUOTATION_STATUS_META[detailData.quotation.status] || QUOTATION_STATUS_META.draft).label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {detailData.quotation.opportunity?.customer?.company_name} —{' '}
                        {detailData.quotation.opportunity?.title}
                      </p>
                    </div>
                    <button
                      onClick={() => setDetailData(null)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="flex-1 space-y-4 overflow-y-auto p-6 text-sm">
                    {detailData.versions?.length > 1 && (
                      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-2.5 text-xs">
                        <span className="font-semibold text-slate-600">Các phiên bản:</span>
                        {detailData.versions.map((v) => (
                          <button
                            key={v.id}
                            onClick={() => openDetail(v.id)}
                            className={`rounded-md px-2.5 py-1 font-semibold ${
                              v.id === detailData.quotation.id
                                ? 'bg-indigo-600 text-white'
                                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            v{v.version} ({(QUOTATION_STATUS_META[v.status] || {}).label})
                          </button>
                        ))}
                      </div>
                    )}

                    {detailData.quotation.rejection_reason && (
                      <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                        <strong>Lý do Manager từ chối:</strong> {detailData.quotation.rejection_reason}
                      </div>
                    )}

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
                        {detailData.quotation.items?.map((it) => (
                          <tr key={it.id}>
                            <td className="p-2.5">
                              <div className="font-semibold text-slate-900">{it.product?.name}</div>
                              <div className="text-[11px] text-slate-500">SKU: {it.product?.sku}</div>
                            </td>
                            <td className="p-2.5 text-center">{it.quantity}</td>
                            <td className="p-2.5 text-right">
                              {formatCurrency(it.unit_price)}
                              {it.is_below_floor && (
                                <div className="text-[10px] font-semibold text-rose-600">Dưới giá sàn</div>
                              )}
                            </td>
                            <td className="p-2.5 text-right font-semibold">{formatCurrency(it.line_total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="ml-auto max-w-xs space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Tạm tính:</span>
                        <span>{formatCurrency(detailData.quotation.subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-amber-700">
                        <span>Chiết khấu ({detailData.quotation.discount_percent}%):</span>
                        <span>-{formatCurrency(detailData.quotation.discount_amount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">VAT ({detailData.quotation.vat_percent}%):</span>
                        <span>
                          {formatCurrency(
                            Number(detailData.quotation.total_amount) -
                              (Number(detailData.quotation.subtotal) - Number(detailData.quotation.discount_amount))
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-bold text-indigo-700">
                        <span>Tổng thanh toán:</span>
                        <span>{formatCurrency(detailData.quotation.total_amount)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-6 py-4">
                    <div>
                      {detailData.quotation.permissions?.can_edit && (
                        <button
                          onClick={() => handleDelete(detailData.quotation)}
                          className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          Xóa báo giá
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {detailData.quotation.permissions?.can_edit && (
                        <button
                          onClick={() => openEditModal(detailData.quotation)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Chỉnh sửa
                        </button>
                      )}
                      {detailData.quotation.permissions?.can_create_version && (
                        <button
                          onClick={() => handleCreateNewVersion(detailData.quotation)}
                          className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
                        >
                          Tạo phiên bản v{detailData.quotation.version + 1}
                        </button>
                      )}
                      {detailData.quotation.permissions?.can_export_pdf && (
                        <button
                          onClick={() => handleExportPdf(detailData.quotation)}
                          className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                        >
                          Xuất PDF
                        </button>
                      )}
                      {detailData.quotation.permissions?.can_send_email && (
                        <button
                          onClick={() => openSendEmailModal(detailData.quotation)}
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Gửi Email
                        </button>
                      )}
                      {detailData.quotation.permissions?.can_convert_to_order && (
                        <button
                          onClick={() => handleConvertToOrder(detailData.quotation)}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Chốt thành Đơn hàng
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )
            )}
          </div>
        </div>
      )}

      {emailQuotation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-bold text-slate-900">
                Gửi Email báo giá {emailQuotation.quote_code} (v{emailQuotation.version})
              </h2>
              <button onClick={() => setEmailQuotation(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSendEmail} className="space-y-4 p-6">
              <p className="text-xs text-slate-500">
                Email sẽ được gửi qua hàng đợi (Queue) đính kèm file PDF báo giá chính thức và tự động chuyển trạng thái sang <strong>Đã gửi khách</strong>.
              </p>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email người nhận *</label>
                <input
                  type="email"
                  required
                  value={emailForm.recipient_email}
                  onChange={(e) => setEmailForm({ ...emailForm, recipient_email: e.target.value })}
                  placeholder="khachhang@xuongmay.vn"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Tiêu đề Email</label>
                <input
                  type="text"
                  value={emailForm.subject}
                  onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Lời nhắn đính kèm</label>
                <textarea
                  rows={3}
                  value={emailForm.message}
                  onChange={(e) => setEmailForm({ ...emailForm, message: e.target.value })}
                  placeholder="Kính gửi anh/chị bảng báo giá cập nhật..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setEmailQuotation(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={sendingEmail}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Mail className="h-4 w-4" />
                  {sendingEmail ? 'Đang đưa vào Queue...' : 'Gửi Email báo giá'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
