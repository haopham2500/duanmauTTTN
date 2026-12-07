import { useEffect, useState } from 'react'
import { Bell, CheckCheck, Play } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { formatDateTime } from '../utils/format'

export default function NotificationsPage() {
  const { hasRole, refreshMe } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)
  const [flash, setFlash] = useState(null)

  const loadNotifications = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/notifications')
      setNotifications(data.data || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotifications()
  }, [])

  const handleMarkRead = async (id) => {
    await api.patch(`/notifications/${id}/read`)
    await Promise.all([loadNotifications(), refreshMe()])
  }

  const handleMarkAllRead = async () => {
    await api.post('/notifications/read-all')
    await Promise.all([loadNotifications(), refreshMe()])
  }

  const handleRunSchedulerNow = async () => {
    setRunning(true)
    setFlash(null)
    try {
      const { data } = await api.post('/scheduler/run-alerts')
      const r = data.data
      setFlash({
        type: 'success',
        text: `Scheduler đã quét xong: gửi ${r.follow_up_reminders_sent} nhắc lịch gọi lại và tự động hết hạn ${r.quotations_expired} báo giá.`,
      })
      await Promise.all([loadNotifications(), refreshMe()])
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Chạy Scheduler thất bại.' })
    } finally {
      setRunning(false)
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

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900">Thông báo & Cảnh báo tự động (Scheduler 08:00)</h2>
          <p className="text-xs text-slate-500">
            Hệ thống tự động quét lịch follow-up trong ngày và báo giá quá hạn mỗi ngày lúc 08:00 sáng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasRole(['admin', 'manager']) && (
            <button
              onClick={handleRunSchedulerNow}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" />
              {running ? 'Đang quét...' : 'Chạy quét cảnh báo ngay'}
            </button>
          )}
          <button
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Đánh dấu tất cả đã đọc
          </button>
        </div>
      </div>

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Đang tải thông báo...</div>
        ) : notifications.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            <Bell className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            Hiện chưa có thông báo nào.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-4 p-4 ${!n.read_at ? 'bg-indigo-50/40' : ''}`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.read_at && <span className="h-2 w-2 rounded-full bg-indigo-600" />}
                  <span className="text-sm font-semibold text-slate-900">{n.data?.title || 'Thông báo hệ thống'}</span>
                </div>
                <p className="text-sm text-slate-600">{n.data?.message}</p>
                <div className="text-xs text-slate-400">{formatDateTime(n.created_at)}</div>
              </div>

              {!n.read_at && (
                <button
                  onClick={() => handleMarkRead(n.id)}
                  className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Đã đọc
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
