import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, getToken } from "../api";
import { useTheme } from "../theme.jsx";


function Pill({ t, children, tone = "neutral" }) {
  const styles = {
    neutral: {
      border: t.border,
      bg: t.name === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
      color: t.text,
    },
    good: {
      border: "rgba(34,197,94,0.35)",
      bg: "rgba(34,197,94,0.10)",
      color: t.text,
    },
    pro: {
      border: "rgba(139,92,246,0.40)",
      bg: t.name === "dark" ? "rgba(139,92,246,0.14)" : "rgba(124,58,237,0.10)",
      color: t.text,
    },
    warn: {
      border: "rgba(239,68,68,0.35)",
      bg: "rgba(239,68,68,0.10)",
      color: t.text,
    },
  }[tone];

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "7px 10px",
        borderRadius: 999,
        border: `1px solid ${styles.border}`,
        background: styles.bg,
        color: styles.color,
        fontWeight: 900,
        fontSize: 12,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

function Card({ t, title, right, children, style }) {
  return (
    <div
      style={{
        border: `1px solid ${t.border}`,
        borderRadius: 20,
        padding: 18,
        background:
          t.name === "dark"
            ? "linear-gradient(180deg, rgba(22,22,22,0.92), rgba(12,12,12,0.92))"
            : "linear-gradient(180deg, rgba(255,255,255,0.92), rgba(245,245,250,0.92))",
        boxShadow: t.name === "dark" ? "0 18px 55px rgba(0,0,0,0.55)" : "0 16px 45px rgba(0,0,0,0.10)",
        ...style,
      }}
    >
      {(title || right) && (
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <div style={{ fontWeight: 990, fontSize: 14, opacity: 0.92 }}>{title}</div>
          {right}
        </div>
      )}
      {children && <div style={{ marginTop: title || right ? 14 : 0 }}>{children}</div>}
    </div>
  );
}

function Label({ children }) {
  return <div style={{ fontSize: 12, fontWeight: 950, opacity: 0.85, marginBottom: 6 }}>{children}</div>;
}

function Input({ t, value, onChange, type = "text", placeholder }) {
  return (
    <input
      value={value}
      onChange={onChange}
      type={type}
      placeholder={placeholder}
      style={{
        width: "100%",
        padding: 12,
        borderRadius: 14,
        border: `1px solid ${t.border}`,
        background: t.name === "dark" ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.55)",
        color: t.text,
        outline: "none",
        fontWeight: 850,
      }}
    />
  );
}

function Select({ t, value, onChange, children }) {
  return (
    <select
      value={value}
      onChange={onChange}
      style={{
        width: "100%",
        padding: 12,
        borderRadius: 14,
        border: `1px solid ${t.border}`,
        background: t.name === "dark" ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.55)",
        color: t.text,
        outline: "none",
        fontWeight: 850,
      }}
    >
      {children}
    </select>
  );
}

