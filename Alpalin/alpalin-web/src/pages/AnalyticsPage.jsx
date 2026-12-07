import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';

const DEFAULT_LOCAL_API = import.meta.env.VITE_APK_API_URL || 'http://localhost:5000';
const PRODUCTS_API = import.meta.env.VITE_API_URL || '';

function formatBytes(bytes) {
  const num = Number(bytes) || 0;
  if (num === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(num) / Math.log(1024)), units.length - 1);
  return `${(num / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 2)} ${units[idx]}`;
}

export default function AnalyticsPage() {
  const [apiBase] = useState(
    () => localStorage.getItem('apkApiUrl') || DEFAULT_LOCAL_API
  );
  const [productStats, setProductStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [apkStats, setApkStats] = useState(null);
  const [apks, setApks] = useState([]);
  const [orderStats, setOrderStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    const [apkRes, ordRes, actRes, prodRes, prodStatRes] = await Promise.allSettled([
      axios.get(`${apiBase}/api/apk`),
      axios.get(`${apiBase}/api/orders`),
      axios.get(`${apiBase}/api/orders/activity`),
      axios.get(`${PRODUCTS_API}/api/products`, { timeout: 3500 }),
      axios.get(`${PRODUCTS_API}/api/products/stats`, { timeout: 3500 }),
    ]);

    if (apkRes.status === 'fulfilled') {
      setApks(apkRes.value.data.apks || []);
      setApkStats(apkRes.value.data.stats || null);
    }
    if (ordRes.status === 'fulfilled') {
      setOrderStats(ordRes.value.data.stats || null);
    }
    if (actRes.status === 'fulfilled') {
      setActivities(actRes.value.data.activities || []);
    }
    if (prodRes.status === 'fulfilled' && Array.isArray(prodRes.value.data)) {
      setProducts(prodRes.value.data);
    }
    if (prodStatRes.status === 'fulfilled') {
      setProductStats(prodStatRes.value.data);
    }
    setLoading(false);
  }, [apiBase]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const channelCounts = ['release', 'beta', 'alpha', 'internal'].map((ch) => ({
    channel: ch,
    count: apks.filter((a) => (a.channel || 'release') === ch).length,
    downloads: apks
      .filter((a) => (a.channel || 'release') === ch)
      .reduce((s, a) => s + (a.downloadCount || 0), 0),
  }));

  const lowStockProducts = products.filter((p) => (p.stock || 0) <= 5);

  return (
    <div className="dashboard">
      <Navbar
        subtitle="Operations & Distribution Analytics"
        rightSlot={
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadAnalytics}>
            ↻ Refresh
          </button>
        }
      />

      <main className="dash-main">
        {loading ? (
          <div className="loading">Aggregating workspace metrics...</div>
        ) : (
          <>
            <section className="stats-grid">
              <div className="stat-card stat-gold">
                <div className="stat-icon">💰</div>
                <div className="stat-info">
                  <span className="stat-value">
                    ${(orderStats?.totalRevenue ?? 0).toLocaleString()}
                  </span>
                  <span className="stat-label">Order Revenue</span>
                </div>
              </div>
              <div className="stat-card stat-blue">
                <div className="stat-icon">🧾</div>
                <div className="stat-info">
                  <span className="stat-value">{orderStats?.totalOrders ?? 0}</span>
                  <span className="stat-label">Orders Recorded</span>
                </div>
              </div>
              <div className="stat-card stat-purple">
                <div className="stat-icon">📲</div>
                <div className="stat-info">
                  <span className="stat-value">{apkStats?.totalApks ?? 0}</span>
                  <span className="stat-label">APK Builds</span>
                </div>
              </div>
              <div className="stat-card stat-green">
                <div className="stat-icon">⬇️</div>
                <div className="stat-info">
                  <span className="stat-value">{apkStats?.totalDownloads ?? 0}</span>
                  <span className="stat-label">APK Downloads</span>
                </div>
              </div>
              <div className="stat-card stat-orange">
                <div className="stat-icon">📦</div>
                <div className="stat-info">
                  <span className="stat-value">
                    ${(productStats?.inventoryValue ?? 0).toLocaleString()}
                  </span>
                  <span className="stat-label">Inventory Value</span>
                </div>
              </div>
            </section>

            <section className="apk-bottom-grid">
              {/* APK Channel Breakdown */}
              <div className="form-card">
                <div className="form-header">
                  <h3>📲 APK Releases by Channel</h3>
                  <span className="apk-muted">
                    {formatBytes(apkStats?.totalSize || 0)} stored
                  </span>
                </div>
                <div className="analytics-bars">
                  {channelCounts.map((item) => {
                    const max = Math.max(1, apks.length);
                    const pct = Math.round((item.count / max) * 100);
                    return (
                      <div key={item.channel} className="analytics-bar-row">
                        <div className="analytics-bar-label">
                          <strong>{item.channel.toUpperCase()}</strong>
                          <span className="apk-muted">
                            {item.count} builds • {item.downloads} downloads
                          </span>
                        </div>
                        <div className="apk-progress-track">
                          <div className="apk-progress-bar" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Low Stock Watchlist */}
              <div className="form-card">
                <div className="form-header">
                  <h3>⚠️ Low &amp; Out-of-Stock Watchlist</h3>
                  <span className="apk-muted">{lowStockProducts.length} alert(s)</span>
                </div>
                {lowStockProducts.length === 0 ? (
                  <p className="apk-muted">
                    {products.length === 0
                      ? 'Inventory API unreachable or empty.'
                      : 'All products are well-stocked (> 5 units).'}
                  </p>
                ) : (
                  <ul className="apk-history-list">
                    {lowStockProducts.slice(0, 8).map((p) => (
                      <li key={p._id} className="apk-history-item">
                        <div>
                          <strong>{p.name}</strong>
                          <div className="apk-muted">{p.category}</div>
                        </div>
                        <span
                          className={`stock-badge ${
                            p.stock <= 0 ? 'stock-out' : 'stock-low'
                          }`}
                        >
                          {p.stock} left
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {/* Activity Summary */}
            <section className="form-card">
              <div className="form-header">
                <h3>🕒 Latest System Events</h3>
                <span className="apk-muted">{activities.length} total</span>
              </div>
              {activities.length === 0 ? (
                <p className="apk-muted">No recent events recorded yet.</p>
              ) : (
                <ul className="apk-history-list">
                  {activities.slice(0, 10).map((act) => (
                    <li key={act.id} className="apk-history-item">
                      <div>
                        <span className="apk-mini-badge badge-neutral" style={{ marginRight: '8px' }}>
                          {act.type}
                        </span>
                        <span>{act.summary}</span>
                      </div>
                      <span className="apk-muted">
                        {new Date(act.createdAt).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
