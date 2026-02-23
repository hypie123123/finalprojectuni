import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getToken, setToken, logout, api } from "../api";
import { useTheme } from "../theme.jsx";
import logo from "../assets/formify-logo.png";

/* =======================
   SMALL HELPERS
======================= */
function isValidEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim());
}

function pickErrorMessage(err) {
  if (!err) return "Something went wrong";
  if (typeof err === "string") return err;
  if (err?.message && typeof err.message === "string") return err.message;

  const d = err?.detail ?? err?.response?.data?.detail ?? err?.response?.data ?? err?.data;
  if (typeof d === "string") return d;

  if (Array.isArray(d)) {
    const msg = d.map((x) => x?.msg).filter(Boolean).join(" · ");
    if (msg) return msg;
  }

  try {
    return JSON.stringify(err);
  } catch {
    return "Request failed";
  }
}

/* =======================
   UI COMPONENTS
======================= */
function PrimaryButton({ t, children, onClick, disabled, style, type = "button" }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        background: t.grad,
        border: "none",
        color: "#fff",
        padding: "11px 16px",
        borderRadius: 999,
        fontWeight: 950,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.6 : 1,
        transition: "transform .12s ease, opacity .12s ease",
        ...style,
      }}
      onMouseEnter={(e) => {
        if (!disabled) e.currentTarget.style.transform = "translateY(-1px)";
      }}
      onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0px)")}
    >
      {children}
    </button>
  );
}

function GhostButton({ t, children, onClick, style, disabled, type = "button" }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        background: t.name === "dark" ? "rgba(255,255,255,0.03)" : "rgba(17,17,17,0.03)",
        border: `1px solid ${t.border}`,
        color: t.text,
        padding: "11px 16px",
        borderRadius: 999,
        fontWeight: 900,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.55 : 1,
        transition: "transform .12s ease",
        ...style,
      }}
      onMouseEnter={(e) => {
        if (!disabled) e.currentTarget.style.transform = "translateY(-1px)";
      }}
      onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0px)")}
    >
      {children}
    </button>
  );
}

function Modal({ t, open, title, children, onClose, width = 640 }) {
  if (!open) return null;
  return (
    <div
      onMouseDown={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.45)",
        display: "grid",
        placeItems: "center",
        padding: 18,
        zIndex: 9999,
      }}
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          width: `min(${width}px, 100%)`,
          background:
            t.name === "dark"
              ? "linear-gradient(180deg,#161616,#101010)"
              : `linear-gradient(180deg, ${t.panel}, ${t.panel2})`,
          borderRadius: 18,
          border: `1px solid ${t.border}`,
          boxShadow: "0 20px 60px rgba(0,0,0,0.20)",
          padding: 18,
          color: t.text,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <div style={{ fontWeight: 980, fontSize: 16 }}>{title}</div>
          <button
            onClick={onClose}
            style={{
              border: `1px solid ${t.border}`,
              background: "transparent",
              borderRadius: 12,
              padding: "6px 10px",
              cursor: "pointer",
              color: t.text,
              fontWeight: 900,
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ marginTop: 12 }}>{children}</div>
      </div>
    </div>
  );
}

function Section({ t, id, eyebrow, title, desc, children }) {
  return (
    <div id={id} style={{ marginTop: 18 }}>
      <div
        style={{
          border: `1px solid ${t.border}`,
          background:
            t.name === "dark"
              ? "linear-gradient(180deg,#161616,#101010)"
              : `linear-gradient(180deg, ${t.panel}, ${t.panel2})`,
          borderRadius: 22,
          padding: 22,
          color: t.text,
        }}
      >
        <div style={{ fontSize: 12, letterSpacing: 1, fontWeight: 900, opacity: 0.7 }}>{eyebrow}</div>
        <div style={{ fontSize: 28, fontWeight: 980, marginTop: 6 }}>{title}</div>
        {desc && <div style={{ marginTop: 10, opacity: 0.78, maxWidth: 820 }}>{desc}</div>}
        {children && <div style={{ marginTop: 16 }}>{children}</div>}
      </div>
    </div>
  );
}

