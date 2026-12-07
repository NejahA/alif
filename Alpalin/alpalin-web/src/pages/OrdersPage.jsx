import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';

const DEFAULT_LOCAL_API = import.meta.env.VITE_APK_API_URL || 'http://localhost:5000';
const PRODUCTS_API = import.meta.env.VITE_API_URL || '';
const STATUSES = ['pending', 'paid', 'shipped', 'cancelled'];

export default function OrdersPage() {
  const [apiBase] = useState(
    () => localStorage.getItem('apkApiUrl') || DEFAULT_LOCAL_API
  );
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [orderStatus, setOrderStatus] = useState('pending');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([{ name: '', price: '', qty: 1, productId: '' }]);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [ordRes, actRes] = await Promise.all([
        axios.get(`${apiBase}/api/orders`, {
          params: {
            status: statusFilter !== 'all' ? statusFilter : undefined,
            search: search || undefined,
          },
        }),
        axios.get(`${apiBase}/api/orders/activity`),
      ]);
      setOrders(ordRes.data.orders || []);
      setStats(ordRes.data.stats || null);
      setActivities(actRes.data.activities || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          `Could not connect to local server at ${apiBase}.`
      );
    } finally {
      setLoading(false);
    }
  }, [apiBase, statusFilter, search]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    axios
      .get(`${PRODUCTS_API}/api/products`, { timeout: 3500 })
      .then((res) => {
        if (Array.isArray(res.data)) setProducts(res.data);
      })
      .catch(() => {
        // Optional cloud products list; manual items always work offline
      });
  }, []);

  const addItemRow = () => {
    setItems((prev) => [...prev, { name: '', price: '', qty: 1, productId: '' }]);
  };

  const removeItemRow = (index) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const updateItemRow = (index, field, value) => {
    setItems((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        if (field === 'productId') {
          const picked = products.find((p) => p._id === value);
          if (picked) {
            return {
              ...row,
              productId: picked._id,
              name: picked.name,
              price: String(picked.price),
            };
          }
        }
        return { ...row, [field]: value };
      })
    );
  };

  const draftTotal = items.reduce(
    (sum, row) => sum + (Number(row.price) || 0) * Math.max(1, Number(row.qty) || 1),
    0
  );

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    const validItems = items
      .filter((r) => r.name.trim())
      .map((r) => ({
        productId: r.productId || null,
        name: r.name.trim(),
        price: Number(r.price) || 0,
        qty: Math.max(1, Number(r.qty) || 1),
      }));

    if (validItems.length === 0) {
      setError('Add at least one item with a name.');
      return;
    }

    try {
      const res = await axios.post(`${apiBase}/api/orders`, {
        customerName,
        customerEmail,
        status: orderStatus,
        notes,
        items: validItems,
      });
      setNotice(`Created order ${res.data.orderNumber} ($${res.data.total.toFixed(2)}).`);
      setCustomerName('');
      setCustomerEmail('');
      setOrderStatus('pending');
      setNotes('');
      setItems([{ name: '', price: '', qty: 1, productId: '' }]);
      setShowForm(false);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create order.');
    }
  };

  const handleStatusChange = async (order, nextStatus) => {
    try {
      await axios.patch(`${apiBase}/api/orders/${order.id}`, { status: nextStatus });
      setNotice(`Order ${order.orderNumber} updated to ${nextStatus.toUpperCase()}.`);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update order status.');
    }
  };

  const handleDeleteOrder = async (order) => {
    if (!window.confirm(`Delete order ${order.orderNumber}?`)) return;
    try {
      await axios.delete(`${apiBase}/api/orders/${order.id}`);
      setNotice(`Deleted order ${order.orderNumber}.`);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete order.');
    }
  };

  const handleDownloadInvoice = (order) => {
    const blob = new Blob([JSON.stringify(order, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${order.orderNumber}.json`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleClearActivity = async () => {
    try {
      await axios.post(`${apiBase}/api/orders/activity/clear`);
      setActivities([]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to clear activity.');
    }
  };

  return (
    <div className="dashboard">
      <Navbar subtitle="Orders & Invoices" />

      <main className="dash-main">
        {stats && (
          <section className="stats-grid">
            <div className="stat-card stat-blue">
              <div className="stat-icon">🧾</div>
              <div className="stat-info">
                <span className="stat-value">{stats.totalOrders}</span>
                <span className="stat-label">Total Orders</span>
              </div>
            </div>
            <div className="stat-card stat-gold">
              <div className="stat-icon">💵</div>
              <div className="stat-info">
                <span className="stat-value">${stats.totalRevenue?.toLocaleString()}</span>
                <span className="stat-label">Revenue</span>
              </div>
            </div>
            <div className="stat-card stat-orange">
              <div className="stat-icon">⏳</div>
              <div className="stat-info">
                <span className="stat-value">{stats.pendingCount}</span>
                <span className="stat-label">Pending</span>
              </div>
            </div>
            <div className="stat-card stat-green">
              <div className="stat-icon">✅</div>
              <div className="stat-info">
                <span className="stat-value">{stats.paidCount}</span>
                <span className="stat-label">Paid</span>
              </div>
            </div>
            <div className="stat-card stat-purple">
              <div className="stat-icon">🚚</div>
              <div className="stat-info">
                <span className="stat-value">{stats.shippedCount}</span>
                <span className="stat-label">Shipped</span>
              </div>
            </div>
          </section>
        )}

        <section className="toolbar">
          <input
            className="search-input"
            type="text"
            placeholder="🔍 Search orders by ID, customer name, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="toolbar-actions apk-channel-filters">
            {['all', ...STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setStatusFilter(st)}
              >
                {st.toUpperCase()}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowForm((v) => !v)}
            >
              {showForm ? 'Close Form' : '+ New Order'}
            </button>
          </div>
        </section>

        {error && <div className="alert alert-error">{error}</div>}
        {notice && <div className="alert alert-success">{notice}</div>}

        {showForm && (
          <section className="form-card">
            <div className="form-header">
              <h3>Create New Order</h3>
              <button className="btn btn-ghost" onClick={() => setShowForm(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateOrder} className="product-form">
              <div className="form-row apk-form-row-3">
                <div className="form-group">
                  <label>Customer Name</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Amina Benali"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Customer Email</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="amina@example.com"
                  />
                </div>
                <div className="form-group">
                  <label>Initial Status</label>
                  <select value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)}>
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Line Items</label>
                <div className="order-items-editor">
                  {items.map((row, idx) => (
                    <div key={idx} className="order-item-row">
                      {products.length > 0 && (
                        <select
                          value={row.productId}
                          onChange={(e) => updateItemRow(idx, 'productId', e.target.value)}
                        >
                          <option value="">Pick inventory product...</option>
                          {products.map((p) => (
                            <option key={p._id} value={p._id}>
                              {p.name} (${p.price})
                            </option>
                          ))}
                        </select>
                      )}
                      <input
                        type="text"
                        placeholder="Item name"
                        value={row.name}
                        onChange={(e) => updateItemRow(idx, 'name', e.target.value)}
                        required
                      />
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Price"
                        value={row.price}
                        onChange={(e) => updateItemRow(idx, 'price', e.target.value)}
                        required
                      />
                      <input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        value={row.qty}
                        onChange={(e) => updateItemRow(idx, 'qty', e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-delete"
                        onClick={() => removeItemRow(idx)}
                        disabled={items.length === 1}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <div className="order-items-footer">
                    <button type="button" className="btn btn-sm btn-secondary" onClick={addItemRow}>
                      + Add Line Item
                    </button>
                    <strong>Total: ${draftTotal.toFixed(2)}</strong>
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label>Order Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Shipping instructions or payment reference..."
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Order
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="table-card">
          {loading ? (
            <div className="loading">Loading orders...</div>
          ) : orders.length === 0 ? (
            <div className="empty-state">
              <p>No orders found.</p>
              <p className="empty-hint">Click &quot;+ New Order&quot; to record your first order.</p>
            </div>
          ) : (
            <table className="products-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <div className="product-name">{order.orderNumber}</div>
                      <div className="apk-muted">
                        {new Date(order.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td>
                      <div className="product-name">{order.customerName}</div>
                      {order.customerEmail && (
                        <div className="apk-muted">{order.customerEmail}</div>
                      )}
                    </td>
                    <td>
                      <div>{order.items?.length || 0} item(s)</div>
                      <div className="product-desc">
                        {(order.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ')}
                      </div>
                    </td>
                    <td className="price">${Number(order.total || 0).toFixed(2)}</td>
                    <td>
                      <span className={`category-badge status-${order.status}`}>
                        {order.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="actions-cell apk-actions-wrap">
                      {order.status === 'pending' && (
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => handleStatusChange(order, 'paid')}
                        >
                          ✓ Paid
                        </button>
                      )}
                      {order.status === 'paid' && (
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => handleStatusChange(order, 'shipped')}
                        >
                          🚚 Ship
                        </button>
                      )}
                      <button
                        className="btn btn-sm btn-secondary"
                        onClick={() => handleDownloadInvoice(order)}
                        title="Export Invoice JSON"
                      >
                        ⬇
                      </button>
                      <button
                        className="btn btn-sm btn-delete"
                        onClick={() => handleDeleteOrder(order)}
                        title="Delete Order"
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

        {/* Activity Feed */}
        <section className="form-card">
          <div className="form-header">
            <h3>🕒 Workspace Activity Log</h3>
            {activities.length > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={handleClearActivity}>
                Clear Log
              </button>
            )}
          </div>
          {activities.length === 0 ? (
            <p className="apk-muted">No recent events recorded yet.</p>
          ) : (
            <ul className="apk-history-list">
              {activities.slice(0, 15).map((act) => (
                <li key={act.id} className="apk-history-item">
                  <div>
                    <span className="apk-mini-badge badge-neutral" style={{ marginRight: '8px' }}>
                      {act.type}
                    </span>
                    <span>{act.summary}</span>
                  </div>
                  <span className="apk-muted">{new Date(act.createdAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
