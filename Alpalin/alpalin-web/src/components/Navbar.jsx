import { Link, useLocation, useNavigate } from 'react-router-dom';

export default function Navbar({ subtitle, rightSlot }) {
  const location = useLocation();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: '📦 Inventory', authRequired: true },
    { to: '/orders', label: '🧾 Orders', authRequired: false },
    { to: '/analytics', label: '📊 Analytics', authRequired: false },
    { to: '/apk', label: '📲 APK Hub', authRequired: false },
  ];

  return (
    <header className="dash-header">
      <div className="dash-header-left">
        <h1 className="dash-logo">Alpalin</h1>
        {subtitle && <span className="dash-subtitle">{subtitle}</span>}
      </div>

      <nav className="dash-nav">
        {navItems.map((item) => {
          if (item.authRequired && !token) {
            return (
              <Link
                key="/login"
                to="/login"
                className={`nav-link ${location.pathname === '/login' ? 'nav-link-active' : ''}`}
              >
                🔐 Login
              </Link>
            );
          }
          const isActive = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`nav-link ${isActive ? 'nav-link-active' : ''}`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="dash-header-right">
        {rightSlot}
        {token ? (
          <>
            <span className="dash-user">👤 {user.name || user.email || 'User'}</span>
            <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <Link to="/register" className="btn btn-secondary btn-sm">
            Register
          </Link>
        )}
      </div>
    </header>
  );
}
