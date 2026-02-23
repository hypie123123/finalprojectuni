import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, getToken } from "../api";
import { useTheme } from "../theme.jsx";

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const round1 = (n) => Math.round(n * 10) / 10;

/** Units conversions **/
const kgToLb = (kg) => kg * 2.2046226218;
const lbToKg = (lb) => lb / 2.2046226218;

const cmToFeetInches = (cm) => {
  const totalIn = cm / 2.54;
  const ft = Math.floor(totalIn / 12);
  const inch = Math.round(totalIn - ft * 12);
  if (inch === 12) return { ft: ft + 1, inch: 0 };
  return { ft, inch };
};
const feetInchesToCm = (ft, inch) => (ft * 12 + inch) * 2.54;

/** ---------- helpers: birthdate -> age ---------- **/
function calcAgeFromBirthdate(isoOrDateLike) {
  if (!isoOrDateLike) return null;
  const d = new Date(isoOrDateLike);
  if (Number.isNaN(d.getTime())) return null;

  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1;
  return age;
}

/** ---------- helpers: local last plan cache ---------- **/
function getLastPlanKey(email) {
  return `homefit_last_plan_${(email || "unknown").toLowerCase()}`;
}
function saveLastPlan(email, plan, payload) {
  try {
    localStorage.setItem(
      getLastPlanKey(email),
      JSON.stringify({
        plan,
        payload,
        saved_at: new Date().toISOString(),
      })
    );
  } catch {}
}

/** ---------- UI Components ---------- **/
function ButtonPrimary({ t, children, onClick, disabled, style }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: t.grad,
        border: "none",
        color: "#fff",
        padding: "13px 18px",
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

function ButtonGhost({ t, children, onClick, disabled, style }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: t.name === "dark" ? "rgba(255,255,255,0.03)" : "rgba(17,17,17,0.03)",
        border: `1px solid ${t.border}`,
        color: t.text,
        padding: "13px 16px",
        borderRadius: 999,
        fontWeight: 900,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.45 : 1,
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

function Choice({ t, title, desc, onPick, active }) {
  return (
    <button
      onClick={onPick}
      style={{
        width: "100%",
        textAlign: "left",
        padding: 16,
        borderRadius: 18,
        background:
          active
            ? t.name === "dark"
              ? "rgba(139,92,246,0.18)"
              : "rgba(124,58,237,0.14)"
            : t.name === "dark"
              ? "rgba(255,255,255,0.03)"
              : "rgba(17,17,17,0.02)",
        color: t.text,
        border: active ? "1px solid rgba(139,92,246,0.65)" : `1px solid ${t.border}`,
        cursor: "pointer",
        transition: "transform .12s ease, border-color .12s ease, background .12s ease",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.02)")}
      onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
    >
      <div style={{ fontWeight: 950, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 16 }}>{title}</span>
        {active && (
          <span
            style={{
              fontSize: 12,
              fontWeight: 950,
              padding: "6px 12px",
              borderRadius: 999,
              background: t.grad,
              color: "#fff",
              boxShadow: t.name === "dark" ? "0 10px 30px rgba(139,92,246,0.18)" : "0 10px 24px rgba(139,92,246,0.22)",
            }}
          >
            Selected
          </span>
        )}
      </div>
      {desc && <div style={{ marginTop: 7, opacity: 0.85, fontSize: 13 }}>{desc}</div>}
    </button>
  );
}

function FieldTitle({ emoji, title, subtitle }) {
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontWeight: 980, fontSize: 20 }}>
        {emoji} {title}
      </div>
      {subtitle && <div style={{ marginTop: 6, fontSize: 13, opacity: 0.78 }}>{subtitle}</div>}
    </div>
  );
}

function PurpleSelect({ t, value, onChange, children, style }) {
  return (
    <select
      value={value}
      onChange={onChange}
      style={{
        width: 360,
        padding: 13,
        borderRadius: 16,
        background: t.name === "dark" ? "#0f0f0f" : "#ffffff",
        color: t.text,
        border: `1px solid rgba(139,92,246,0.55)`,
        outline: "none",
        textAlign: "center",
        cursor: "pointer",
        boxShadow: "0 0 0 3px rgba(139,92,246,0.12)",
        ...style,
      }}
    >
      {children}
    </select>
  );
}

