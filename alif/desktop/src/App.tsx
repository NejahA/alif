import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { 
  Package, 
  Gamepad2, 
  Landmark, 
  Cpu, 
  Terminal, 
  Sparkles,
  Send,
  Timer,
  CheckSquare,
  Flame,
  CalendarDays,
  NotebookPen,
  Wallet,
  Users,
  Activity,
  Globe2
} from "lucide-react";
import WorkspaceUniverseTab from "./pages/WorkspaceUniverseTab";
import ProductsTab from "./pages/ProductsTab";
import MahdiaTab from "./pages/MahdiaTab";
import GameTab from "./pages/GameTab";
import PomodoroTab from "./pages/PomodoroTab";
import TasksTab from "./pages/TasksTab";
import HabitsTab from "./pages/HabitsTab";
import CalendarTab from "./pages/CalendarTab";
import NotesTab from "./pages/NotesTab";
import FinanceTab from "./pages/FinanceTab";
import ContactsTab from "./pages/ContactsTab";
import DiagnosticsTab from "./pages/DiagnosticsTab";
import { updateAppIcon, iconDataUrl, type TabKey } from "./appIcon";
import "./App.css";

/** Same accent map as appIcon.ts — drives the live sidebar brand-icon badge. */
const SECTION_COLOR: Record<TabKey, string> = {
  universe:    "#38bdf8",
  products:    "#fbbf24",
  tasks:       "#34d399",
  habits:      "#f472b6",
  pomodoro:    "#f87171",
  game:        "#a855f7",
  mahdia:      "#818cf8",
  calendar:    "#22d3ee",
  notes:       "#a3e635",
  finance:     "#fb923c",
  contacts:    "#e879f9",
  diagnostics: "#34d399",
  system:      "#818cf8",
};

interface SystemStats {
  os_name: string;
  arch: string;
  timestamp: number;
  app_version: string;
  status: string;
  total_projects: number;
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("universe");
  const [logoUrl, setLogoUrl] = useState(() => iconDataUrl("universe"));
  const [greetMsg, setGreetMsg] = useState("");
  const [name, setName] = useState("");
  const [stats, setStats] = useState<SystemStats | null>(null);

  useEffect(() => {
    invoke<SystemStats>("get_system_stats")
      .then((res) => setStats(res))
      .catch((err) => console.error("Error fetching system stats:", err));
  }, []);

  useEffect(() => {
    updateAppIcon(activeTab);
    setLogoUrl(iconDataUrl(activeTab));
  }, [activeTab]);

  async function handleGreet(e: React.FormEvent) {
    e.preventDefault();
    try {
      const response = await invoke<string>("greet", { name });
      setGreetMsg(response);
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="desktop-app">
      {/* Universal Desktop Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div
            className="brand-icon"
            style={{
              background: "transparent",
              boxShadow: `0 4px 14px ${SECTION_COLOR[activeTab]}55`,
              outline: `2px solid ${SECTION_COLOR[activeTab]}66`,
            }}
          >
            <img
              src={logoUrl}
              alt="Alif logo"
              width={36}
              height={36}
              style={{ display: "block", borderRadius: "10px" }}
            />
          </div>
          <div>
            <div className="brand-title">ا</div>
            <div style={{ fontSize: "11px", color: "#64748b" }}>Master All-in-One Suite</div>
          </div>
        </div>

        <nav className="nav-menu">
          <button 
            className={`nav-item ${activeTab === "universe" ? "active" : ""}`}
            onClick={() => setActiveTab("universe")}
          >
            <Globe2 size={17} />
            aliferse
          </button>

          <button 
            className={`nav-item ${activeTab === "products" ? "active" : ""}`}
            onClick={() => setActiveTab("products")}
          >
            <Package size={17} />
            ALPALIN
          </button>

          <button 
            className={`nav-item ${activeTab === "tasks" ? "active" : ""}`}
            onClick={() => setActiveTab("tasks")}
          >
            <CheckSquare size={17} />
            GET
          </button>

          <button 
            className={`nav-item ${activeTab === "habits" ? "active" : ""}`}
            onClick={() => setActiveTab("habits")}
          >
            <Flame size={17} />
            PEX
          </button>

          <button 
            className={`nav-item ${activeTab === "pomodoro" ? "active" : ""}`}
            onClick={() => setActiveTab("pomodoro")}
          >
            <Timer size={17} />
            Tana
          </button>

          <button 
            className={`nav-item ${activeTab === "game" ? "active" : ""}`}
            onClick={() => setActiveTab("game")}
          >
            <Gamepad2 size={17} />
            Banjoui
          </button>

          <button 
            className={`nav-item ${activeTab === "mahdia" ? "active" : ""}`}
            onClick={() => setActiveTab("mahdia")}
          >
            <Landmark size={17} />
            Chrif
          </button>

          <button 
            className={`nav-item ${activeTab === "calendar" ? "active" : ""}`}
            onClick={() => setActiveTab("calendar")}
          >
            <CalendarDays size={17} />
            DAAR
          </button>

          <button 
            className={`nav-item ${activeTab === "notes" ? "active" : ""}`}
            onClick={() => setActiveTab("notes")}
          >
            <NotebookPen size={17} />
            DIARY
          </button>

          <button 
            className={`nav-item ${activeTab === "finance" ? "active" : ""}`}
            onClick={() => setActiveTab("finance")}
          >
            <Wallet size={17} />
            DARYN
          </button>

          <button 
            className={`nav-item ${activeTab === "contacts" ? "active" : ""}`}
            onClick={() => setActiveTab("contacts")}
          >
            <Users size={17} />
            to:me
          </button>

          <button 
            className={`nav-item ${activeTab === "diagnostics" ? "active" : ""}`}
            onClick={() => setActiveTab("diagnostics")}
          >
            <Activity size={17} />
            TRE
          </button>

          <button 
            className={`nav-item ${activeTab === "system" ? "active" : ""}`}
            onClick={() => setActiveTab("system")}
          >
            <Cpu size={17} />
            Rust Engine & IPC
          </button>
        </nav>

        <div className="sidebar-footer">
          <div>
            <div style={{ color: "#94a3b8", fontSize: "11px" }}>Workspace Hub</div>
            <div style={{ color: "#38bdf8", fontWeight: 600 }}>Tauri v2 + Rust Native</div>
          </div>
        </div>
      </aside>

      {/* Main App Workspace */}
      <main className="main-content">
        <div className="top-bar">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontWeight: 600, color: "#f1f5f9", fontSize: "14px" }}>
              {activeTab === "universe" && "Alif Universe Master Project Browser (294 Projects)"}
              {activeTab === "products" && "Alpalin Enterprise Manager"}
              {activeTab === "tasks" && "Tasks & Deliverables Planner"}
              {activeTab === "habits" && "Habit Tracker & XP Progression"}
              {activeTab === "pomodoro" && "Deep Work Pomodoro Timer"}
              {activeTab === "game" && "Banjoui Action Rhythm Game"}
              {activeTab === "mahdia" && "Mahdia Cultural Heritage Explorer"}
              {activeTab === "calendar" && "Calendar & Agenda Planner"}
              {activeTab === "notes" && "Notes & Journal"}
              {activeTab === "finance" && "Finance & Budget Tracker"}
              {activeTab === "contacts" && "Contacts & CRM Directory"}
              {activeTab === "diagnostics" && "Edge Ping & Diagnostics Console"}
              {activeTab === "system" && "Rust System Diagnostic"}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div className="status-pill">
              <span className="dot"></span>
              Rust IPC Active
            </div>
          </div>
        </div>