function Button({ t, children, onClick, disabled, ghost, style, type = "button" }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        border: ghost ? `1px solid ${t.border}` : "none",
        background: ghost
          ? t.name === "dark"
            ? "rgba(255,255,255,0.03)"
            : "rgba(17,17,17,0.03)"
          : t.grad,
        color: ghost ? t.text : "#fff",
        padding: "11px 16px",
        borderRadius: 999,
        fontWeight: 950,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.65 : 1,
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

function fmtDateTime(v) {
  if (!v) return "—";
  try {
    return new Date(v).toLocaleString();
  } catch {
    return String(v);
  }
}
// ----- date helpers -----
function pad2(n) {
  return String(n).padStart(2, "0");
}
function toISODate(y, m, d) {
  if (!y || !m || !d) return "";
  const yy = String(y).slice(0, 4);
  const mm = Number(m);
  const dd = Number(d);
  if (!yy || mm < 1 || mm > 12 || dd < 1 || dd > 31) return "";
  return `${yy}-${pad2(mm)}-${pad2(dd)}`;
}
function fromISODate(iso) {
  if (!iso || typeof iso !== "string" || !iso.includes("-")) return { y: "", m: "", d: "" };
  const [y, m, d] = iso.split("-");
  return { y: y || "", m: m ? String(Number(m)) : "", d: d ? String(Number(d)) : "" };
}

// ----- custom dropdown -----
function FancySelect({ t, value, onChange, options, placeholder = "Not set" }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onDown = (e) => {
      const root = document.getElementById("fancy-select-root");
      if (root && !root.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const label = options.find((o) => o.value === value)?.label || placeholder;

  return (
    <div id="fancy-select-root" style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          width: "100%",
          padding: 12,
          borderRadius: 14,
          border: `1px solid ${t.border}`,
          background: t.name === "dark" ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.55)",
          color: t.text,
          fontWeight: 850,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          cursor: "pointer",
        }}
      >
        <span style={{ opacity: value ? 1 : 0.7 }}>{label}</span>
        <span style={{ opacity: 0.7 }}>▾</span>
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            zIndex: 9999,
            top: "calc(100% + 8px)",
            left: 0,
            right: 0,
            borderRadius: 14,
            border: `1px solid ${t.border}`,
            background: t.name === "dark" ? "rgba(15,15,15,0.98)" : "rgba(255,255,255,0.98)",
            backdropFilter: "blur(10px)",
            overflow: "hidden",
            boxShadow: t.name === "dark" ? "0 18px 60px rgba(0,0,0,0.55)" : "0 18px 60px rgba(0,0,0,0.12)",
          }}
        >
          {options.map((o, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                onChange(o.value || "");
                setOpen(false);
              }}
              style={{
                width: "100%",
                textAlign: "left",
                padding: "12px 14px",
                border: "none",
                background:
                  value === o.value
                    ? t.name === "dark"
                      ? "rgba(139,92,246,0.18)"
                      : "rgba(124,58,237,0.12)"
                    : "transparent",
                color: t.text,
                fontWeight: 900,
                cursor: "pointer",
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const nav = useNavigate();
  const { t } = useTheme();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  const [p, setP] = useState(null);

  // form

    const [planLoading, setPlanLoading] = useState(true);
    const [latestPlan, setLatestPlan] = useState(null);


  const [birthdate, setBirthdate] = useState("");
  const [bdY, setBdY] = useState("");
  const [bdM, setBdM] = useState("");
  const [bdD, setBdD] = useState("");
  const [gender, setGender] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");

  const proLabel = useMemo(() => (p?.is_pro ? "Pro ✅" : "Free"), [p]);

  useEffect(() => {
    if (!getToken()) {
      nav("/");
      return;
    }

    (async () => {
      setErr("");
      setOk("");
      setLoading(true);
      try {
        const res = await api.profileGet();
        setP(res);

      try {
        const lp = await api.latestPlan();
        setLatestPlan(lp);
      } catch {
        setLatestPlan(null); // user has no plan yet
      } finally {
        setPlanLoading(false);
      }


        const bd = res?.birthdate || "";
        setBirthdate(bd);
        const parsed = fromISODate(bd);
        setBdY(parsed.y);
        setBdM(parsed.m);
        setBdD(parsed.d);
        setGender(res?.gender || "");
        setHeightCm(res?.height_cm ? String(res.height_cm) : "");
        setWeightKg(res?.weight_kg ? String(res.weight_kg) : "");
      } catch (e) {
        setErr(e?.message || "Failed to load profile");
      } finally {
        setLoading(false);
      }
    })();
  }, [nav]);

  async function save() {
    setErr("");
    setOk("");
    setSaving(true);

    try {
      const payload = {
        birthdate: toISODate(bdY, bdM, bdD) || null,
        gender: gender || null,
        height_cm: heightCm ? Number(heightCm) : null,
        weight_kg: weightKg ? Number(weightKg) : null,
      };

      const res = await api.profileUpdate(payload);
      setP(res);
      setOk("✅ Profile saved");
      setTimeout(() => setOk(""), 1600);
    } catch (e) {
      setErr(e?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: t.bg, color: t.text }}>
      <div style={{ position: "fixed", inset: 0, background: t.glow, pointerEvents: "none" }} />

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: 22, position: "relative" }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ fontSize: 28 }}>👤</div>
              <div style={{ fontWeight: 990, fontSize: 28 }}>My Profile</div>
            </div>

            <div style={{ marginTop: 6, opacity: 0.8, color: t.muted }}>
              Keep your stats here — your plan generator can auto-fill later.
            </div>

            <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Pill t={t} tone="neutral">📧 {p?.email || "—"}</Pill>
              <Pill t={t} tone={p?.is_pro ? "pro" : "neutral"}>💎 {proLabel}</Pill>
              <Pill t={t} tone="neutral">🔥 Streak: {p?.streak_count ?? 0}</Pill>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <Button t={t} ghost onClick={() => nav("/")}>
              ← Back
            </Button>
          </div>
        </div>

        {/* Alerts */}
        {err && (
          <Card
            t={t}
            title="Error"
            style={{ marginTop: 16, border: "1px solid rgba(239,68,68,0.35)", background: "rgba(239,68,68,0.10)" }}
          >
            <div style={{ fontWeight: 900 }}>⚠️ {err}</div>
          </Card>
        )}

        {ok && (
          <Card
            t={t}
            title="Saved"
            style={{ marginTop: 16, border: "1px solid rgba(34,197,94,0.35)", background: "rgba(34,197,94,0.10)" }}
          >
            <div style={{ fontWeight: 900 }}>{ok}</div>
          </Card>
        )}

        {/* Main Grid */}
        <div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "0.9fr 1.1fr", gap: 14 }}>
            
          {/* Left: Account */}
          <Card
            t={t}
            title="Account"
            right={<Pill t={t} tone={p?.is_pro ? "pro" : "neutral"}>{proLabel}</Pill>}
          >
            {loading ? (
              <div style={{ opacity: 0.8 }}>Loading…</div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <div style={{ opacity: 0.75, fontWeight: 900 }}>Registered</div>
                  <div style={{ fontWeight: 900 }}>{fmtDateTime(p?.created_at)}</div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <div style={{ opacity: 0.75, fontWeight: 900 }}>Last login</div>
                  <div style={{ fontWeight: 900 }}>{fmtDateTime(p?.last_login_at)}</div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <div style={{ opacity: 0.75, fontWeight: 900 }}>Current streak</div>
                  <div style={{ fontWeight: 990, fontSize: 18 }}>{p?.streak_count ?? 0} 🔥</div>
                </div>

                <div style={{ height: 1, background: t.name === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }} />

                <div style={{ opacity: 0.78, color: t.muted, fontSize: 12 }}>
                  Tip: streak updates when you login each day.
                </div>
              </div>
            )}
          </Card>

          {/* Right: Body Stats */}
          <Card
            t={t}
            title="Body stats"
            right={<Pill t={t} tone="neutral">Used for plan personalization</Pill>}
          >
            {loading ? (
              <div style={{ opacity: 0.8 }}>Loading…</div>
            ) : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                   <Label>Birthdate</Label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                    <Input t={t} value={bdD} onChange={(e) => setBdD(e.target.value.replace(/\D/g, ""))} placeholder="DD" />
                    <Input t={t} value={bdM} onChange={(e) => setBdM(e.target.value.replace(/\D/g, ""))} placeholder="MM" />
                    <Input t={t} value={bdY} onChange={(e) => setBdY(e.target.value.replace(/\D/g, ""))} placeholder="YYYY" />
                    </div>
                    </div>

                  <div>
                   <Label>Gender</Label>
                        <FancySelect
                        t={t}
                        value={gender}
                        onChange={setGender}
                        options={[
                            { value: "", label: "Not set" },
                            { value: "male", label: "Male" },
                            { value: "female", label: "Female" },
                            { value: "other", label: "Other" },
                        ]}
                        />
                  </div>

                  <div>
                    <Label>Height (cm)</Label>
                    <Input t={t} value={heightCm} onChange={(e) => setHeightCm(e.target.value)} placeholder="170" />
                  </div>

                  <div>
                    <Label>Weight (kg)</Label>
                    <Input t={t} value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder="80" />
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginTop: 14 }}>
                  <div style={{ fontSize: 12, opacity: 0.75, color: t.muted }}>
                    You can change these anytime. We’ll reuse them in “Generate Plan”.
                  </div>

                  <Button t={t} onClick={save} disabled={saving} style={{ minWidth: 160 }}>
                    {saving ? "Saving..." : "Save changes"}
                  </Button>
                </div>
              </>
            )}
          </Card>
        </div>

        {/* Future hooks */}
        <Card t={t} title="Next upgrades (optional)" style={{ marginTop: 14 }}>
          <div style={{ display: "grid", gap: 8, color: t.muted, opacity: 0.9 }}>
            <div>✅ Auto-fill plan generator with saved height/weight/gender</div>
            <div>✅ Add goals/preferences (fat loss / muscle gain / maintain)</div>
            <div>✅ Add subscription upgrade button (mock)</div>
          </div>
        </Card>

        <Card
  t={t}
  title="Current plan"
  right={
    latestPlan ? (
      <Pill t={t} tone="good">Saved</Pill>
    ) : (
      <Pill t={t} tone="neutral">No plan yet</Pill>
    )
  }
  style={{ marginTop: 14, minHeight: 320 }}