function PurpleInput({ t, value, onChange, placeholder, inputRef, type = "number" }) {
  return (
    <input
      ref={inputRef}
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      style={{
        width: 360,
        padding: 13,
        borderRadius: 16,
        background: t.name === "dark" ? "#0f0f0f" : "#ffffff",
        color: t.text,
        border: `1px solid rgba(139,92,246,0.55)`,
        outline: "none",
        textAlign: "center",
        fontWeight: 900,
        fontSize: 16,
        boxShadow: "0 0 0 3px rgba(139,92,246,0.12)",
      }}
    />
  );
}

function PurpleSlider({ t, min, max, step, value, onChange, left, right }) {
  return (
    <div style={{ width: 460, maxWidth: "100%", margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, opacity: 0.75 }}>
        <span>{left}</span>
        <span>{right}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={onChange} style={{ width: "100%", marginTop: 10, accentColor: "#8b5cf6" }} />
    </div>
  );
}

function UnitsToggle({ t, units, setUnits }) {
  const isDark = t.name === "dark";
  const wrapBg = isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)";
  const wrapBorder = isDark ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.08)";
  const activeBg = t.grad;
  const inactiveText = isDark ? "rgba(255,255,255,0.78)" : "rgba(0,0,0,0.62)";
  const activeText = "#fff";

  return (
    <div style={{ display: "flex", gap: 6, padding: 6, borderRadius: 999, background: wrapBg, border: `1px solid ${wrapBorder}` }}>
      <button
        onClick={() => setUnits("metric")}
        style={{ padding: "9px 12px", borderRadius: 999, border: "none", cursor: "pointer", fontWeight: 950, minWidth: 110, background: units === "metric" ? activeBg : "transparent", color: units === "metric" ? activeText : inactiveText }}
      >
        Cm / Kgs
      </button>
      <button
        onClick={() => setUnits("us")}
        style={{ padding: "9px 12px", borderRadius: 999, border: "none", cursor: "pointer", fontWeight: 950, minWidth: 110, background: units === "us" ? activeBg : "transparent", color: units === "us" ? activeText : inactiveText }}
      >
        Ft / Lbs
      </button>
    </div>
  );
}

