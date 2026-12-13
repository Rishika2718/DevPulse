import { NavLink, Outlet } from 'react-router-dom';

export default function Layout() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h1 className="brand">Dev<span>Pulse</span></h1>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/deployments">Deployments</NavLink>
          <NavLink to="/incidents">Incidents</NavLink>
        </nav>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}