        <div className="content-body">
          {activeTab === "universe" && <WorkspaceUniverseTab />}
          {activeTab === "products" && <ProductsTab />}
          {activeTab === "tasks" && <TasksTab />}
          {activeTab === "habits" && <HabitsTab />}
          {activeTab === "pomodoro" && <PomodoroTab />}
          {activeTab === "game" && <GameTab />}
          {activeTab === "mahdia" && <MahdiaTab />}
          {activeTab === "calendar" && <CalendarTab />}
          {activeTab === "notes" && <NotesTab />}
          {activeTab === "finance" && <FinanceTab />}
          {activeTab === "contacts" && <ContactsTab />}
          {activeTab === "diagnostics" && <DiagnosticsTab />}
          {activeTab === "system" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              <div className="hero-banner">
                <h2>Native Rust & System Diagnostics</h2>
                <p>
                  Zero-overhead native execution powered by the Tauri v2 Rust runtime and memory-safe IPC bridge.
                </p>
              </div>

              <div className="cards-grid">
                <div className="card">
                  <span className="card-title">Architecture</span>
                  <span className="card-value">
                    {stats?.arch?.toUpperCase() || "X86_64"} / {stats?.os_name || "Windows"}
                  </span>
                </div>

                <div className="card">
                  <span className="card-title">Indexed Projects</span>
                  <span className="card-value" style={{ color: "#38bdf8" }}>
                    {stats?.total_projects || 294} Projects
                  </span>
                </div>

                <div className="card">
                  <span className="card-title">Core Version</span>
                  <span className="card-value" style={{ color: "#818cf8" }}>
                    v{stats?.app_version || "1.0.0"}
                  </span>
                </div>
              </div>

              <div className="interactive-panel">
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Terminal size={18} color="#38bdf8" />
                  <h3 style={{ fontSize: "16px", fontWeight: 600 }}>Rust Command Invocation</h3>
                </div>
                <p style={{ fontSize: "13px", color: "#94a3b8" }}>
                  Send commands to the native Rust backend via Tauri IPC channel:
                </p>

                <form className="greet-form" onSubmit={handleGreet}>
                  <input
                    className="greet-input"
                    value={name}
                    onChange={(e) => setName(e.currentTarget.value)}
                    placeholder="Enter command or parameter..."
                  />
                  <button type="submit" className="btn-primary" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <Send size={15} />
                    Send IPC
                  </button>
                </form>

                {greetMsg && (
                  <div className="greet-message">
                    <Sparkles size={16} style={{ display: "inline", marginRight: "6px", verticalAlign: "middle" }} />
                    {greetMsg}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