/** ---------- Page ---------- **/
export default function GeneratePage() {
  const nav = useNavigate();
  const { t, toggle } = useTheme();
  const isAuthed = !!getToken();

  // profile from backend
  const [me, setMe] = useState(null);
  const [meLoading, setMeLoading] = useState(false);

  // Steps: we build dynamically based on missing profile fields
  const [steps, setSteps] = useState([
    { key: "currentBodyType", label: "🧍 Current body type" },
    { key: "wantedBodyType", label: "✨ Target body type" },
    { key: "timePerDay", label: "⏳ Daily time" },
    { key: "goal", label: "🎯 Goal" },
    // height/weight/age will be inserted depending on missing
    { key: "days", label: "📅 Days/week" },
    { key: "equipment", label: "🏋️ Equipment" },
    { key: "level", label: "🚀 Level" },
  ]);

  const [step, setStep] = useState(0);
  const currentKey = steps[step]?.key;

  const [err, setErr] = useState("");

  // Units
  const [units, setUnits] = useState("metric");

  // Questionnaire choices
  const [currentBodyType, setCurrentBodyType] = useState("average");
  const [wantedBodyType, setWantedBodyType] = useState("toned");
  const [timePerDayMin, setTimePerDayMin] = useState(35);

  const [bodyStyle, setBodyStyle] = useState("athletic");
  const [heightCm, setHeightCm] = useState(null); // IMPORTANT: null means “not set”
  const [weightKg, setWeightKg] = useState(null);
  const [age, setAge] = useState(null);

  const [daysPerWeek, setDaysPerWeek] = useState(4);
  const [equipment, setEquipment] = useState("dumbbells");
  const [level, setLevel] = useState("beginner");

  // US height display
  const [heightFt, setHeightFt] = useState(5);
  const [heightIn, setHeightIn] = useState(7);

  // Slider mirrors
  const [heightSlider, setHeightSlider] = useState(170);
  const [weightSlider, setWeightSlider] = useState(80);

  // Loading
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  const weightRef = useRef(null);

  /** 1) Load /me and prefill (only if logged in) **/
  useEffect(() => {
    let alive = true;

    async function loadMe() {
      if (!isAuthed) return;
      setMeLoading(true);
      setErr("");
      try {
        const res = await api.me(); // expects your backend /me
        if (!alive) return;

        setMe(res);

        // normalize possible fields
        const pHeight = res?.height_cm ?? res?.profile?.height_cm ?? null;
        const pWeight = res?.weight_kg ?? res?.profile?.weight_kg ?? null;

        const birth = res?.birthdate ?? res?.profile?.birthdate ?? res?.dob ?? res?.profile?.dob ?? null;
        const calcAge = calcAgeFromBirthdate(birth);

        // Prefill if present
        if (typeof pHeight === "number") {
          setHeightCm(pHeight);
          setHeightSlider(pHeight);
          const { ft, inch } = cmToFeetInches(pHeight);
          setHeightFt(ft);
          setHeightIn(inch);
        }

        if (typeof pWeight === "number") {
          setWeightKg(pWeight);
          setWeightSlider(pWeight);
        }

        if (typeof calcAge === "number") setAge(calcAge);

        // 2) Build steps based on what’s missing
        const needHeight = !(typeof pHeight === "number" && pHeight >= 120);
        const needWeight = !(typeof pWeight === "number" && pWeight >= 30);
        const needAge = !(typeof calcAge === "number" && calcAge >= 13);

        const base = [
          { key: "currentBodyType", label: "🧍 Current body type" },
          { key: "wantedBodyType", label: "✨ Target body type" },
          { key: "timePerDay", label: "⏳ Daily time" },
          { key: "goal", label: "🎯 Goal" },
        ];

        const mids = [];
        if (needHeight) mids.push({ key: "height", label: "📏 Height" });
        if (needWeight) mids.push({ key: "weight", label: "⚖️ Weight" });
        if (needAge) mids.push({ key: "age", label: "🎂 Age" });

        const tail = [
          { key: "days", label: "📅 Days/week" },
          { key: "equipment", label: "🏋️ Equipment" },
          { key: "level", label: "🚀 Level" },
        ];

        setSteps([...base, ...mids, ...tail]);
        setStep(0);
      } catch (e) {
        // If /me fails, we still allow the flow, but we must ask steps
        setErr(e?.message ? `⚠️ ${e.message}` : "⚠️ Could not load profile");
        setSteps([
          { key: "currentBodyType", label: "🧍 Current body type" },
          { key: "wantedBodyType", label: "✨ Target body type" },
          { key: "timePerDay", label: "⏳ Daily time" },
          { key: "goal", label: "🎯 Goal" },
          { key: "height", label: "📏 Height" },
          { key: "weight", label: "⚖️ Weight" },
          { key: "age", label: "🎂 Age" },
          { key: "days", label: "📅 Days/week" },
          { key: "equipment", label: "🏋️ Equipment" },
          { key: "level", label: "🚀 Level" },
        ]);
      } finally {
        if (alive) setMeLoading(false);
      }
    }

    loadMe();
    return () => {
      alive = false;
    };
  }, [isAuthed]);

  function setUnitsAndSync(nextUnits) {
    setUnits(nextUnits);
    if (typeof heightCm === "number") {
      const { ft, inch } = cmToFeetInches(Number(heightCm));
      setHeightFt(ft);
      setHeightIn(inch);
    }
  }

  function validateStep(k) {
    if (k === "height") {
      const cm = Number(heightCm);
      if (!cm || cm < 120 || cm > 240) return "Height must be 120–240 cm.";
    }
    if (k === "weight") {
      const kg = Number(weightKg);
      if (!kg || kg < 30 || kg > 250) return "Weight must be 30–250 kg.";
    }
    if (k === "age") {
      const a = Number(age);
      if (!a || a < 13 || a > 75) return "Age must be 13–75.";
    }
    if (k === "timePerDay") {
      const tm = Number(timePerDayMin);
      if (!tm || tm < 10 || tm > 120) return "Daily time should be 10–120 minutes.";
    }
    return "";
  }

  function goBack() {
    setErr("");
    setStep((s) => Math.max(s - 1, 0));
  }

  function goNext() {
    const v = validateStep(currentKey);
    if (v) return setErr("⚠️ " + v);

    setErr("");
    setStep((s) => Math.min(s + 1, steps.length - 1));

    setTimeout(() => {
      const nextKey = steps[Math.min(step + 1, steps.length - 1)]?.key;
      if (nextKey === "weight") weightRef.current?.focus?.();
    }, 0);
  }

  const payload = useMemo(
    () => ({
      current_body_type: currentBodyType,
      wanted_body_type: wantedBodyType,
      time_per_day_min: Number(timePerDayMin),

      body_style: bodyStyle,
      height_cm: heightCm == null ? null : Number(heightCm),
      weight_kg: weightKg == null ? null : Number(weightKg),
      age: age == null ? null : Number(age),

      days_per_week: Number(daysPerWeek),
      equipment,
      level,
    }),
    [currentBodyType, wantedBodyType, timePerDayMin, bodyStyle, heightCm, weightKg, age, daysPerWeek, equipment, level]
  );

  async function generate() {
    if (!isAuthed) return setErr("⚠️ Please login/register on the home page first.");

    // validate only what exists in steps
    for (const s of steps) {
      const v = validateStep(s.key);
      if (v) return setErr("⚠️ " + v);
    }

    setErr("");
    setLoading(true);
    setProgress(0);

    const timer = setInterval(() => {
      setProgress((p) => {
        if (p < 40) return p + 2;
        if (p < 70) return p + 1;
        if (p < 92) return p + 0.3;
        return p;
      });
    }, 200);

    try {
      const plan = await api.coachGenerate(payload);

      // ✅ persist last plan for profile + plan page refresh
      const email = me?.email || me?.user?.email || "unknown";
      saveLastPlan(email, plan, payload);

      setProgress(100);
      setTimeout(() => nav("/plan", { state: { plan, payload } }), 350);
    } catch (e) {
      setErr(e?.message || "Generation failed");
    } finally {
      clearInterval(timer);
      setTimeout(() => setLoading(false), 200);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: t.bg, color: t.text, display: "grid", placeItems: "center", padding: 22 }}>
      <div style={{ position: "fixed", inset: 0, background: t.glow, pointerEvents: "none" }} />

      <div style={{ width: "min(920px, 100%)", position: "relative" }}>
        {/* Top bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 14, background: t.grad }} />
            <div style={{ fontWeight: 980, letterSpacing: -0.2, fontSize: 18 }}>HomeFit</div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <UnitsToggle t={t} units={units} setUnits={setUnitsAndSync} />
            <ButtonGhost t={t} onClick={toggle}>{t.name === "dark" ? "🌙 Dark" : "☀️ Light"}</ButtonGhost>
            <ButtonGhost t={t} onClick={() => nav("/")}>✕ Exit</ButtonGhost>
          </div>
        </div>

        {/* Card */}
        <div
          style={{
            background: `linear-gradient(180deg, ${t.panel}, ${t.panel2})`,
            border: `1px solid ${t.border}`,
            borderRadius: 22,
            padding: 22,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <div style={{ fontWeight: 950, fontSize: 14 }}>Step {step + 1}/{steps.length}</div>
            <div style={{ fontSize: 12, opacity: 0.75 }}>{steps[step]?.label}</div>
          </div>

          <div style={{ marginTop: 12, height: 10, borderRadius: 999, background: t.soft, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${((step + 1) / steps.length) * 100}%`, background: t.grad, transition: "width .2s ease" }} />
          </div>

          {/* small hint */}
          {meLoading && (
            <div style={{ marginTop: 10, fontSize: 12, opacity: 0.75 }}>
              Loading your profile… (so we can skip saved questions)
            </div>
          )}

          {/* Content */}
          <div style={{ marginTop: 18 }}>
            {currentKey === "currentBodyType" && (
              <div style={{ display: "grid", gap: 12 }}>
                <FieldTitle emoji="🧍" title="What describes you right now?" subtitle="This helps the plan feel realistic." />
                <Choice t={t} title="🧊 Skinny / Underweight" desc="Low fat + low muscle" active={currentBodyType === "skinny"} onPick={() => setCurrentBodyType("skinny")} />
                <Choice t={t} title="⚖️ Average" desc="Some muscle, some fat (most common)" active={currentBodyType === "average"} onPick={() => setCurrentBodyType("average")} />
                <Choice t={t} title="🧱 Stocky / Overweight" desc="Higher body fat, strength varies" active={currentBodyType === "overweight"} onPick={() => setCurrentBodyType("overweight")} />
                <Choice t={t} title="💪 Muscular" desc="Visible muscle, moderate/low fat" active={currentBodyType === "muscular"} onPick={() => setCurrentBodyType("muscular")} />
              </div>
            )}

            {currentKey === "wantedBodyType" && (
              <div style={{ display: "grid", gap: 12 }}>
                <FieldTitle emoji="✨" title="What body type do you want?" subtitle="This styles the plan (toned vs muscle vs slim)." />
                <Choice t={t} title="✨ Toned" desc="Lean + defined (most common)" active={wantedBodyType === "toned"} onPick={() => setWantedBodyType("toned")} />
                <Choice t={t} title="💪 Athletic" desc="Stronger look + conditioning" active={wantedBodyType === "athletic"} onPick={() => setWantedBodyType("athletic")} />
                <Choice t={t} title="🧊 Slim" desc="More weight-loss focused" active={wantedBodyType === "slim"} onPick={() => setWantedBodyType("slim")} />
                <Choice t={t} title="🏗️ Muscular" desc="Muscle gain focus" active={wantedBodyType === "muscular"} onPick={() => setWantedBodyType("muscular")} />
              </div>
            )}

            {currentKey === "timePerDay" && (
              <div style={{ textAlign: "center", display: "grid", gap: 14, placeItems: "center" }}>
                <FieldTitle emoji="⏳" title="How much free time per day?" subtitle="We tailor workout length to your schedule." />

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                  {[15, 20, 30, 45, 60].map((m) => {
                    const active = timePerDayMin === m;
                    const isDark = t.name === "dark";
                    return (
                      <button
                        key={m}
                        onClick={() => setTimePerDayMin(m)}
                        style={{
                          borderRadius: 999,
                          border: `1px solid ${active ? "rgba(139,92,246,0.45)" : isDark ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.10)"}`,
                          background: active ? t.grad : isDark ? "rgba(255,255,255,0.04)" : "#fff",
                          color: active ? "#fff" : isDark ? "rgba(255,255,255,0.85)" : "rgba(0,0,0,0.75)",
                          padding: "10px 14px",
                          cursor: "pointer",
                          fontWeight: 950,
                        }}
                      >
                        {m} min
                      </button>
                    );
                  })}
                </div>

                <div style={{ width: 460, maxWidth: "100%" }}>
                  <input type="range" min={10} max={120} step={5} value={timePerDayMin} onChange={(e) => setTimePerDayMin(Number(e.target.value))} style={{ width: "100%", accentColor: "#8b5cf6" }} />
                </div>

                <div style={{ fontSize: 12, opacity: 0.8 }}>
                  Selected: <b>{timePerDayMin} min/day</b>
                </div>
              </div>
            )}

            {currentKey === "goal" && (
              <div style={{ display: "grid", gap: 12 }}>
                <FieldTitle emoji="🎯" title="Pick your goal" subtitle="This affects workouts + calories." />
                <Choice t={t} title="🥗 Lean" desc="Fat loss + toned look" active={bodyStyle === "lean"} onPick={() => setBodyStyle("lean")} />
                <Choice t={t} title="💪 Athletic" desc="Balanced strength + conditioning" active={bodyStyle === "athletic"} onPick={() => setBodyStyle("athletic")} />
                <Choice t={t} title="🏗️ Bulk" desc="Muscle gain focus" active={bodyStyle === "bulk"} onPick={() => setBodyStyle("bulk")} />
              </div>
            )}

            {currentKey === "height" && (
              <div style={{ textAlign: "center", display: "grid", gap: 14, placeItems: "center" }}>
                <FieldTitle emoji="📏" title="Your height" subtitle={units === "metric" ? "Select in centimeters" : "Select in feet + inches (we convert)"} />

                {units === "metric" ? (
                  <>
                    <PurpleSelect
                      t={t}
                      value={heightCm ?? ""}
                      onChange={(e) => {
                        const cm = Number(e.target.value);
                        setHeightCm(cm);
                        setHeightSlider(cm);
                        const { ft, inch } = cmToFeetInches(cm);
                        setHeightFt(ft);
                        setHeightIn(inch);
                      }}
                    >
                      <option value="" disabled>
                        Select your height…
                      </option>
                      {Array.from({ length: 121 }, (_, i) => 120 + i).map((h) => (
                        <option key={h} value={h}>
                          {h} cm
                        </option>
                      ))}
                    </PurpleSelect>

                    <PurpleSlider
                      t={t}
                      min={120}
                      max={240}
                      step={1}
                      value={typeof heightCm === "number" ? heightCm : heightSlider}
                      onChange={(e) => {
                        const cm = Number(e.target.value);
                        setHeightSlider(cm);
                        setHeightCm(cm);
                        const { ft, inch } = cmToFeetInches(cm);
                        setHeightFt(ft);
                        setHeightIn(inch);
                      }}
                      left="120 cm"
                      right="240 cm"
                    />
                  </>
                ) : (
                  <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                    <PurpleSelect
                      t={t}
                      value={heightFt}
                      onChange={(e) => {
                        const ft = Number(e.target.value);
                        setHeightFt(ft);
                        const cm = feetInchesToCm(ft, Number(heightIn));
                        setHeightCm(round1(cm));
                        setHeightSlider(round1(cm));
                      }}
                      style={{ width: 175 }}
                    >
                      {Array.from({ length: 5 }, (_, i) => 4 + i).map((ft) => (
                        <option key={ft} value={ft}>
                          {ft} ft
                        </option>
                      ))}
                    </PurpleSelect>

                    <PurpleSelect
                      t={t}
                      value={heightIn}
                      onChange={(e) => {
                        const inch = Number(e.target.value);
                        setHeightIn(inch);
                        const cm = feetInchesToCm(Number(heightFt), inch);
                        setHeightCm(round1(cm));
                        setHeightSlider(round1(cm));
                      }}
                      style={{ width: 175 }}
                    >
                      {Array.from({ length: 12 }, (_, i) => i).map((inch) => (
                        <option key={inch} value={inch}>
                          {inch} in
                        </option>
                      ))}
                    </PurpleSelect>

                    <div style={{ width: "100%", fontSize: 12, opacity: 0.75 }}>
                      Saved as <b>{heightCm ? round1(heightCm) : "—"} cm</b>
                    </div>
                  </div>
                )}
              </div>
            )}

            {currentKey === "weight" && (
              <div style={{ textAlign: "center", display: "grid", gap: 14, placeItems: "center" }}>
                <FieldTitle emoji="⚖️" title="Your weight" subtitle={units === "metric" ? "Kilograms" : "Pounds (we convert)"} />

                {units === "metric" ? (
                  <>
                    <PurpleInput
                      t={t}
                      inputRef={weightRef}
                      value={weightKg ?? ""}
                      onChange={(e) => {
                        const raw = Number(e.target.value || 0);
                        const kg = clamp(raw, 30, 250);
                        setWeightKg(kg);
                        setWeightSlider(kg);
                      }}
                      placeholder="e.g. 80"
                    />
                    <PurpleSlider
                      t={t}
                      min={30}
                      max={250}
                      step={1}
                      value={typeof weightKg === "number" ? weightKg : weightSlider}
                      onChange={(e) => {
                        const kg = Number(e.target.value);
                        setWeightSlider(kg);
                        setWeightKg(kg);
                      }}
                      left="30 kg"
                      right="250 kg"
                    />
                  </>
                ) : (
                  <>
                    <PurpleInput
                      t={t}
                      inputRef={weightRef}
                      value={weightKg == null ? "" : Math.round(kgToLb(Number(weightKg)))}
                      onChange={(e) => {
                        const lb = clamp(Number(e.target.value || 0), 66, 550);
                        const kg = lbToKg(lb);
                        setWeightKg(round1(kg));
                        setWeightSlider(round1(kg));
                      }}
                      placeholder="e.g. 176"
                    />
                    <div style={{ fontSize: 12, opacity: 0.75 }}>
                      Saved as <b>{weightKg ? round1(weightKg) : "—"} kg</b>
                    </div>
                  </>
                )}
              </div>
            )}

            {currentKey === "age" && (
              <div style={{ textAlign: "center", display: "grid", gap: 14, placeItems: "center" }}>
                <FieldTitle emoji="🎂" title="Your age" subtitle="We use this for calorie targets." />

                <PurpleSelect t={t} value={age ?? ""} onChange={(e) => setAge(Number(e.target.value))}>
                  <option value="" disabled>
                    Select your age…
                  </option>
                  {Array.from({ length: 63 }, (_, i) => 13 + i).map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </PurpleSelect>

                <PurpleSlider t={t} min={13} max={75} step={1} value={typeof age === "number" ? age : 22} onChange={(e) => setAge(Number(e.target.value))} left="13" right="75" />
              </div>
            )}

            {currentKey === "days" && (
              <div style={{ display: "grid", gap: 12 }}>
                <FieldTitle emoji="📅" title="Days per week" subtitle="We’ll build your split around this." />
                {[2, 3, 4, 5, 6].map((d) => (
                  <Choice key={d} t={t} title={`📅 ${d} days / week`} desc={d === 4 ? "Most common sweet spot" : d === 3 ? "Simple and effective" : ""} active={Number(daysPerWeek) === d} onPick={() => setDaysPerWeek(d)} />
                ))}
              </div>
            )}

            {currentKey === "equipment" && (
              <div style={{ display: "grid", gap: 12 }}>
                <FieldTitle emoji="🏋️" title="Equipment" subtitle="Choose what you actually have." />
                <Choice t={t} title="🚫 None (Bodyweight)" desc="No equipment needed" active={equipment === "none"} onPick={() => setEquipment("none")} />
                <Choice t={t} title="🏋️ Dumbbells" desc="Best home setup" active={equipment === "dumbbells"} onPick={() => setEquipment("dumbbells")} />
                <Choice t={t} title="🟪 Bands" desc="Joint-friendly resistance" active={equipment === "bands"} onPick={() => setEquipment("bands")} />
                <Choice t={t} title="🏟️ Full Gym" desc="Machines + barbells" active={equipment === "gym"} onPick={() => setEquipment("gym")} />
              </div>
            )}

            {currentKey === "level" && (
              <div style={{ display: "grid", gap: 12 }}>
                <FieldTitle emoji="🚀" title="Training level" subtitle="Last step — click Generate." />
                <Choice t={t} title="🌱 Beginner" desc="Learning form + building consistency" active={level === "beginner"} onPick={() => setLevel("beginner")} />
                <Choice t={t} title="🔥 Intermediate" desc="Solid base, ready for progression" active={level === "intermediate"} onPick={() => setLevel("intermediate")} />
                <Choice t={t} title="⚡ Advanced" desc="Higher volume + intensity" active={level === "advanced"} onPick={() => setLevel("advanced")} />
              </div>
            )}
          </div>

          {/* Error */}
          {err && (
            <div style={{ marginTop: 14, border: `1px solid ${t.border}`, borderRadius: 14, padding: 12, background: "rgba(255,0,0,0.08)", fontSize: 12, fontWeight: 900 }}>
              {err}
            </div>
          )}

          {/* Footer */}
          <div style={{ marginTop: 20, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <ButtonGhost t={t} onClick={goBack} disabled={step === 0 || loading} style={{ minWidth: 130 }}>
              ← Back
            </ButtonGhost>

            {step < steps.length - 1 ? (
              <ButtonPrimary t={t} onClick={goNext} disabled={loading} style={{ minWidth: 160 }}>
                Next →
              </ButtonPrimary>
            ) : (
              <ButtonPrimary t={t} onClick={generate} disabled={loading || !isAuthed} style={{ minWidth: 220 }}>
                {loading ? `Generating… ${Math.round(progress)}%` : "Generate Plan"}
              </ButtonPrimary>
            )}
          </div>

          {/* Loading */}
          {loading && (
            <div style={{ marginTop: 14 }}>
              <div style={{ height: 10, borderRadius: 999, background: t.soft, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${Math.min(progress, 100)}%`, background: t.grad, transition: "width .2s ease" }} />
              </div>
              <div style={{ marginTop: 8, fontSize: 12, opacity: 0.8, textAlign: "center" }}>🤖 Building your plan… {Math.round(progress)}%</div>
            </div>
          )}

          {!isAuthed && (
            <div style={{ marginTop: 12, fontSize: 12, opacity: 0.72, textAlign: "center" }}>
              ⚠️ Login/register on the home page first, then come back here.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
