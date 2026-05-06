import React from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const ownerSession = localStorage.getItem("ownerSession");

  const onLogout = () => {
    localStorage.removeItem("ownerSession");
    navigate("/");
  };

  const showHeaderActions = Boolean(ownerSession) && location.pathname !== "/";

  return (
    <div className="owner-shell">
      <header className="owner-header" style={{ display: showHeaderActions ? "flex" : "none" }}>
        <div className="owner-brand">
          <span className="owner-brand-mark">OP</span>
          <div>
            <div className="owner-brand-title">Owner Panel</div>
            <div className="owner-brand-sub">System-wide visibility</div>
          </div>
        </div>

        {showHeaderActions ? (
          <button className="logout-btn" onClick={onLogout}>
            Logout
          </button>
        ) : null}
      </header>

      <main className={`owner-main ${location.pathname === "/" ? "" : "dashboard"}`}>
        <Outlet />
      </main>
    </div>
  );
}

export default App;
