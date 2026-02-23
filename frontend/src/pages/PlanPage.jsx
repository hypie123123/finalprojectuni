import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useMemo, useState } from "react";
import { useTheme } from "../theme.jsx";

function ButtonPrimary({ t, children, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: t.grad,
        border: "none",
        color: "#fff",
        padding: "10px 14px",
        borderRadius: 999,
        fontWeight: 950,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {children}
    </button>
  );
}

function ButtonGhost({ t, children, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: t.name === "dark" ? "rgba(255,255,255,0.03)" : "rgba(17,17,17,0.03)",
        border: `1px solid ${t.border}`,
        color: t.text,
        padding: "10px 14px",
        borderRadius: 999,
        fontWeight: 900,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {children}
    </button>
  );
}

function Card({ t, title, children, rightTag }) {
  return (
    <div
      style={{
        background:
          t.name === "dark"
            ? "linear-gradient(180deg,#161616,#101010)"
            : `linear-gradient(180deg, ${t.panel}, ${t.panel2})`,
        border: `1px solid ${t.border}`,
        borderRadius: 18,
        padding: 16,
        color: t.text,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 10,
          alignItems: "center",
        }}
      >
        <div style={{ fontWeight: 950 }}>{title}</div>
        {rightTag && (
          <div
            style={{
              fontSize: 12,
              padding: "6px 10px",
              borderRadius: 999,
              border: `1px solid ${t.border}`,
              background: t.name === "dark" ? "rgba(255,255,255,0.03)" : "rgba(17,17,17,0.03)",
              opacity: 0.95,
              color: t.text,
            }}
          >
            {rightTag}
          </div>
        )}
      </div>
      <div style={{ marginTop: 10 }}>{children}</div>
    </div>
  );
}

function estimateWorkoutStats(exercises = [], weightKg = 75, equipment = "none") {
  const parseRestSeconds = (rest) => {
    if (!rest) return 45;
    const m = String(rest).match(/(\d+)\s*s/i);
    if (m) return Number(m[1]);
    const min = String(rest).match(/(\d+)\s*m/i);
    if (min) return Number(min[1]) * 60;
    return 45;
  };

  const totalSets = exercises.reduce((acc, ex) => acc + (Number(ex.sets) || 3), 0);
  const avgRest =
    exercises.length > 0
      ? exercises.reduce((acc, ex) => acc + parseRestSeconds(ex.rest), 0) / exercises.length
      : 45;

  const workSeconds = totalSets * 45;
  const restSeconds = totalSets * avgRest;
  const transitions = exercises.length * 40;

  const totalSeconds = workSeconds + restSeconds + transitions;
  const minutes = Math.max(15, Math.min(Math.round(totalSeconds / 60), 90));

  const MET_MAP = { none: 6.0, dumbbells: 5.5, bands: 5.0, gym: 6.5 };
  const met = MET_MAP[equipment] || 6.0;

  const calories = Math.round(met * weightKg * (minutes / 60));

  return {
    minutes,
    calories: Math.max(120, Math.min(calories, 900)),
  };
}

