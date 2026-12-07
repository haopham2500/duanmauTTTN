import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, Save } from 'lucide-react'
import api from '../services/api'

export default function ProductFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()

  const [form, setForm] = useState({
    sku: '',
    name: '',
    brand: 'Juki',
    category: 'machine',
    list_price: '',
    floor_price: '',
    warranty_months: 12,
    is_active: true,
  })
  const [specs, setSpecs] = useState([{ key: 'toc_do_toi_da', value: '' }])
  const [brands, setBrands] = useState([])
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/brands', { params: { is_active: true, per_page: 100 } }).then(({ data }) => {
      setBrands(data.data || [])
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (!isEdit) return
    api
      .get(`/products/${id}`)
      .then(({ data }) => {
        const p = data.data
        setForm({
          sku: p.sku,
          name: p.name,
          brand: p.brand,
          category: p.category,
          list_price: Number(p.list_price),
          floor_price: Number(p.floor_price),
          warranty_months: p.warranty_months,
          is_active: !!p.is_active,
        })
        const specEntries = Object.entries(p.specifications || {}).map(([key, value]) => ({ key, value: String(value) }))
        setSpecs(specEntries.length > 0 ? specEntries : [{ key: '', value: '' }])
      })
      .catch(() => setError('Không tìm thấy sản phẩm.'))
      .finally(() => setLoading(false))
  }, [id, isEdit])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (Number(form.floor_price) > Number(form.list_price)) {
      setError('Giá sàn tối thiểu không được lớn hơn giá niêm yết.')
      return
    }

    const specifications = {}
    specs.forEach((s) => {
      if (s.key.trim()) specifications[s.key.trim()] = s.value.trim()
    })

    setSaving(true)
    try {
      const payload = {
        ...form,
        list_price: Number(form.list_price),
        floor_price: Number(form.floor_price),
        warranty_months: Number(form.warranty_months),
        specifications,
      }
      if (isEdit) {
        await api.put(`/products/${id}`, payload)
      } else {
        await api.post('/products', payload)
      }
      navigate('/products')
    } catch (err) {
      setError(err.response?.data?.message || 'Lưu sản phẩm thất bại.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="p-6 text-sm text-slate-500">Đang tải thông tin sản phẩm...</div>
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <Link
          to="/products"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh mục sản phẩm
        </Link>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">
          {isEdit ? 'Chỉnh sửa sản phẩm & chính sách giá' : 'Thêm sản phẩm mới'}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Thiết lập giá niêm yết và giá sàn để hệ thống tự động kiểm soát chiết khấu của Sales.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Mã SKU *</label>
              <input
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="VD: JUKI-DDL-8700"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Thương hiệu *</label>
              <select
                required
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="">-- Chọn thương hiệu --</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.name}>{b.name}</option>
                ))}
                {form.brand && !brands.some((b) => b.name === form.brand) && (
                  <option value={form.brand}>{form.brand}</option>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Tên sản phẩm *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="VD: Máy may 1 kim điện tử Juki DDL-9000C"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Phân loại *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="machine">Máy công nghiệp (machine)</option>
                <option value="spare_part">Phụ tùng thay thế (spare_part)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Thời gian bảo hành (tháng) *</label>
              <input
                type="number"
                min="0"
                required
                value={form.warranty_months}
                onChange={(e) => setForm({ ...form, warranty_months: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Giá niêm yết (VNĐ) *</label>
              <input
                type="number"
                min="0"
                step="1000"
                required
                value={form.list_price}
                onChange={(e) => setForm({ ...form, list_price: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Giá sàn tối thiểu (VNĐ) *</label>
              <input
                type="number"
                min="0"
                step="1000"
                required
                value={form.floor_price}
                onChange={(e) => setForm({ ...form, floor_price: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Dynamic Specifications JSON */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-600">Thông số kỹ thuật (JSON)</span>
              <button
                type="button"
                onClick={() => setSpecs([...specs, { key: '', value: '' }])}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm thông số
              </button>
            </div>
            <div className="space-y-2">
              {specs.map((spec, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    value={spec.key}
                    onChange={(e) => {
                      const next = [...specs]
                      next[idx].key = e.target.value
                      setSpecs(next)
                    }}
                    placeholder="Tên thông số (vd: cong_suat)"
                    className="w-1/2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
                  />
                  <input
                    value={spec.value}
                    onChange={(e) => {
                      const next = [...specs]
                      next[idx].value = e.target.value
                      setSpecs(next)
                    }}
                    placeholder="Giá trị (vd: 550W)"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setSpecs(specs.filter((_, i) => i !== idx))}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Đang kinh doanh (hiển thị trong danh sách lập báo giá)
          </label>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <Link
              to="/products"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Đang lưu...' : isEdit ? 'Cập nhật sản phẩm' : 'Lưu sản phẩm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
