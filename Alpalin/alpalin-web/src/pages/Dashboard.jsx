import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';

const API = import.meta.env.VITE_API_URL || '';

export default function Dashboard() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', price: '', category: '', stock: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Filters, sorting, and bulk selection
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [stockFilter, setStockFilter] = useState('all'); // all | ok | low | out
  const [sortBy, setSortBy] = useState('newest'); // newest | name | priceDesc | priceAsc | stockAsc | valueDesc
  const [selectedIds, setSelectedIds] = useState([]);
  const [busyId, setBusyId] = useState(null);

  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  }, [navigate]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [prodRes, statsRes] = await Promise.all([
        axios.get(`${API}/api/products`),
        axios.get(`${API}/api/products/stats`),
      ]);
      setProducts(prodRes.data);
      setStats(statsRes.data);
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
      } else {
        setError(err.response?.data?.message || 'Unable to load products.');
      }
    } finally {
      setLoading(false);
    }
  }, [handleLogout]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const resetForm = () => {
    setForm({ name: '', description: '', price: '', category: '', stock: '' });
    setEditingProduct(null);
    setShowForm(false);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      if (editingProduct) {
        await axios.put(`${API}/api/products/${editingProduct._id}`, form, { headers });
        setNotice(`Updated "${form.name}".`);
      } else {
        await axios.post(`${API}/api/products`, form, { headers });
        setNotice(`Created "${form.name}".`);
      }
      resetForm();
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleEdit = (product) => {
    setForm({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      stock: product.stock,
    });
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await axios.delete(`${API}/api/products/${id}`, { headers });
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      setNotice('Product deleted.');
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleAdjustStock = async (product, delta) => {
    try {
      setBusyId(product._id);
      setError('');
      await axios.patch(`${API}/api/products/${product._id}/stock`, { delta });
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update stock.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedDemo = async () => {
    try {
      await axios.post(`${API}/api/products/seed`);
      setNotice('Loaded demo inventory products.');
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Seed failed');
    }
  };

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [products]);

  const categoryBreakdown = useMemo(() => {
    const map = {};
    for (const p of products) {
      const cat = p.category || 'Uncategorized';
      if (!map[cat]) map[cat] = { category: cat, count: 0, stock: 0, value: 0 };
      map[cat].count += 1;
      map[cat].stock += Number(p.stock) || 0;
      map[cat].value += (Number(p.price) || 0) * (Number(p.stock) || 0);
    }
    return Object.values(map).sort((a, b) => b.value - a.value);
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const list = products.filter((p) => {
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q));
      const matchCat = selectedCategory === 'All' || p.category === selectedCategory;
      const stock = Number(p.stock) || 0;
      const matchStock =
        stockFilter === 'all' ||
        (stockFilter === 'ok' && stock > 5) ||
        (stockFilter === 'low' && stock > 0 && stock <= 5) ||
        (stockFilter === 'out' && stock <= 0);
      return matchQuery && matchCat && matchStock;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'priceDesc') return (b.price || 0) - (a.price || 0);
      if (sortBy === 'priceAsc') return (a.price || 0) - (b.price || 0);
      if (sortBy === 'stockAsc') return (a.stock || 0) - (b.stock || 0);
      if (sortBy === 'valueDesc') return (b.price * b.stock || 0) - (a.price * a.stock || 0);
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [products, search, selectedCategory, stockFilter, sortBy]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filtered.length && filtered.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((p) => p._id));
    }
  };

  const handleBulkRestock = async (delta = 10) => {
    if (selectedIds.length === 0) return;
    try {
      await Promise.all(
        selectedIds.map((id) => axios.patch(`${API}/api/products/${id}/stock`, { delta }))
      );
      setNotice(`Added +${delta} stock to ${selectedIds.length} products.`);
      setSelectedIds([]);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Bulk restock failed.');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected products?`)) return;
    try {
      await Promise.all(
        selectedIds.map((id) => axios.delete(`${API}/api/products/${id}`, { headers }))
      );
      setNotice(`Deleted ${selectedIds.length} products.`);
      setSelectedIds([]);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Bulk delete failed.');
    }
  };

  const handleExportCsv = () => {
    const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Name', 'Category', 'Price', 'Stock', 'Value', 'Description'].map(escape).join(','),
      ...filtered.map((p) =>
        [
          p.name,
          p.category,
          (Number(p.price) || 0).toFixed(2),
          Number(p.stock) || 0,
          ((Number(p.price) || 0) * (Number(p.stock) || 0)).toFixed(2),
          p.description,
        ]
          .map(escape)
          .join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `alpalin-inventory-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    setNotice(`Exported ${filtered.length} products to CSV.`);
  };

  return (
    <div className="dashboard">
      <Navbar subtitle="Inventory Manager" />

      <main className="dash-main">
        {/* Stats Cards */}
        {stats && (
          <section className="stats-grid">
            <div className="stat-card stat-blue">
              <div className="stat-icon">📦</div>
              <div className="stat-info">
                <span className="stat-value">{stats.totalProducts}</span>
                <span className="stat-label">Products</span>
              </div>
            </div>
            <div className="stat-card stat-green">
              <div className="stat-icon">🏷️</div>
              <div className="stat-info">
                <span className="stat-value">{stats.categoriesCount}</span>
                <span className="stat-label">Categories</span>
              </div>
            </div>
            <div className="stat-card stat-purple">
              <div className="stat-icon">📊</div>
              <div className="stat-info">
                <span className="stat-value">{stats.totalStock}</span>
                <span className="stat-label">Total Stock</span>
              </div>
            </div>
            <div className="stat-card stat-gold">
              <div className="stat-icon">💰</div>
              <div className="stat-info">
                <span className="stat-value">${stats.inventoryValue?.toLocaleString()}</span>
                <span className="stat-label">Inventory Value</span>
              </div>
            </div>
            {stats.lowStockCount > 0 && (
              <div className="stat-card stat-orange">
                <div className="stat-icon">⚠️</div>
                <div className="stat-info">
                  <span className="stat-value">{stats.lowStockCount}</span>
                  <span className="stat-label">Low Stock</span>
                </div>
              </div>
            )}
            {stats.outOfStockCount > 0 && (
              <div className="stat-card stat-red">
                <div className="stat-icon">🚫</div>
                <div className="stat-info">
                  <span className="stat-value">{stats.outOfStockCount}</span>
                  <span className="stat-label">Out of Stock</span>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Category Valuation Strip */}
        {categoryBreakdown.length > 0 && (
          <section className="category-strip">
            {categoryBreakdown.slice(0, 5).map((cat) => {
              const totalVal = stats?.inventoryValue || 1;
              const pct = Math.min(100, Math.round((cat.value / totalVal) * 100));
              return (
                <div
                  key={cat.category}
                  className={`category-chip-card ${
                    selectedCategory === cat.category ? 'category-chip-active' : ''
                  }`}
                  onClick={() =>
                    setSelectedCategory((prev) => (prev === cat.category ? 'All' : cat.category))
                  }
                >
                  <div className="category-chip-top">
                    <strong>{cat.category}</strong>
                    <span>${cat.value.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                  </div>
                  <div className="apk-progress-track">
                    <div className="apk-progress-bar" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="apk-muted">
                    {cat.count} items • {cat.stock} units ({pct}%)
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Toolbar */}
        <section className="toolbar">
          <input
            className="search-input"
            type="text"
            placeholder="🔍 Search products, descriptions, or categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="filter-select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
          <select
            className="filter-select"
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
          >
            <option value="all">All Stock</option>
            <option value="ok">In Stock (&gt; 5)</option>
            <option value="low">Low Stock (1–5)</option>
            <option value="out">Out of Stock (0)</option>
          </select>
          <select
            className="filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Sort: Newest</option>
            <option value="name">Sort: Name (A–Z)</option>
            <option value="priceDesc">Sort: Price High–Low</option>
            <option value="priceAsc">Sort: Price Low–High</option>
            <option value="stockAsc">Sort: Lowest Stock</option>
            <option value="valueDesc">Sort: Highest Value</option>
          </select>
          <div className="toolbar-actions">
            {filtered.length > 0 && (
              <button className="btn btn-secondary" onClick={handleExportCsv}>
                ⬇ Export CSV
              </button>
            )}
            <button
              className="btn btn-primary"
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
            >
              + Add Product
            </button>
            {products.length === 0 && (
              <button className="btn btn-secondary" onClick={handleSeedDemo}>
                Load Demo Data
              </button>
            )}
          </div>
        </section>

        {selectedIds.length > 0 && (
          <section className="bulk-bar">
            <span>{selectedIds.length} selected</span>
            <div className="toolbar-actions">
              <button className="btn btn-sm btn-secondary" onClick={() => handleBulkRestock(10)}>
                +10 Stock
              </button>
              <button className="btn btn-sm btn-delete" onClick={handleBulkDelete}>
                🗑️ Delete Selected
              </button>
              <button className="btn btn-sm btn-ghost" onClick={() => setSelectedIds([])}>
                Clear
              </button>
            </div>
          </section>
        )}

        {error && <div className="alert alert-error">{error}</div>}
        {notice && <div className="alert alert-success">{notice}</div>}

        {/* Add/Edit Form */}
        {showForm && (
          <section className="form-card">
            <div className="form-header">
              <h3>{editingProduct ? 'Edit Product' : 'New Product'}</h3>
              <button className="btn btn-ghost" onClick={resetForm}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit} className="product-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Name</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  rows="2"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={resetForm}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingProduct ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Products Table */}
        <section className="table-card">
          {loading ? (
            <div className="loading">Loading products...</div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <p>No products found.</p>
              {products.length === 0 && (
                <p className="empty-hint">
                  Click &quot;Load Demo Data&quot; or &quot;Add Product&quot; to get started.
                </p>
              )}
            </div>
          ) : (
            <table className="products-table">
              <thead>
                <tr>
                  <th style={{ width: '38px' }}>
                    <input
                      type="checkbox"
                      checked={selectedIds.length === filtered.length && filtered.length > 0}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr
                    key={product._id}
                    className={
                      product.stock <= 0 ? 'out-of-stock' : product.stock <= 5 ? 'low-stock' : ''
                    }
                  >
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(product._id)}
                        onChange={() => toggleSelect(product._id)}
                      />
                    </td>
                    <td>
                      <div className="product-name">{product.name}</div>
                      <div className="product-desc">{product.description}</div>
                    </td>
                    <td>
                      <span className="category-badge">{product.category}</span>
                    </td>
                    <td className="price">${product.price?.toFixed(2)}</td>
                    <td>
                      <div className="stock-control">
                        <button
                          type="button"
                          className="btn-stock-step"
                          disabled={busyId === product._id || product.stock <= 0}
                          onClick={() => handleAdjustStock(product, -1)}
                          title="Decrease stock by 1"
                        >
                          −
                        </button>
                        <span
                          className={`stock-badge ${
                            product.stock <= 0
                              ? 'stock-out'
                              : product.stock <= 5
                                ? 'stock-low'
                                : 'stock-ok'
                          }`}
                        >
                          {product.stock}
                        </span>
                        <button
                          type="button"
                          className="btn-stock-step"
                          disabled={busyId === product._id}
                          onClick={() => handleAdjustStock(product, 1)}
                          title="Increase stock by 1"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="actions-cell">
                      <button className="btn btn-sm btn-edit" onClick={() => handleEdit(product)}>
                        ✏️
                      </button>
                      <button
                        className="btn btn-sm btn-delete"
                        onClick={() => handleDelete(product._id)}
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </main>
    </div>
  );
}