function DayCard({ t, day, exercises = [], weightKg = 75, equipment = "none" }) {
  const { minutes, calories } = estimateWorkoutStats(exercises, weightKg, equipment);

  return (
    <div
      style={{
        border: `1px solid ${t.border}`,
        borderRadius: 18,
        background: t.name === "dark" ? "rgba(255,255,255,0.03)" : "rgba(17,17,17,0.02)",
        padding: 14,
        color: t.text,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <div style={{ fontWeight: 950, fontSize: 14 }}>{day}</div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <div
            style={{
              fontSize: 12,
              padding: "6px 10px",
              borderRadius: 999,
              border: `1px solid ${t.border}`,
              background: t.name === "dark" ? "rgba(255,255,255,0.03)" : "rgba(17,17,17,0.03)",
              color: t.text,
            }}
          >
            ⏱️ ~{minutes} min
          </div>

          <div
            style={{
              fontSize: 12,
              padding: "6px 10px",
              borderRadius: 999,
              border: `1px solid rgba(139,92,246,0.55)`,
              background: t.name === "dark" ? "rgba(139,92,246,0.14)" : "rgba(124,58,237,0.12)",
              color: t.text,
            }}
          >
            🔥 ~{calories} kcal
          </div>
        </div>
      </div>

      <div style={{ marginTop: 10, display: "grid", gap: 10 }}>
        {exercises.map((ex, idx) => (
          <div
            key={idx}
            style={{
              border: `1px solid ${t.border}`,
              borderRadius: 14,
              padding: 12,
              background: t.name === "dark" ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.65)",
              color: t.text,
            }}
          >
            <div style={{ fontWeight: 950 }}>{ex.name}</div>
            <div style={{ marginTop: 6, fontSize: 13, opacity: 0.85 }}>
              🧩 Sets: <b>{ex.sets}</b> &nbsp;•&nbsp; 🎯 Reps: <b>{ex.reps}</b> &nbsp;•&nbsp; ⏱️ Rest:{" "}
              <b>{ex.rest}</b>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PlanPage() {
  const nav = useNavigate();
  const { state } = useLocation();
  const { t, toggle } = useTheme(); // ✅ must be inside component

  const plan = state?.plan;
  const payload = state?.payload;

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const weekly = useMemo(() => plan?.weekly_workout || plan?.weeklyWorkout || [], [plan]);

  async function regenerate() {
    if (!payload) return;
    setErr("");
    setLoading(true);
    try {
      const newPlan = await api.coachGenerate(payload);
      nav("/plan", { replace: true, state: { plan: newPlan, payload } });
    } catch (e) {
      setErr(e.message || "Failed to regenerate");
    } finally {
      setLoading(false);
    }
  }

  if (!plan) {
    return (
      <div style={{ minHeight: "100vh", background: t.bg, color: t.text, display: "grid", placeItems: "center" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontWeight: 950, fontSize: 20 }}>No plan found</div>
          <div style={{ marginTop: 8, opacity: 0.75 }}>Go back and generate a plan first.</div>
          <div style={{ marginTop: 14 }}>
            <ButtonPrimary t={t} onClick={() => nav("/")}>Home</ButtonPrimary>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: t.bg, color: t.text, padding: 22 }}>
      <div style={{ position: "fixed", inset: 0, background: t.glow, pointerEvents: "none" }} />

      <div style={{ width: "min(1100px, 100%)", margin: "0 auto", position: "relative" }}>
        {/* header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 12, background: t.grad }} />
            <div style={{ fontWeight: 980, fontSize: 18 }}>✅ Your Plan</div>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <ButtonGhost t={t} onClick={toggle} style={{ minWidth: 120 }}>
              {t.name === "dark" ? "🌙 Dark" : "☀️ Light"}
            </ButtonGhost>

            <ButtonGhost t={t} onClick={regenerate} disabled={loading || !payload}>
              {loading ? "Regenerating..." : "Regenerate"}
            </ButtonGhost>
            <ButtonGhost t={t} onClick={() => nav("/")}>Home</ButtonGhost>
          </div>
        </div>

        {plan.profile_summary && <div style={{ marginTop: 10, opacity: 0.85 }}>{plan.profile_summary}</div>}

        {err && (
          <div
            style={{
              marginTop: 12,
              border: `1px solid ${t.border}`,
              borderRadius: 14,
              padding: 12,
              background: "rgba(255,0,0,0.08)",
              fontWeight: 900,
              fontSize: 12,
            }}
          >
            {err}
          </div>
        )}

        {/* top stats */}
        <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Card t={t} title="🔥 Calories" rightTag="Daily target">
            <div style={{ fontSize: 14, opacity: 0.9 }}>
              Target: <b>{plan.calories?.target}</b> kcal
              <div style={{ marginTop: 6, opacity: 0.8 }}>
                Range: {plan.calories?.range_min} – {plan.calories?.range_max}
              </div>
            </div>
            <div style={{ marginTop: 10, fontSize: 13, opacity: 0.85 }}>
              ✅ Use weekly average (daily swings are normal).<br />
              ⚡ If stuck ~2 weeks, adjust 100–150 kcal.
            </div>
          </Card>

          <Card t={t} title="🍽️ Macros" rightTag="grams/day">
            <div style={{ display: "grid", gap: 8, fontSize: 14 }}>
              <div>🥩 Protein: <b>{plan.macros?.protein_g}</b> g</div>
              <div>🍚 Carbs: <b>{plan.macros?.carbs_g}</b> g</div>
              <div>🥑 Fat: <b>{plan.macros?.fat_g}</b> g</div>
            </div>
            <div style={{ marginTop: 10, fontSize: 13, opacity: 0.85 }}>
              ✅ Spread protein across meals.<br />
              ⚡ Carbs around workouts if possible.
            </div>
          </Card>
        </div>

        {/* weekly workout */}
        <div style={{ marginTop: 14 }}>
          <Card t={t} title="🏠 Weekly Home Workout Plan" rightTag="Day-by-day">
            {Array.isArray(weekly) && weekly.length > 0 ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
                {weekly.map((d, idx) => (
                  <DayCard
                    key={idx}
                    t={t}
                    day={d.day}
                    exercises={d.exercises}
                    weightKg={payload?.weight_kg || 75}
                    equipment={payload?.equipment || "none"}
                  />
                ))}
              </div>
            ) : (
              <div style={{ opacity: 0.75 }}>
                No weekly workout found in response. (Check backend JSON keys.)
              </div>
            )}
          </Card>
        </div>

        {/* optional followups */}
        {Array.isArray(plan.follow_up_questions) && plan.follow_up_questions.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <Card t={t} title="❓ Follow-up Questions" rightTag="Optional">
              <div style={{ display: "grid", gap: 8, opacity: 0.9 }}>
                {plan.follow_up_questions.map((q, idx) => (
                  <div key={idx}>📌 {q}</div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
