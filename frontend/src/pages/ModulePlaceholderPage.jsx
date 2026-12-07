import { useAuth } from '../context/AuthContext'

export default function ModulePlaceholderPage({ title, description, step }) {
  const { user } = useAuth()

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {step}
            </span>
            <h2 className="mt-2 text-xl font-bold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{description}</p>
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
          Đang đăng nhập với tài khoản <strong className="text-slate-900">{user?.name}</strong> (Vai trò:{' '}
          <code className="rounded bg-slate-200 px-1.5 py-0.5 text-xs font-semibold text-slate-800">
            {user?.roles?.join(', ')}
          </code>
          , Hạn mức chiết khấu tối đa: <strong>{user?.max_discount_percent}%</strong>).
        </div>
      </div>
    </div>
  )
}