function PricingCard({ t, plan, onOpen }) {
  const accent =
    plan.id === "free"
      ? { a: "rgba(124,58,237,0.10)", b: "rgba(139,92,246,0.04)", ring: "rgba(139,92,246,0.35)" }
      : plan.id === "pro"
      ? { a: "rgba(59,130,246,0.10)", b: "rgba(139,92,246,0.05)", ring: "rgba(99,102,241,0.35)" }
      : { a: "rgba(236,72,153,0.10)", b: "rgba(139,92,246,0.05)", ring: "rgba(236,72,153,0.32)" };

  return (
    <button
      onClick={() => onOpen(plan)}
      style={{
        position: "relative",
        overflow: "hidden",
        textAlign: "left",
        width: "100%",
        borderRadius: 20,
        padding: 20,
        cursor: "pointer",
        color: t.text,
        border: `1px solid ${t.name === "dark" ? "rgba(255,255,255,0.08)" : t.border}`,
        background:
          t.name === "dark"
            ? "linear-gradient(180deg, rgba(20,20,20,0.92), rgba(10,10,10,0.92))"
            : "linear-gradient(180deg, rgba(255,255,255,0.92), rgba(245,245,250,0.92))",
        boxShadow: t.name === "dark" ? "0 18px 50px rgba(0,0,0,0.55)" : "0 18px 40px rgba(0,0,0,0.10)",
        transition: "transform .15s ease, box-shadow .15s ease",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-2px)";
        e.currentTarget.style.boxShadow =
          t.name === "dark"
            ? `0 22px 65px rgba(0,0,0,0.65), 0 0 0 1px ${accent.ring}`
            : `0 22px 55px rgba(124,58,237,0.18), 0 0 0 1px ${accent.ring}`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0px)";
        e.currentTarget.style.boxShadow =
          t.name === "dark" ? "0 18px 50px rgba(0,0,0,0.55)" : "0 18px 40px rgba(0,0,0,0.10)";
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(700px 220px at 20% 0%, ${accent.a}, transparent 60%),
                       radial-gradient(700px 260px at 90% 15%, ${accent.b}, transparent 60%)`,
          opacity: t.name === "dark" ? 1 : 0.85,
          pointerEvents: "none",
        }}
      />

      <div style={{ position: "relative" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div style={{ fontWeight: 980, fontSize: 16 }}>{plan.name}</div>
          <div
            style={{
              fontSize: 11,
              padding: "6px 10px",
              borderRadius: 999,
              border: `1px solid ${t.name === "dark" ? "rgba(139,92,246,0.35)" : t.border}`,
              background: t.name === "dark" ? "rgba(139,92,246,0.14)" : "rgba(124,58,237,0.10)",
              fontWeight: 800,
            }}
          >
            Click for details
          </div>
        </div>

        <div style={{ fontWeight: 990, fontSize: 28, marginTop: 12 }}>{plan.price}</div>

        <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
          {plan.perks.slice(0, 4).map((p) => (
            <div key={p} style={{ display: "flex", gap: 8, alignItems: "center", color: t.muted, fontSize: 14 }}>
              <span style={{ color: "#22c55e" }}>✔</span>
              {p}
            </div>
          ))}
        </div>
      </div>
    </button>
  );
}

/* =======================
   PROFILE MENU
======================= */
function MenuItem({ t, label, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%",
        textAlign: "left",
        padding: "12px 14px",
        border: "none",
        background: "transparent",
        cursor: "pointer",
        fontWeight: 900,
        color: danger ? "#ff6b6b" : t.text,
      }}
      onMouseEnter={(e) =>
        (e.currentTarget.style.background =
          t.name === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)")
      }
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {label}
    </button>
  );
}

function UserMenu({ t, onOpenChangePassword }) {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onDown = (e) => {
      const el = document.getElementById("user-menu-root");
      if (el && !el.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  return (
    <div id="user-menu-root" style={{ position: "relative" }}>
      <GhostButton t={t} onClick={() => setOpen((v) => !v)} style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 16 }}>👤</span>
        Profile <span style={{ opacity: 0.7 }}>▾</span>
      </GhostButton>

      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 10px)",
            width: 220,
            borderRadius: 16,
            border: `1px solid ${t.border}`,
            background: t.name === "dark" ? "rgba(15,15,15,0.95)" : "rgba(255,255,255,0.95)",
            backdropFilter: "blur(10px)",
            boxShadow: t.name === "dark" ? "0 18px 60px rgba(0,0,0,0.55)" : "0 18px 60px rgba(0,0,0,0.12)",
            overflow: "hidden",
            zIndex: 9999,
          }}
        >
          <MenuItem t={t} label="👤 My Profile" onClick={() => (setOpen(false), nav("/profile"))} />
          <MenuItem
            t={t}
            label="🔒 Change Password"
            onClick={() => {
              setOpen(false);
              onOpenChangePassword?.();
            }}
          />
          <div style={{ height: 1, background: t.name === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }} />
          <MenuItem
            t={t}
            danger
            label="🚪 Logout"
            onClick={() => {
              setOpen(false);
              logout();
              window.location.reload();
            }}
          />
        </div>
      )}
    </div>
  );
}

/* =======================
   AUTH MODAL
======================= */
function AuthModal({ t, open, mode, onClose, onSwitchMode }) {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (open) {
      setErr("");
      setLoading(false);
    }
  }, [open, mode]);

  async function submit(e) {
    e?.preventDefault?.();
    setErr("");
    if (!isValidEmail(email)) return setErr("⚠️ Enter a valid email");
    if (!pw || pw.length < 4) return setErr("⚠️ Password is too short");

    setLoading(true);
    try {
      // ✅ matches your api.js names
      const res =
        mode === "login"
          ? await api.authLogin({ email, password: pw })
          : await api.authRegister({ email, password: pw });

      const token = res?.access_token || "";
      if (token) setToken(token);

      onClose();
      window.location.reload();
    } catch (e2) {
      setErr("⚠️ " + pickErrorMessage(e2));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal t={t} open={open} title={mode === "login" ? "Login" : "Register"} onClose={onClose} width={520}>
      <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
        <div style={{ fontSize: 13, opacity: 0.85, fontWeight: 900 }}>Email</div>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
          autoComplete="email"
          style={{
            width: "100%",
            padding: 12,
            borderRadius: 14,
            border: `1px solid ${t.border}`,
            background: "transparent",
            color: t.text,
            outline: "none",
            fontWeight: 800,
          }}
        />

        <div style={{ fontSize: 13, opacity: 0.85, fontWeight: 900, marginTop: 4 }}>Password</div>
        <input
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          style={{
            width: "100%",
            padding: 12,
            borderRadius: 14,
            border: `1px solid ${t.border}`,
            background: "transparent",
            color: t.text,
            outline: "none",
            fontWeight: 800,
          }}
        />

        {err && (
          <div
            style={{
              marginTop: 6,
              borderRadius: 14,
              padding: 10,
              border: `1px solid rgba(239,68,68,0.35)`,
              background: "rgba(239,68,68,0.10)",
              fontWeight: 900,
              fontSize: 12,
            }}
          >
            {err}
          </div>
        )}

        <PrimaryButton t={t} type="submit" disabled={loading} style={{ width: "100%", marginTop: 6 }}>
          {loading ? "Please wait..." : mode === "login" ? "Login" : "Register"}
        </PrimaryButton>

        <GhostButton t={t} onClick={onSwitchMode} disabled={loading} style={{ width: "100%", marginTop: 2 }}>
          {mode === "login" ? "Need an account? Register" : "Already have an account? Login"}
        </GhostButton>
      </form>
    </Modal>
  );
}

/* =======================
   CHANGE PASSWORD MODAL
======================= */
function ChangePasswordModal({ t, open, onClose }) {
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    if (open) {
      setOldPw("");
      setNewPw("");
      setLoading(false);
      setErr("");
      setOk("");
    }
  }, [open]);

  async function submit(e) {
    e?.preventDefault?.();
    setErr("");
    setOk("");

    if (!oldPw) return setErr("Enter your current password");
    if (!newPw || newPw.length < 8) return setErr("New password must be at least 8 characters");

    setLoading(true);
    try {
      if (typeof api?.changePassword !== "function") {
        throw new Error("api.changePassword is missing. Add it to src/api.js");
      }

      await api.changePassword({ old_password: oldPw, new_password: newPw });

      setOk("✅ Password changed");
      setTimeout(() => onClose(), 600);
    } catch (e2) {
      setErr(pickErrorMessage(e2));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal t={t} open={open} title="🔒 Change Password" onClose={onClose} width={520}>
      <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
        <div style={{ fontSize: 13, opacity: 0.85, fontWeight: 900 }}>Current password</div>
        <input
          value={oldPw}
          onChange={(e) => setOldPw(e.target.value)}
          type="password"
          autoComplete="current-password"
          style={{
            width: "100%",
            padding: 12,
            borderRadius: 14,
            border: `1px solid ${t.border}`,
            background: "transparent",
            color: t.text,
            outline: "none",
            fontWeight: 800,
          }}
        />

        <div style={{ fontSize: 13, opacity: 0.85, fontWeight: 900, marginTop: 4 }}>New password</div>
        <input
          value={newPw}
          onChange={(e) => setNewPw(e.target.value)}
          type="password"
          autoComplete="new-password"
          style={{
            width: "100%",
            padding: 12,
            borderRadius: 14,
            border: `1px solid ${t.border}`,
            background: "transparent",
            color: t.text,
            outline: "none",
            fontWeight: 800,
          }}
        />

        {err && (
          <div
            style={{
              marginTop: 6,
              borderRadius: 14,
              padding: 10,
              border: `1px solid rgba(239,68,68,0.35)`,
              background: "rgba(239,68,68,0.10)",
              fontWeight: 900,
              fontSize: 12,
            }}
          >
            ⚠️ {err}
          </div>
        )}

        {ok && (
          <div
            style={{
              marginTop: 6,
              borderRadius: 14,
              padding: 10,
              border: `1px solid rgba(34,197,94,0.35)`,
              background: "rgba(34,197,94,0.10)",
              fontWeight: 900,
              fontSize: 12,
            }}
          >
            {ok}
          </div>
        )}

        <PrimaryButton t={t} type="submit" disabled={loading} style={{ width: "100%", marginTop: 6 }}>
          {loading ? "Saving..." : "Change Password"}
        </PrimaryButton>

        <GhostButton t={t} type="button" onClick={onClose} disabled={loading} style={{ width: "100%", marginTop: 2 }}>
          Cancel
        </GhostButton>
      </form>
    </Modal>
  );
}

/* =======================
   PAGE
======================= */
export default function LandingPage() {
  const nav = useNavigate();
  const { t, toggle } = useTheme();
  const isAuthed = !!getToken();

  const [featuresOpen, setFeaturesOpen] = useState(false);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");

  const [pwOpen, setPwOpen] = useState(false);

  const [emailOpen, setEmailOpen] = useState(false);
  const [promoEmail, setPromoEmail] = useState("");
  const [promoDone, setPromoDone] = useState(false);

  useEffect(() => {
    const shown = localStorage.getItem("homefit_email_popup_shown");
    if (!isAuthed && !shown) {
      const timer = setTimeout(() => setEmailOpen(true), 900);
      return () => clearTimeout(timer);
    }
  }, [isAuthed]);

  const plans = useMemo(
    () => [
      {
        id: "free",
        name: "Free",
        price: "$0",
        perks: ["1 plan/day", "Basic calories + macros", "Home workout template", "No saved history"],
        details: ["Generate 1 plan per day", "Calories + macro targets", "Weekly home workout plan (basic)", "No plan history"],
      },
      {
        id: "pro",
        name: "Pro",
        price: "$9/mo",
        perks: ["Unlimited plans", "Saved history", "Better personalization", "Priority model"],
        details: ["Unlimited plan generation", "Save plan history", "Better customization using body type + time/day", "Priority response speed (later)"],
      },
      {
        id: "coach",
        name: "Coach+",
        price: "$19/mo",
        perks: ["Chat Q&A", "Meal suggestions", "Weekly tweaks", "Progress tracking (later)"],
        details: ["Chat-style follow ups", "Meal ideas + shopping guidance (general)", "Weekly adjustments", "Progress tracking (future)"],
      },
    ],
    []
  );

  const faqs = useMemo(
    () => [
      { q: "Is this medical advice?", a: "No. It provides general fitness guidance. If you have a medical condition, consult a professional." },
      { q: "Do I need a gym?", a: "No. The workouts are designed for home, and adapt to equipment (none, bands, dumbbells, gym)." },
      { q: "How does the AI personalize my plan?", a: "It uses your goal, body type, schedule, stats, and equipment to build a weekly plan + nutrition targets." },
      { q: "Do you store my data?", a: "MVP can store only your account + generated plan. Later you can add history + deletion." },
      { q: "What if I don’t have much time?", a: "You choose your daily time budget — the workouts get shorter and more focused." },
    ],
    []
  );

  function openPlan(plan) {
    setSelectedPlan(plan);
    setPricingOpen(true);
  }

  function openAuth(mode) {
    setAuthMode(mode);
    setAuthOpen(true);
  }

  function goGenerate() {
    if (!isAuthed) return openAuth("login");
    nav("/generate");
  }

  return (
    <div style={{ minHeight: "100vh", background: t.bg, color: t.text }}>
      <div style={{ position: "fixed", inset: 0, background: t.glow, pointerEvents: "none" }} />

      <div style={{ maxWidth: 1200, margin: "0 auto", padding: 22, position: "relative" }}>
        {/* NAV */}
        <div
          style={{
            position: "sticky",
            top: 0,
            zIndex: 10,
            background: t.name === "dark" ? "rgba(15,15,15,0.88)" : "rgba(247,247,251,0.88)",
            backdropFilter: "blur(8px)",
            border: `1px solid ${t.border}`,
            borderRadius: 18,
            padding: 12,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <img src={logo} alt="Formify Logo" style={{ width: 42, height: 42, objectFit: "contain" }} />
              <div
                style={{
                  fontWeight: 990,
                  fontSize: 20,
                  letterSpacing: -0.5,
                  background: t.grad,
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                Formify
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <GhostButton t={t} onClick={toggle} style={{ minWidth: 130 }}>
                {t.name === "dark" ? "🌙 Dark" : "☀️ Light"}
              </GhostButton>

              <PrimaryButton t={t} onClick={goGenerate}>
                ✨ Generate My Plan
              </PrimaryButton>

              {isAuthed ? (
                <UserMenu t={t} onOpenChangePassword={() => setPwOpen(true)} />
              ) : (
                <div style={{ display: "flex", gap: 10 }}>
                  <GhostButton t={t} onClick={() => openAuth("login")} style={{ opacity: 0.9 }}>
                    Login
                  </GhostButton>
                  <PrimaryButton t={t} onClick={() => openAuth("register")}>
                    Register
                  </PrimaryButton>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* HERO */}
        <div
          style={{
            marginTop: 18,
            borderRadius: 22,
            border: `1px solid ${t.border}`,
            background: t.name === "dark" ? "linear-gradient(180deg,#161616,#101010)" : `linear-gradient(180deg, ${t.panel}, ${t.panel2})`,
            padding: 28,
          }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: 18, alignItems: "center" }}>
            <div>
              <div style={{ fontSize: "clamp(44px, 5.2vw, 72px)", fontWeight: 990, letterSpacing: -1.0, lineHeight: 1.02 }}>
                Build your <span style={{ background: t.grad, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>dream</span> body.
                <br />
                No gym. No guesswork.
                <br />
                <span style={{ background: t.grad, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Just results.</span>
              </div>

              <div style={{ marginTop: 12, opacity: 0.9, maxWidth: 760, color: t.muted, fontSize: 16, lineHeight: 1.5 }}>
                Get a personalized workout + nutrition plan in under 30 seconds.
                Built for real schedules and real life.
              </div>

              <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <PrimaryButton t={t} onClick={goGenerate}>
                  🚀 Get Started
                </PrimaryButton>
                <GhostButton t={t} onClick={() => setFeaturesOpen(true)}>
                  See Features
                </GhostButton>
              </div>

              <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap", color: t.muted, fontSize: 12 }}>
                <span style={{ padding: "6px 10px", borderRadius: 999, border: `1px solid ${t.border}`, background: t.name === "dark" ? "rgba(255,255,255,0.03)" : "rgba(17,17,17,0.02)" }}>⚡ Fast</span>
                <span style={{ padding: "6px 10px", borderRadius: 999, border: `1px solid ${t.border}`, background: t.name === "dark" ? "rgba(255,255,255,0.03)" : "rgba(17,17,17,0.02)" }}>🎯 Personalized</span>
                <span style={{ padding: "6px 10px", borderRadius: 999, border: `1px solid ${t.border}`, background: t.name === "dark" ? "rgba(255,255,255,0.03)" : "rgba(17,17,17,0.02)" }}>🏠 Home-first</span>
              </div>
            </div>

            <div
              style={{
                border: `1px solid ${t.name === "dark" ? "rgba(139,92,246,0.28)" : "rgba(124,58,237,0.25)"}`,
                borderRadius: 18,
                background: t.name === "dark" ? "rgba(139,92,246,0.06)" : "rgba(124,58,237,0.05)",
                padding: 18,
              }}
            >
              <div style={{ fontWeight: 980, marginBottom: 8 }}>What you get</div>
              <ul style={{ margin: 0, paddingLeft: 18, opacity: 0.92, display: "grid", gap: 8 }}>
                <li>🔥 Personalized calories + macros</li>
                <li>🏠 Home workout plan (no gym needed)</li>
                <li>💪 Strength + cardio balance</li>
                <li>🎯 Follow-up questions for optimization</li>
              </ul>
              <div style={{ marginTop: 14, fontSize: 12, opacity: 0.75, color: t.muted }}>
                Powered by AI · Secure · Demo-ready
              </div>
            </div>
          </div>
        </div>

        {/* PRICING */}
        <Section t={t} id="pricing" eyebrow="PRICING" title="Choose your plan" desc="Hover and click a tier to see exactly what you get.">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            {plans.map((p) => (
              <PricingCard key={p.id} t={t} plan={p} onOpen={openPlan} />
            ))}
          </div>
        </Section>

        {/* FAQ */}
        <Section t={t} id="faq" eyebrow="FAQ" title="Quick answers" desc="The MVP keeps things safe and simple.">
          <div style={{ display: "grid", gap: 10 }}>
            {faqs.map((f) => (
              <div
                key={f.q}
                style={{
                  border: `1px solid ${t.border}`,
                  borderRadius: 18,
                  padding: 16,
                  background: t.name === "dark" ? "rgba(255,255,255,0.03)" : "rgba(17,17,17,0.02)",
                }}
              >
                <div style={{ fontWeight: 980 }}>{f.q}</div>
                <div style={{ marginTop: 8, opacity: 0.85, color: t.muted }}>{f.a}</div>
              </div>
            ))}
          </div>
        </Section>

        <div style={{ marginTop: 28, padding: 18, textAlign: "center", opacity: 0.7, fontSize: 12 }}>
          Formify · AI Fitness Coach
        </div>
      </div>

      {/* AUTH MODAL */}
      <AuthModal
        t={t}
        open={authOpen}
        mode={authMode}
        onClose={() => setAuthOpen(false)}
        onSwitchMode={() => setAuthMode((m) => (m === "login" ? "register" : "login"))}
      />

      {/* CHANGE PASSWORD MODAL */}
      <ChangePasswordModal t={t} open={pwOpen} onClose={() => setPwOpen(false)} />

      {/* EMAIL POPUP */}
      <Modal
        t={t}
        open={emailOpen}
        title="Get 10% off your first month"
        onClose={() => {
          localStorage.setItem("homefit_email_popup_shown", "1");
          setEmailOpen(false);
        }}
        width={520}
      >
        {!promoDone ? (
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ opacity: 0.8, color: t.muted }}>Enter your email and we’ll generate a discount code for your subscription.</div>

            <input
              value={promoEmail}
              onChange={(e) => setPromoEmail(e.target.value)}
              placeholder="you@email.com"
              style={{
                width: "100%",
                padding: 12,
                borderRadius: 14,
                border: `1px solid ${t.border}`,
                background: "transparent",
                color: t.text,
                outline: "none",
                fontWeight: 800,
              }}
            />

            <PrimaryButton
              t={t}
              onClick={() => {
                if (!isValidEmail(promoEmail)) return;
                setPromoDone(true);
                localStorage.setItem("homefit_email_popup_shown", "1");
              }}
              disabled={!isValidEmail(promoEmail)}
              style={{ width: "100%" }}
            >
              Get my code
            </PrimaryButton>

            <div style={{ fontSize: 12, opacity: 0.65, color: t.muted }}>We only use it for product updates. (MVP demo behavior)</div>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ fontWeight: 980, fontSize: 18 }}>✅ Your code:</div>
            <div
              style={{
                border: `1px solid rgba(139,92,246,0.55)`,
                borderRadius: 16,
                padding: 14,
                background: t.name === "dark" ? "rgba(139,92,246,0.12)" : "rgba(124,58,237,0.10)",
                fontWeight: 990,
                fontSize: 18,
                textAlign: "center",
              }}
            >
              HOMEFIT10
            </div>

            <PrimaryButton t={t} onClick={() => setEmailOpen(false)} style={{ width: "100%" }}>
              Close
            </PrimaryButton>
          </div>
        )}
      </Modal>

      {/* FEATURES MODAL */}
      <Modal t={t} open={featuresOpen} title="What Formify does (and how it works)" onClose={() => setFeaturesOpen(false)}>
        <div style={{ display: "grid", gap: 12, opacity: 0.92 }}>
          <div>
            <b>1) You answer a short questionnaire</b>
            <div style={{ marginTop: 6, opacity: 0.8, color: t.muted }}>
              Current body type, target body type, time/day, stats, goal, and equipment.
            </div>
          </div>

          <div>
            <b>2) The AI generates a full weekly home plan</b>
            <div style={{ marginTop: 6, opacity: 0.8, color: t.muted }}>
              Day-by-day workouts (sets/reps/rest), plus estimated time and calorie burn.
            </div>
          </div>

          <div>
            <b>3) Nutrition targets included</b>
            <div style={{ marginTop: 6, opacity: 0.8, color: t.muted }}>
              Calories range + macros to match your goal (lean / athletic / bulk).
            </div>
          </div>

          <div
            style={{
              border: `1px solid ${t.border}`,
              borderRadius: 16,
              padding: 12,
              background: t.name === "dark" ? "rgba(255,255,255,0.03)" : "rgba(17,17,17,0.02)",
            }}
          >
            <b>Safety note:</b> This is general fitness guidance, not medical advice.
          </div>
        </div>
      </Modal>

      {/* PRICING DETAILS MODAL */}
      <Modal
        t={t}
        open={pricingOpen}
        title={selectedPlan ? `${selectedPlan.name} — details` : "Plan details"}
        onClose={() => setPricingOpen(false)}
        width={560}
      >
        {selectedPlan && (
          <div style={{ display: "grid", gap: 14 }}>
            <div
              style={{
                padding: 16,
                borderRadius: 16,
                border: `1px solid ${t.border}`,
                background:
                  t.name === "dark"
                    ? "radial-gradient(900px 260px at 30% 0%, rgba(139,92,246,0.22), transparent 55%), linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))"
                    : "radial-gradient(900px 260px at 30% 0%, rgba(124,58,237,0.18), transparent 55%), linear-gradient(180deg, rgba(0,0,0,0.02), rgba(0,0,0,0.01))",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                <div>
                  <div style={{ fontWeight: 990, fontSize: 18 }}>
                    {selectedPlan.name} <span style={{ opacity: 0.7, fontWeight: 900 }}>— details</span>
                  </div>
                  <div style={{ marginTop: 6, opacity: 0.8, fontSize: 13 }}>Everything included in this plan</div>
                </div>

                <div
                  style={{
                    padding: "8px 12px",
                    borderRadius: 999,
                    background: t.name === "dark" ? "rgba(139,92,246,0.16)" : "rgba(124,58,237,0.12)",
                    border: `1px solid ${t.border}`,
                    fontWeight: 990,
                    letterSpacing: -0.2,
                  }}
                >
                  {selectedPlan.price}
                </div>
              </div>
            </div>

            <div
              style={{
                border: `1px solid ${t.border}`,
                borderRadius: 16,
                padding: 14,
                background: t.name === "dark" ? "rgba(255,255,255,0.03)" : "rgba(17,17,17,0.02)",
              }}
            >
              <div style={{ fontWeight: 980, marginBottom: 10 }}>✅ Included</div>

              <div style={{ display: "grid", gap: 10 }}>
                {selectedPlan.details.map((d) => (
                  <div
                    key={d}
                    style={{
                      display: "flex",
                      gap: 10,
                      alignItems: "flex-start",
                      padding: "10px 12px",
                      borderRadius: 14,
                      border: `1px solid ${t.border}`,
                      background: t.name === "dark" ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.55)",
                    }}
                  >
                    <div
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 8,
                        display: "grid",
                        placeItems: "center",
                        background: t.grad,
                        color: "#fff",
                        fontWeight: 990,
                        flex: "0 0 auto",
                        marginTop: 1,
                      }}
                    >
                      ✓
                    </div>
                    <div style={{ fontWeight: 900, opacity: 0.92, lineHeight: 1.2 }}>{d}</div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ fontSize: 12, opacity: 0.75, border: `1px dashed ${t.border}`, borderRadius: 14, padding: 12 }}>
              💡 Tip: Start with <b>Free</b>, then upgrade after you try your first plan.
            </div>

            <PrimaryButton
              t={t}
              onClick={goGenerate}
              style={{
                width: "100%",
                padding: "14px 16px",
                fontSize: 14,
                boxShadow: t.name === "dark" ? "0 18px 60px rgba(139,92,246,0.20)" : "0 18px 50px rgba(124,58,237,0.18)",
              }}
            >
              ✨ Generate a plan
            </PrimaryButton>
          </div>
        )}
      </Modal>
    </div>
  );
}
