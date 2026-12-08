export function formatCurrency(value) {
  const num = Number(value || 0)
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num)
}

export function formatNumber(value) {
  return new Intl.NumberFormat('vi-VN').format(Number(value || 0))
}

export function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('vi-VN')
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const STAGE_META = {
  lead: { label: 'Tiềm năng (Lead)', badge: 'bg-slate-100 text-slate-700', border: 'border-slate-300' },
  survey: { label: 'Khảo sát xưởng', badge: 'bg-sky-100 text-sky-700', border: 'border-sky-300' },
  quoted: { label: 'Đã báo giá', badge: 'bg-indigo-100 text-indigo-700', border: 'border-indigo-300' },
  negotiation: { label: 'Thương lượng', badge: 'bg-amber-100 text-amber-800', border: 'border-amber-300' },
  won: { label: 'Chốt thành công', badge: 'bg-emerald-100 text-emerald-700', border: 'border-emerald-300' },
  lost: { label: 'Trượt đơn (Lost)', badge: 'bg-rose-100 text-rose-700', border: 'border-rose-300' },
}

export const QUOTATION_STATUS_META = {
  draft: { label: 'Bản nháp', badge: 'bg-slate-100 text-slate-700' },
  pending_approval: { label: 'Chờ duyệt chiết khấu', badge: 'bg-amber-100 text-amber-800' },
  approved: { label: 'Đã phê duyệt', badge: 'bg-emerald-100 text-emerald-700' },
  rejected: { label: 'Đã từ chối', badge: 'bg-rose-100 text-rose-700' },
  sent: { label: 'Đã gửi khách', badge: 'bg-sky-100 text-sky-700' },
  accepted: { label: 'Khách đã chốt', badge: 'bg-indigo-100 text-indigo-700' },
  expired: { label: 'Hết hạn', badge: 'bg-zinc-200 text-zinc-700' },
}

export const CUSTOMER_TYPE_META = {
  new: { label: 'Khách mới', badge: 'bg-sky-100 text-sky-700' },
  potential: { label: 'Tiềm năng', badge: 'bg-amber-100 text-amber-800' },
  loyal: { label: 'Thân thiết', badge: 'bg-emerald-100 text-emerald-700' },
}

export const ACTIVITY_TYPE_META = {
  call: { label: 'Gọi điện', badge: 'bg-sky-100 text-sky-700' },
  zalo: { label: 'Nhắn Zalo', badge: 'bg-blue-100 text-blue-700' },
  meeting: { label: 'Gặp trực tiếp', badge: 'bg-indigo-100 text-indigo-700' },
  email: { label: 'Gửi Email', badge: 'bg-violet-100 text-violet-700' },
  site_survey: { label: 'Khảo sát xưởng', badge: 'bg-emerald-100 text-emerald-700' },
}

export const ORDER_STATUS_META = {
  confirmed: { label: 'Đã xác nhận', badge: 'bg-sky-100 text-sky-700' },
  delivering: { label: 'Đang giao hàng', badge: 'bg-amber-100 text-amber-800' },
  completed: { label: 'Hoàn thành', badge: 'bg-emerald-100 text-emerald-700' },
  cancelled: { label: 'Đã hủy', badge: 'bg-rose-100 text-rose-700' },
}
