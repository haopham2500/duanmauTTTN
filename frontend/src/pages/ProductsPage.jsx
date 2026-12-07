import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Wrench, Cpu } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { formatCurrency } from '../utils/format'

export default function ProductsPage() {
  const { hasRole } = useAuth()
  const isAdmin = hasRole('admin')

  const [products, setProducts] = useState([])
  const [brands, setBrands] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [brandFilter, setBrandFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [flash, setFlash] = useState(null)

  const loadProducts = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/products', {
        params: {
          search,
          brand: brandFilter,
          category: categoryFilter,
          per_page: 50,
        },
      })
      setProducts(data.products?.data || [])
      setBrands(data.brands || [])
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể tải danh mục sản phẩm.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProducts()
  }, [brandFilter, categoryFilter])

  const handleDelete = async (product) => {
    if (!window.confirm(`Bạn có chắc muốn xóa sản phẩm "${product.name}"?`)) return
    try {
      await api.delete(`/products/${product.id}`)
      setFlash({ type: 'success', text: `Đã xóa sản phẩm ${product.sku}.` })
      loadProducts()
    } catch (err) {
      setFlash({ type: 'error', text: err.response?.data?.message || 'Không thể xóa sản phẩm.' })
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
              loadProducts()
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm SKU, tên máy, hãng..."
              className="w-64 rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </form>

          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="">Tất cả thương hiệu</option>
            {brands.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="">Tất cả danh mục</option>
            <option value="machine">Máy công nghiệp</option>
            <option value="spare_part">Phụ tùng</option>
          </select>
        </div>

        {isAdmin && (
          <Link
            to="/products/create"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Thêm sản phẩm mới
          </Link>
        )}
      </div>

      {/* Product Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">SKU & Tên sản phẩm</th>
              <th className="px-4 py-3">Thương hiệu / Loại</th>
              <th className="px-4 py-3 text-right">Giá niêm yết</th>
              <th className="px-4 py-3 text-right">Giá sàn tối thiểu</th>
              <th className="px-4 py-3 text-center">Bảo hành</th>
              <th className="px-4 py-3 text-center">Trạng thái</th>
              {isAdmin && <th className="px-4 py-3 text-right">Thao tác</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={isAdmin ? 7 : 6} className="px-4 py-8 text-center text-slate-500">
                  Đang tải danh mục sản phẩm...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={isAdmin ? 7 : 6} className="px-4 py-8 text-center text-slate-500">
                  Chưa có sản phẩm phù hợp.
                </td>
              </tr>
            ) : (
              products.map((p) => {
                const marginPercent =
                  Number(p.list_price) > 0
                    ? (((Number(p.list_price) - Number(p.floor_price)) / Number(p.list_price)) * 100).toFixed(1)
                    : 0
                return (
                  <tr key={p.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-semibold text-indigo-600">{p.sku}</div>
                      <div className="font-medium text-slate-900">{p.name}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{p.brand}</div>
                      <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
                        {p.category === 'machine' ? (
                          <>
                            <Cpu className="h-3.5 w-3.5 text-indigo-500" /> Máy công nghiệp
                          </>
                        ) : (
                          <>
                            <Wrench className="h-3.5 w-3.5 text-amber-500" /> Phụ tùng
                          </>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency(p.list_price)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="font-semibold text-amber-700">{formatCurrency(p.floor_price)}</div>
                      <div className="text-[11px] text-slate-400">Biên giảm tối đa {marginPercent}%</div>
                    </td>
                    <td className="px-4 py-3 text-center text-slate-700">{p.warranty_months} tháng</td>
                    <td className="px-4 py-3 text-center">
                      {p.is_active ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          Đang bán
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                          Ngừng bán
                        </span>
                      )}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/products/${p.id}/edit`}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-600"
                            title="Sửa sản phẩm"
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
                          <button
                            onClick={() => handleDelete(p)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                            title="Xóa sản phẩm"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
