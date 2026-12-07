import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, KanbanSquare, Search, Table2, X } from 'lucide-react'
import api from '../services/api'
import { formatCurrency, formatDate, STAGE_META } from '../utils/format'

const STAGES = ['lead', 'survey', 'quoted', 'negotiation', 'won', 'lost']
const INITIAL_KANBAN_LIMIT = 5

export default function TeamPipelinePage() {
  const [opportunities, setOpportunities] = useState([])
  const [summary, setSummary] = useState({ total_opportunities: 0, open_value: 0, won_value: 0, by_stage: {} })
  const [salesList, setSalesList] = useState([])
  const [loading, setLoading] = useState(true)

  const [salesFilter, setSalesFilter] = useState('')
  const [stageFilter, setStageFilter] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [viewMode, setViewMode] = useState('kanban')
  const [expandedStages, setExpandedStages] = useState({})

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  const loadPipeline = async () => {
    setLoading(true)
    try {
      const [pipeRes, salesRes] = await Promise.all([
        api.get('/team-pipeline', {
          params: {
            assigned_to: salesFilter,
            stage: stageFilter,
            search: debouncedSearch,
          },
        }),
        api.get('/sales-staff'),
      ])
      setOpportunities(pipeRes.data.opportunities || [])
      setSummary(pipeRes.data.summary || { total_opportunities: 0, open_value: 0, won_value: 0, by_stage: {} })
      setSalesList(salesRes.data.data || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPipeline()
  }, [salesFilter, stageFilter, debouncedSearch])

  const visibleStages = stageFilter ? [stageFilter] : STAGES

  const toggleExpandStage = (stage) => {
    setExpandedStages((prev) => ({ ...prev, [stage]: !prev[stage] }))
  }

  return (
    <div className="space-y-5">
      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Tổng số cơ hội bán hàng</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{summary.total_opportunities}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Giá trị Pipeline đang mở</div>
          <div className="mt-1 text-2xl font-bold text-indigo-700">{formatCurrency(summary.open_value)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Giá trị đã chốt thành công (Won)</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{formatCurrency(summary.won_value)}</div>
        </div>
      </div>

      {/* Filters & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setDebouncedSearch(search.trim())
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã OPP, tiêu đề, xưởng may, tên Sales..."
              className="w-72 rounded-lg border border-slate-300 py-2 pl-9 pr-8 text-sm outline-none focus:border-indigo-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                title="Xóa tìm kiếm"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </form>

          <select
            value={salesFilter}
            onChange={(e) => setSalesFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="">Toàn đội Sales</option>
            {salesList.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="">Tất cả trạng thái</option>
            {STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {STAGE_META[stage].label}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
              viewMode === 'kanban' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <KanbanSquare className="h-4 w-4" /> Kanban
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
              viewMode === 'table' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Table2 className="h-4 w-4" /> Dạng bảng
          </button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Đang tải Pipeline toàn đội...
        </div>
      ) : viewMode === 'kanban' ? (
        /* Optimized Kanban View: bounded column height + internal scroll + show-more toggle */
        <div
          className={
            stageFilter
              ? 'space-y-3'
              : 'grid items-start gap-4 overflow-x-auto pb-2 md:grid-cols-2 xl:grid-cols-6'
          }
        >
          {visibleStages.map((stage) => {
            const meta = STAGE_META[stage]
            const stageItems = opportunities.filter((o) => o.stage === stage)
            const stageTotal = summary.by_stage?.[stage]?.total_value || 0
            const isExpanded = !!expandedStages[stage] || Boolean(stageFilter)
            const displayedItems = isExpanded ? stageItems : stageItems.slice(0, INITIAL_KANBAN_LIMIT)
            const hiddenCount = stageItems.length - displayedItems.length

            return (
              <div
                key={stage}
                className="flex min-w-[230px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100/70"
              >
                {/* Sticky Column Header */}
                <div className={`border-b border-slate-200 border-t-4 ${meta.border} bg-white p-3`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">{meta.label}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                      {stageItems.length}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-indigo-600">{formatCurrency(stageTotal)}</div>
                </div>

                {/* Scrollable Cards Area */}
                <div
                  className={
                    stageFilter
                      ? 'grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                      : 'max-h-[520px] space-y-2.5 overflow-y-auto p-2.5'
                  }
                >
                  {stageItems.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-400">
                      Trống
                    </div>
                  ) : (
                    displayedItems.map((opp) => (
                      <div key={opp.id} className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs transition hover:border-indigo-300">
                        <div className="font-mono text-[11px] font-semibold text-indigo-600">{opp.code}</div>
                        <div className="mt-0.5 line-clamp-2 text-xs font-semibold text-slate-900">{opp.title}</div>
                        <div className="mt-1 truncate text-[11px] text-slate-500" title={opp.customer?.company_name}>
                          {opp.customer?.company_name}
                        </div>
                        <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
                          <span className="text-xs font-bold text-slate-900">{formatCurrency(opp.expected_value)}</span>
                          <span className="truncate pl-2 text-[11px] font-medium text-slate-500" title={opp.assigned_sales?.name}>
                            {opp.assigned_sales?.name?.split(' ').slice(-2).join(' ')}
                          </span>
                        </div>
                        {opp.stage === 'lost' && opp.lost_reason && (
                          <div className="mt-2 rounded bg-rose-50 px-2 py-1 text-[11px] text-rose-700">
                            Lý do: {opp.lost_reason}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Expand / Collapse footer for long columns */}
                {!stageFilter && stageItems.length > INITIAL_KANBAN_LIMIT && (
                  <button
                    type="button"
                    onClick={() => toggleExpandStage(stage)}
                    className="flex items-center justify-center gap-1 border-t border-slate-200 bg-white py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" /> Thu gọn
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" /> Xem thêm (+{hiddenCount} cơ hội)
                      </>
                    )}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        /* Table View */
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã & Cơ hội</th>
                <th className="px-4 py-3">Xưởng may / Khách hàng</th>
                <th className="px-4 py-3">Sales phụ trách</th>
                <th className="px-4 py-3">Giai đoạn</th>
                <th className="px-4 py-3 text-right">Giá trị dự kiến</th>
                <th className="px-4 py-3">Dự kiến chốt / Lý do trượt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {opportunities.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Không tìm thấy cơ hội nào phù hợp.
                  </td>
                </tr>
              ) : (
                opportunities.map((opp) => {
                  const meta = STAGE_META[opp.stage] || STAGE_META.lead
                  return (
                    <tr key={opp.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-semibold text-indigo-600">{opp.code}</div>
                        <div className="font-medium text-slate-900">{opp.title}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{opp.customer?.company_name}</td>
                      <td className="px-4 py-3 text-slate-700">{opp.assigned_sales?.name}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatCurrency(opp.expected_value)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {opp.stage === 'lost' ? (
                          <span className="text-rose-700">{opp.lost_reason || 'Không ghi lý do'}</span>
                        ) : (
                          formatDate(opp.expected_close_date)
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