>
  {planLoading ? (
    <div style={{ opacity: 0.8 }}>Loading...</div>
  ) : !latestPlan ? (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
      <div style={{ color: t.muted }}>
        You haven’t generated a plan yet. Generate one and it’ll show here.
      </div>
      <Button t={t} onClick={() => nav("/generate")}>
        Generate Plan
      </Button>
    </div>
  ) : (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Pill t={t}>🎯 Goal: {latestPlan.goal}</Pill>
        <Pill t={t}>📆 {latestPlan.days_per_week}/week</Pill>
        <Pill t={t}>🏋️ {latestPlan.equipment}</Pill>
        <Pill t={t}>⚡ {latestPlan.level}</Pill>
      </div>

      <div
        style={{
          border: `1px solid ${t.border}`,
          borderRadius: 18,
          padding: 16,
          background: t.name === "dark" ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.55)",
        }}
      >
        <div style={{ fontWeight: 980, marginBottom: 10 }}>Weekly preview</div>

        <div style={{ display: "grid", gap: 10 }}>
          {(latestPlan.weekly_plan || []).map((day, idx) => (
            <div
              key={idx}
              style={{
                display: "grid",
                gridTemplateColumns: "180px 1fr",
                gap: 12,
                alignItems: "center",
                paddingBottom: 10,
                borderBottom: idx === (latestPlan.weekly_plan || []).length - 1 ? "none" : `1px solid ${t.border}`,
              }}
            >
              <div style={{ fontWeight: 950 }}>{day.day_name}</div>
              <div style={{ color: t.muted }}>
                {(day.exercises || []).map((e) => e.name).slice(0, 4).join(" • ")}
                {(day.exercises || []).length > 4 ? " • ..." : ""}
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <Button t={t} ghost onClick={() => nav("/plan")}>
            View full plan
          </Button>
          <Button t={t} onClick={() => nav("/generate")}>
            Generate new
          </Button>
        </div>
      </div>
    </div>
  )}
</Card>

      </div>
    </div>
  );
}
