import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Calendar,
  Edit3,
  FileText,
  Kanban,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import api from '../../services/api'
import { formatCurrency, formatDate, STAGE_META } from '../../utils/format'

const STAGES = ['lead', 'survey', 'quoted', 'negotiation', 'won', 'lost']

const EMPTY_FORM = {
  title: '',
  customer_id: '',
  stage: 'lead',
  expected_value: '',
  expected_close_date: '',
  lost_reason: '',
}

export default function SalesOpportunitiesPage() {
  const navigate = useNavigate()
  const [opportunities, setOpportunities] = useState([])
  const [summary, setSummary] = useState({})
  const [customers, setCustomers] = useState([])
  const [viewMode, setViewMode] = useState('kanban')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [flash, setFlash] = useState(null)

  const [draggedOpp, setDraggedOpp] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [editingOpp, setEditingOpp] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const [lostModalOpp, setLostModalOpp] = useState(null)
  const [lostReasonInput, setLostReasonInput] = useState('')
  const [movingStage, setMovingStage] = useState(false)

  const loadData = async () => {
    setLoading(true)
    try {
      const [oppRes, custRes] = await Promise.all([
        api.get('/sales/opportunities', { params: { search: search || undefined } }),
        api.get('/sales/customers', { params: { per_page: 100 } }),
      ])
      setOpportunities(oppRes.data.opportunities || [])
      setSummary(oppRes.data.summary || {})
      setCustomers(custRes.data.customers?.data || [])
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể tải Sales Pipeline.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const openCreate = () => {
    setEditingOpp(null)
    setForm({
      ...EMPTY_FORM,
      customer_id: customers[0]?.id ? String(customers[0].id) : '',
    })
    setShowModal(true)
  }

  const openEdit = (opp) => {
    setEditingOpp(opp)
    setForm({
      title: opp.title || '',
      customer_id: String(opp.customer_id || ''),
      stage: opp.stage || 'lead',
      expected_value: String(opp.expected_value ?? ''),
      expected_close_date: opp.expected_close_date ? String(opp.expected_close_date).slice(0, 10) : '',
      lost_reason: opp.lost_reason || '',
    })
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        customer_id: Number(form.customer_id),
        expected_value: Number(form.expected_value || 0),
        expected_close_date: form.expected_close_date || null,
        lost_reason: form.stage === 'lost' ? form.lost_reason : null,
      }
      if (editingOpp) {
        await api.put(`/sales/opportunities/${editingOpp.id}`, payload)
        setFlash({ type: 'success', text: 'Đã cập nhật cơ hội bán hàng.' })
      } else {
        await api.post('/sales/opportunities', payload)
        setFlash({ type: 'success', text: 'Đã tạo cơ hội bán hàng mới.' })
      }
      setShowModal(false)
      await loadData()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể lưu cơ hội bán hàng.' })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (opp) => {
    if (!window.confirm(`Xác nhận xóa cơ hội "${opp.title}" (${opp.code})?`)) return
    try {
      await api.delete(`/sales/opportunities/${opp.id}`)
      setFlash({ type: 'success', text: `Đã xóa cơ hội ${opp.code}.` })
      await loadData()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể xóa cơ hội.' })
    }
  }

  const requestStageChange = async (opp, targetStage) => {
    if (opp.stage === targetStage) return

    if (targetStage === 'lost') {
      setLostModalOpp(opp)
      setLostReasonInput(opp.lost_reason || '')
      return
    }

    setMovingStage(true)
    try {
      await api.patch(`/sales/opportunities/${opp.id}/stage`, { stage: targetStage })
      setFlash({
        type: 'success',
        text: `Đã chuyển cơ hội ${opp.code} sang giai đoạn "${STAGE_META[targetStage]?.label}".`,
      })
      await loadData()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể đổi giai đoạn.' })
    } finally {
      setMovingStage(false)
    }
  }

  const handleConfirmLost = async (e) => {
    e.preventDefault()
    if (!lostModalOpp) return
    setMovingStage(true)
    try {
      await api.patch(`/sales/opportunities/${lostModalOpp.id}/stage`, {
        stage: 'lost',
        lost_reason: lostReasonInput,
      })
      setFlash({ type: 'success', text: `Đã chuyển cơ hội ${lostModalOpp.code} sang Trượt đơn (Lost).` })
      setLostModalOpp(null)
      setLostReasonInput('')
      await loadData()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Vui lòng nhập lý do thất bại.' })
    } finally {
      setMovingStage(false)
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

      <div className="flex flex-wrap items-center justify-between gap-3">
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
            placeholder="Tìm mã cơ hội, tiêu đề, khách hàng..."
            className="w-72 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
          />
        </form>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'kanban' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" /> Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'table' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <List className="h-3.5 w-3.5" /> Danh sách
            </button>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Tạo cơ hội
          </button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
          Đang tải Sales Pipeline...
        </div>
      ) : viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-6">
          {STAGES.map((stageKey) => {
            const meta = STAGE_META[stageKey]
            const colOpps = opportunities.filter((o) => o.stage === stageKey)
            const colSummary = summary[stageKey] || { count: colOpps.length, value: 0 }

            return (
              <div
                key={stageKey}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedOpp) {
                    requestStageChange(draggedOpp, stageKey)
                    setDraggedOpp(null)
                  }
                }}
                className={`flex min-h-[420px] flex-col rounded-xl border-t-4 bg-slate-100/80 p-3 ${meta.border}`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${meta.badge}`}>
                    {meta.label}
                  </span>
                  <span className="text-xs font-bold text-slate-600">{colSummary.count}</span>
                </div>
                <div className="mb-3 text-xs font-semibold text-slate-500">
                  {formatCurrency(colSummary.value)}
                </div>

                <div className="flex-1 space-y-2.5">
                  {colOpps.map((opp) => (
                    <div
                      key={opp.id}
                      draggable
                      onDragStart={() => setDraggedOpp(opp)}
                      className="cursor-grab rounded-xl border border-slate-200 bg-white p-3 shadow-2xs transition hover:border-indigo-300 hover:shadow-xs active:cursor-grabbing"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="font-mono text-[11px] font-semibold text-indigo-600">
                          {opp.code}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(opp)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            title="Sửa"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(opp)}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Xóa"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-1 text-sm font-semibold text-slate-900">{opp.title}</div>
                      <div className="mt-0.5 truncate text-xs text-slate-500">
                        {opp.customer?.company_name || '—'}
                      </div>

                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">{formatCurrency(opp.expected_value)}</span>
                        {opp.expected_close_date && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <Calendar className="h-3 w-3" /> {formatDate(opp.expected_close_date)}
                          </span>
                        )}
                      </div>

                      {opp.stage === 'lost' && opp.lost_reason && (
                        <div className="mt-2 rounded bg-rose-50 px-2 py-1 text-[11px] text-rose-700">
                          <strong>Lý do:</strong> {opp.lost_reason}
                        </div>
                      )}

                      <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2">
                        <select
                          disabled={movingStage}
                          value={opp.stage}
                          onChange={(e) => requestStageChange(opp, e.target.value)}
                          className="max-w-[125px] rounded border border-slate-200 bg-slate-50 px-1.5 py-1 text-[11px] font-medium text-slate-700 outline-none focus:border-indigo-500"
                        >
                          {STAGES.map((st) => (
                            <option key={st} value={st}>
                              {STAGE_META[st].label}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => navigate(`/sales/quotations?opportunity_id=${opp.id}`)}
                          className="inline-flex items-center gap-1 rounded bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <FileText className="h-3 w-3" />
                          BG ({opp.quotations?.length || 0})
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã / Cơ hội</th>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">Giai đoạn</th>
                <th className="px-4 py-3 text-right">Giá trị dự kiến</th>
                <th className="px-4 py-3">Ngày dự kiến chốt</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {opportunities.map((opp) => {
                const meta = STAGE_META[opp.stage] || STAGE_META.lead
                return (
                  <tr key={opp.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-semibold text-indigo-600">{opp.code}</div>
                      <div className="font-semibold text-slate-900">{opp.title}</div>
                      {opp.lost_reason && (
                        <div className="text-xs text-rose-600">Lý do trượt: {opp.lost_reason}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{opp.customer?.company_name || '—'}</td>
                    <td className="px-4 py-3">
                      <select
                        value={opp.stage}
                        onChange={(e) => requestStageChange(opp, e.target.value)}
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold outline-none ${meta.badge}`}
                      >
                        {STAGES.map((st) => (
                          <option key={st} value={st} className="bg-white text-slate-800">
                            {STAGE_META[st].label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {formatCurrency(opp.expected_value)}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(opp.expected_close_date)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => navigate(`/sales/quotations?opportunity_id=${opp.id}`)}
                          className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          Báo giá ({opp.quotations?.length || 0})
                        </button>
                        <button
                          onClick={() => openEdit(opp)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(opp)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-bold text-slate-900">
                {editingOpp ? `Cập nhật cơ hội ${editingOpp.code}` : 'Tạo cơ hội bán hàng mới'}
              </h2>
              <button onClick={() => setShowModal(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tiêu đề cơ hội <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="VD: Cung cấp 25 máy may 1 kim Juki cho xưởng mới"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Khách hàng <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={form.customer_id}
                  onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                >
                  <option value="">-- Chọn khách hàng --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.company_name} ({c.contact_person})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Giá trị dự kiến (VNĐ) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100000"
                    required
                    value={form.expected_value}
                    onChange={(e) => setForm({ ...form, expected_value: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ngày dự kiến chốt</label>
                  <input
                    type="date"
                    value={form.expected_close_date}
                    onChange={(e) => setForm({ ...form, expected_close_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Giai đoạn</label>
                <select
                  value={form.stage}
                  onChange={(e) => setForm({ ...form, stage: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      {STAGE_META[st].label}
                    </option>
                  ))}
                </select>
              </div>
              {form.stage === 'lost' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-rose-700">
                    Lý do thất bại <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.lost_reason}
                    onChange={(e) => setForm({ ...form, lost_reason: e.target.value })}
                    placeholder="VD: Giá cao hơn đối thủ, khách hoãn đầu tư..."
                    className="w-full rounded-lg border border-rose-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
                  />
                </div>
              )}
              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? 'Đang lưu...' : editingOpp ? 'Lưu thay đổi' : 'Tạo cơ hội'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {lostModalOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
            <div className="flex items-center gap-2 rounded-t-2xl border-b border-rose-100 bg-rose-50 px-6 py-4">
              <AlertTriangle className="h-5 w-5 text-rose-600" />
              <h2 className="text-base font-bold text-rose-900">Xác nhận Trượt đơn (Lost)</h2>
            </div>
            <form onSubmit={handleConfirmLost} className="space-y-4 p-6">
              <p className="text-sm text-slate-600">
                Cơ hội <strong>{lostModalOpp.code} — {lostModalOpp.title}</strong> sẽ chuyển sang trạng thái{' '}
                <strong className="text-rose-700">Trượt đơn (Lost)</strong>. Vui lòng ghi rõ lý do thất bại.
              </p>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Lý do thất bại <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={lostReasonInput}
                  onChange={(e) => setLostReasonInput(e.target.value)}
                  placeholder="VD: Khách chọn máy đã qua sử dụng, giá chiết khấu chưa đạt kỳ vọng..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLostModalOpp(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={movingStage}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {movingStage ? 'Đang xử lý...' : 'Xác nhận Trượt đơn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
