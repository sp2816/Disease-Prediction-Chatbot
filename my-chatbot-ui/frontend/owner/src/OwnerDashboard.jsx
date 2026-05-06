import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

function normalizeRegion(value) {
  const cleaned = String(value || "").trim();
  return cleaned || "Unassigned";
}

function buildCombinedRegionStats(users, admins, doctors) {
  const bucket = {};

  users.forEach((item) => {
    const region = normalizeRegion(item.region);
    if (!bucket[region]) {
      bucket[region] = { region, users: 0, admins: 0, doctors: 0, total: 0 };
    }
    bucket[region].users += 1;
    bucket[region].total += 1;
  });

  admins.forEach((item) => {
    const region = normalizeRegion(item.region);
    if (!bucket[region]) {
      bucket[region] = { region, users: 0, admins: 0, doctors: 0, total: 0 };
    }
    bucket[region].admins += 1;
    bucket[region].total += 1;
  });

  doctors.forEach((item) => {
    const region = normalizeRegion(item.region);
    if (!bucket[region]) {
      bucket[region] = { region, users: 0, admins: 0, doctors: 0, total: 0 };
    }
    bucket[region].doctors += 1;
    bucket[region].total += 1;
  });

  return Object.values(bucket).sort(
    (a, b) => b.total - a.total || a.region.localeCompare(b.region)
  );
}

function getDominantRole(item) {
  const entries = [
    { key: "Users", value: item.users },
    { key: "Admins", value: item.admins },
    { key: "Doctors", value: item.doctors },
  ];

  entries.sort((a, b) => b.value - a.value);
  return entries[0].key;
}

