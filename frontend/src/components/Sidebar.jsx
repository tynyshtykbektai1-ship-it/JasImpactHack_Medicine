import { NavLink, useNavigate } from 'react-router-dom'
import { clearAuth, getAuth } from '../lib/storage.js'

function Sidebar({ title, subtitle, items }) {
  const navigate = useNavigate()
  const auth = getAuth()

  const handleLogout = () => {
    clearAuth()
    navigate('/login')
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-title">{title}</div>
        <div className="sidebar-subtitle">{subtitle}</div>
      </div>
      <div className="sidebar-profile">
        <div style={{ fontSize: '12px', opacity: 0.7 }}>Профиль</div>
        <div style={{ fontWeight: 600 }}>{auth?.name || 'Гость'}</div>
        <div className="sidebar-subtitle">ID: {auth?.userId ?? '—'}</div>
      </div>
      <nav className="sidebar-nav">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <span>{item.label}</span>
            <span style={{ opacity: 0.6 }}>{item.hint}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button className="button ghost" onClick={handleLogout}>Выйти</button>
        <div>MedGuide AI · прототип</div>
      </div>
    </aside>
  )
}

export default Sidebar
