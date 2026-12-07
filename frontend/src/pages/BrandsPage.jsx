import { useEffect, useState } from 'react'
import { Plus, Search, Pencil, Trash2, X, Award } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function BrandsPage() {
  const { hasRole } = useAuth()
  const isAdmin = hasRole('admin')

  const [brands, setBrands] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('')
  const [flash, setFlash] = useState(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingBrand, setEditingBrand] = useState(null)
  const [form, setForm] = useState({
    name: '',
    origin_country: '',
    description: '',
    is_active: true,
  })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const loadBrands = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/brands', {
        params: { search, is_active: activeFilter, per_page: 50 },
      })
      setBrands(data.data || [])
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể tải danh mục thương hiệu.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBrands()
  }, [activeFilter])

  const openCreateModal = () => {
    setEditingBrand(null)
    setForm({ name: '', origin_country: '', description: '', is_active: true })
    setFormError('')
    setModalOpen(true)
  }

  const openEditModal = (brand) => {
    setEditingBrand(brand)
    setForm({
      name: brand.name,
      origin_country: brand.origin_country || '',
      description: brand.description || '',
      is_active: !!brand.is_active,
    })
    setFormError('')
    setModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      if (editingBrand) {
        await api.put(`/brands/${editingBrand.id}`, form)
        setFlash({ type: 'success', text: `Đã cập nhật thương hiệu "${form.name}".` })
      } else {
        await api.post('/brands', form)
        setFlash({ type: 'success', text: `Đã thêm thương hiệu "${form.name}" thành công.` })
      }
      setModalOpen(false)
      loadBrands()
    } catch (err) {
      setFormError(err.response?.data?.message || 'Lưu thương hiệu thất bại.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (brand) => {
    if (!window.confirm(`Bạn có chắc muốn xóa thương hiệu "${brand.name}"?`)) return
    try {
      await api.delete(`/brands/${brand.id}`)
      setFlash({ type: 'success', text: `Đã xóa thương hiệu "${brand.name}".` })
      loadBrands()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể xóa thương hiệu.' })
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

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              loadBrands()
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên thương hiệu, xuất xứ..."
              className="w-64 rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </form>

          <select
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="true">Đang hợp tác</option>
            <option value="false">Ngừng hợp tác</option>
          </select>
        </div>

        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Thêm thương hiệu
          </button>
        )}
      </div>

      {/* Brands Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Thương hiệu</th>
              <th className="px-4 py-3">Xuất xứ</th>
              <th className="px-4 py-3">Mô tả</th>
              <th className="px-4 py-3 text-center">Số sản phẩm</th>
              <th className="px-4 py-3 text-center">Trạng thái</th>
              {isAdmin && <th className="px-4 py-3 text-right">Thao tác</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={isAdmin ? 6 : 5} className="px-4 py-8 text-center text-slate-500">
                  Đang tải danh mục thương hiệu...
                </td>
              </tr>
            ) : brands.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 6 : 5} className="px-4 py-8 text-center text-slate-500">
                  Không tìm thấy thương hiệu nào.
                </td>
              </tr>
            ) : (
              brands.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-indigo-500" />
                      <span className="font-semibold text-slate-900">{b.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{b.origin_country || '—'}</td>
                  <td className="max-w-md px-4 py-3 text-xs text-slate-600">{b.description || '—'}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {b.products_count ?? 0} SP
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {b.is_active ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                        Đang hợp tác
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        Ngừng hợp tác
                      </span>
                    )}
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openEditModal(b)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-600"
                          title="Chỉnh sửa"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(b)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                          title="Xóa thương hiệu"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Brand Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingBrand ? 'Cập nhật thương hiệu' : 'Thêm thương hiệu mới'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Tên thương hiệu *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="VD: Juki, Jack, Siruba, Brother..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Quốc gia / Xuất xứ</label>
                <input
                  value={form.origin_country}
                  onChange={(e) => setForm({ ...form, origin_country: e.target.value })}
                  placeholder="VD: Nhật Bản, Đài Loan, Trung Quốc..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Mô tả</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Ghi chú thế mạnh dòng máy, chính sách bảo hành hãng..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Đang hợp tác phân phối
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? 'Đang lưu...' : editingBrand ? 'Lưu thay đổi' : 'Thêm thương hiệu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