function DonutChart({ users, admins, doctors }) {
  const values = [
    { label: "Users", value: users, color: "var(--chart-users)", key: "users" },
    { label: "Admins", value: admins, color: "var(--chart-admins)", key: "admins" },
    { label: "Doctors", value: doctors, color: "var(--chart-doctors)", key: "doctors" },
  ];
  const total = values.reduce((sum, item) => sum + item.value, 0);

  let current = 0;
  const slices = values.map((item) => {
    const pct = total ? (item.value / total) * 100 : 0;
    const start = current;
    current += pct;
    return `${item.color} ${start}% ${current}%`;
  });

  const donutBackground =
    total > 0
      ? `conic-gradient(${slices.join(", ")})`
      : "conic-gradient(#e5e7eb 0% 100%)";

  return (
    <article className="chart-card donut-card">
      <div className="chart-head">
        <h3>Overall Distribution</h3>
        <p>Total users, admins, and doctors in one view</p>
      </div>

      <div className="donut-wrap">
        <div className="donut-ring" style={{ background: donutBackground }}>
          <div className="donut-center">
            <span>Total</span>
            <strong>{total}</strong>
          </div>
        </div>
      </div>

      <div className="donut-legend">
        {values.map((item) => {
          const pct = total ? Math.round((item.value / total) * 100) : 0;
          return (
            <div key={item.key} className="legend-row">
              <span className={`legend-dot ${item.key}`} />
              <span className="legend-label">{item.label}</span>
              <span className="legend-value">
                {item.value} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>

      <div className="donut-hover-stats" aria-hidden="true">
        {values.map((item) => {
          const pct = total ? Math.round((item.value / total) * 100) : 0;
          return (
            <span key={`hover-${item.key}`} className={`hover-pill ${item.key}`}>
              {item.label}: {pct}%
            </span>
          );
        })}
      </div>
    </article>
  );
}

function StackedBarChart({ items }) {
  const maxTotal = items.reduce((max, item) => Math.max(max, item.total), 0);

  return (
    <article className="chart-card stacked-card">
      <div className="chart-head">
        <h3>Area-wise Combined Usage</h3>
        <p>Users + Admins + Doctors per region in a single stacked comparison</p>
      </div>

      {!items.length ? (
        <div className="chart-empty">No regional data available.</div>
      ) : (
        <div className="stacked-rows">
          {items.map((item) => {
            const width = maxTotal ? Math.max(6, Math.round((item.total / maxTotal) * 100)) : 0;
            const userSlice = item.total ? (item.users / item.total) * 100 : 0;
            const adminSlice = item.total ? (item.admins / item.total) * 100 : 0;
            const doctorSlice = item.total ? (item.doctors / item.total) * 100 : 0;
            const userPct = item.total ? Math.round((item.users / item.total) * 100) : 0;
            const adminPct = item.total ? Math.round((item.admins / item.total) * 100) : 0;
            const doctorPct = item.total ? Math.round((item.doctors / item.total) * 100) : 0;

            return (
              <div key={`stack-${item.region}`} className="stack-row">
                <span className="stack-label">{item.region}</span>

                <div className="stack-track">
                  <div className="stack-fill" style={{ width: `${width}%` }}>
                    <span
                      className="stack-segment users"
                      style={{ width: `${userSlice}%` }}
                      title={`Users: ${item.users}`}
                    />
                    <span
                      className="stack-segment admins"
                      style={{ width: `${adminSlice}%` }}
                      title={`Admins: ${item.admins}`}
                    />
                    <span
                      className="stack-segment doctors"
                      style={{ width: `${doctorSlice}%` }}
                      title={`Doctors: ${item.doctors}`}
                    />
                  </div>
                </div>

                <span className="stack-value">
                  {item.total}
                  <small>
                    U{item.users} / A{item.admins} / D{item.doctors}
                  </small>
                </span>

                <div className="stack-hover-meta" aria-hidden="true">
                  U {userPct}% | A {adminPct}% | D {doctorPct}%
                </div>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}

function OwnerDashboard() {
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState("home");
  const [activeSection, setActiveSection] = useState("users");
  const [token, setToken] = useState("");
  const [savingId, setSavingId] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [payload, setPayload] = useState({
    owner: null,
    counts: { admins: 0, users: 0, doctors: 0 },
    admins: [],
    users: [],
    doctors: [],
  });
  const [search, setSearch] = useState("");

  useEffect(() => {
    const raw = localStorage.getItem("ownerSession");
    if (!raw) {
      navigate("/");
      return;
    }

    let session = null;
    try {
      session = JSON.parse(raw);
    } catch (parseError) {
      localStorage.removeItem("ownerSession");
      navigate("/");
      return;
    }
    setToken(session.token || "");

    const loadOverview = async (authToken) => {
      try {
        const response = await fetch("http://localhost:5000/owner/overview", {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });

        if (response.status === 401) {
          localStorage.removeItem("ownerSession");
          navigate("/");
          return;
        }

        const data = await response.json();
        if (!data.success) {
          setError(data.message || "Failed to load owner data.");
          setStatus("error");
          return;
        }

        setPayload({
          owner: data.owner,
          counts: data.counts || { admins: 0, users: 0, doctors: 0 },
          admins: data.admins || [],
          users: data.users || [],
          doctors: data.doctors || [],
        });
        setStatus("ready");
      } catch (err) {
        setError("Failed to load owner data.");
        setStatus("error");
      }
    };

    loadOverview(session.token || "");
  }, [navigate]);

  const filteredAdmins = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payload.admins;
    return payload.admins.filter((item) =>
      `${item.name} ${item.email}`.toLowerCase().includes(q)
    );
  }, [payload.admins, search]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payload.users;
    return payload.users.filter((item) =>
      `${item.name} ${item.email} ${item.region || ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [payload.users, search]);

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payload.doctors;
    return payload.doctors.filter((item) =>
      `${item.name} ${item.account_email || ""} ${item.specialization || ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [payload.doctors, search]);

  const combinedRegionStats = useMemo(
    () => buildCombinedRegionStats(payload.users, payload.admins, payload.doctors),
    [payload.users, payload.admins, payload.doctors]
  );

  const isHomeView = viewMode === "home";
  const topRegions = combinedRegionStats.slice(0, 5);
  const totalRecords =
    payload.counts.users + payload.counts.admins + payload.counts.doctors;

  const updateStatus = async (kind, identifier, isActive) => {
    if (!token) {
      setActionMessage("Session expired. Please login again.");
      return;
    }

    setSavingId(`${kind}-${identifier}`);
    setActionMessage("");

    try {
      const endpoint =
        kind === "users"
          ? `http://localhost:5000/owner/users/${encodeURIComponent(identifier)}/status`
          : kind === "admins"
          ? `http://localhost:5000/owner/admins/${encodeURIComponent(identifier)}/status`
          : `http://localhost:5000/owner/doctors/${encodeURIComponent(identifier)}/status`;

      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_active: isActive ? 1 : 0 }),
      });

      if (response.status === 401) {
        localStorage.removeItem("ownerSession");
        navigate("/");
        return;
      }

      const data = await response.json();
      if (!data.success) {
        setActionMessage(data.message || "Failed to update account status.");
        return;
      }

      setPayload((prev) => {
        if (kind === "users") {
          return {
            ...prev,
            users: prev.users.map((item) =>
              item.email === identifier ? { ...item, is_active: isActive ? 1 : 0 } : item
            ),
          };
        }

        if (kind === "admins") {
          return {
            ...prev,
            admins: prev.admins.map((item) =>
              item.email === identifier ? { ...item, is_active: isActive ? 1 : 0 } : item
            ),
          };
        }

        return {
          ...prev,
          doctors: prev.doctors.map((item) =>
            String(item.id) === String(identifier) ? { ...item, is_active: isActive ? 1 : 0 } : item
          ),
        };
      });

      setActionMessage(data.message || "Status updated.");
    } catch (requestError) {
      setActionMessage("Failed to update account status.");
    } finally {
      setSavingId("");
    }
  };

  if (status === "loading") {
    return <div className="card">Loading owner dashboard...</div>;
  }

  if (status === "error") {
    return <div className="card">{error}</div>;
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Control Center</h2>
          <p>
            {isHomeView
              ? `Welcome, ${payload.owner?.name}. This is the home page with analytics charts.`
              : `Manage ${activeSection} accounts here. Use Home in the menu to return to charts.`}
          </p>
        </div>
      </div>

      <div className="dashboard-layout">
        <aside className={`owner-sidebar ${sidebarOpen ? "open" : ""}`}>
          <button
            type="button"
            className="sidebar-toggle"
            aria-label="Toggle sections"
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            <span />
            <span />
            <span />
          </button>

          <div className="side-menu">
            <div className="side-title">Records</div>
            <button
              className={`side-item ${isHomeView ? "active" : ""}`}
              onClick={() => {
                setViewMode("home");
                setSidebarOpen(false);
              }}
            >
              Home
            </button>
            <button
              className={`side-item ${!isHomeView && activeSection === "users" ? "active" : ""}`}
              onClick={() => {
                setActiveSection("users");
                setViewMode("manage");
                setSidebarOpen(false);
              }}
            >
              Users ({payload.counts.users})
            </button>
            <button
              className={`side-item ${!isHomeView && activeSection === "admins" ? "active" : ""}`}
              onClick={() => {
                setActiveSection("admins");
                setViewMode("manage");
                setSidebarOpen(false);
              }}
            >
              Admins ({payload.counts.admins})
            </button>
            <button
              className={`side-item ${!isHomeView && activeSection === "doctors" ? "active" : ""}`}
              onClick={() => {
                setActiveSection("doctors");
                setViewMode("manage");
                setSidebarOpen(false);
              }}
            >
              Doctors ({payload.counts.doctors})
            </button>
          </div>
        </aside>

        <section className="dashboard-content">
          {isHomeView ? (
            <>
              <section className="charts-grid">
                <DonutChart
                  users={payload.counts.users}
                  admins={payload.counts.admins}
                  doctors={payload.counts.doctors}
                />
                <StackedBarChart items={combinedRegionStats.slice(0, 8)} />
              </section>

              <section className="card home-insights">
                <div className="home-insights-head">
                  <h3>Quick Insights</h3>
                  <p>Snapshot summary to make the home view feel complete.</p>
                </div>

                <div className="home-metrics">
                  <article className="metric-item">
                    <span>Total Records</span>
                    <strong>{totalRecords}</strong>
                  </article>
                  <article className="metric-item">
                    <span>Top Region</span>
                    <strong>{topRegions[0]?.region || "-"}</strong>
                  </article>
                  <article className="metric-item">
                    <span>Highest Usage</span>
                    <strong>{topRegions[0]?.total || 0}</strong>
                  </article>
                </div>

                <div className="region-mini-list">
                  {topRegions.length ? (
                    topRegions.map((item) => (
                      <div key={`mini-${item.region}`} className="region-mini-row">
                        <span className="region-name">{item.region}</span>
                        <span className="region-meta">
                          {item.total} total | Dominant: {getDominantRole(item)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="region-mini-row">
                      <span className="region-name">No data</span>
                    </div>
                  )}
                </div>
              </section>
            </>
          ) : (
            <div className="card manager-card">
          <div className="manager-head">
            <h3>
              {activeSection === "users"
                ? "Manage Users"
                : activeSection === "admins"
                ? "Manage Admins"
                : "Manage Doctors"}
            </h3>

            <input
              className="search"
              type="search"
              placeholder={`Search ${activeSection}`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {actionMessage ? <div className="inline-status">{actionMessage}</div> : null}

          {activeSection === "admins" && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Region</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAdmins.map((admin) => {
                    const isActive = Number(admin.is_active) === 1;
                    const rowId = `admins-${admin.email}`;
                    return (
                      <tr key={admin.id}>
                        <td>{admin.name}</td>
                        <td>{admin.email}</td>
                        <td>{normalizeRegion(admin.region)}</td>
                        <td>
                          <span className={`pill ${isActive ? "active" : "inactive"}`}>
                            {isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>
                          <button
                            className={`mini-btn ${isActive ? "danger" : "success"}`}
                            disabled={savingId === rowId}
                            onClick={() => updateStatus("admins", admin.email, !isActive)}
                          >
                            {savingId === rowId
                              ? "Saving..."
                              : isActive
                              ? "Deactivate"
                              : "Activate"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {!filteredAdmins.length && (
                    <tr>
                      <td colSpan="5">No admin records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeSection === "users" && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Region</th>
                    <th>Phone</th>
                    <th>Age</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => {
                    const isActive = Number(user.is_active) === 1;
                    const rowId = `users-${user.email}`;
                    return (
                      <tr key={user.id}>
                        <td>{user.name}</td>
                        <td>{user.email}</td>
                        <td>{user.region || "-"}</td>
                        <td>{user.phone || "-"}</td>
                        <td>{user.age || "-"}</td>
                        <td>
                          <span className={`pill ${isActive ? "active" : "inactive"}`}>
                            {isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>
                          <button
                            className={`mini-btn ${isActive ? "danger" : "success"}`}
                            disabled={savingId === rowId}
                            onClick={() => updateStatus("users", user.email, !isActive)}
                          >
                            {savingId === rowId
                              ? "Saving..."
                              : isActive
                              ? "Deactivate"
                              : "Activate"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {!filteredUsers.length && (
                    <tr>
                      <td colSpan="7">No user records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeSection === "doctors" && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Account Email</th>
                    <th>Hospital</th>
                    <th>Specialization</th>
                    <th>Region</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDoctors.map((doctor) => {
                    const hasAccount = Boolean(doctor.account_email);
                    const isActive = Number(doctor.is_active) === 1;
                    const rowId = `doctors-${doctor.id}`;

                    return (
                      <tr key={doctor.id}>
                        <td>{doctor.name}</td>
                        <td>{doctor.account_email || "-"}</td>
                        <td>{doctor.hospital || "-"}</td>
                        <td>{doctor.specialization || "-"}</td>
                        <td>{doctor.region || "-"}</td>
                        <td>
                          <span className={`pill ${hasAccount && isActive ? "active" : "inactive"}`}>
                            {hasAccount ? (isActive ? "Active" : "Inactive") : "No account"}
                          </span>
                        </td>
                        <td>
                          <button
                            className={`mini-btn ${hasAccount && isActive ? "danger" : "success"}`}
                            disabled={!hasAccount || savingId === rowId}
                            onClick={() => updateStatus("doctors", doctor.id, !isActive)}
                          >
                            {!hasAccount
                              ? "Unavailable"
                              : savingId === rowId
                              ? "Saving..."
                              : isActive
                              ? "Deactivate"
                              : "Activate"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {!filteredDoctors.length && (
                    <tr>
                      <td colSpan="7">No doctor records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default OwnerDashboard;
