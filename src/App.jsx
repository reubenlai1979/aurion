import { useState, useEffect, useRef, useCallback } from "react";

// ─── Constants & Data ────────────────────────────────────────────────
const GOLD_BASE = 2347.50;
const SILVER_BASE = 31.24;
const GOLD_HISTORY = Array.from({ length: 30 }, (_, i) => ({
  day: i + 1,
  price: GOLD_BASE + Math.sin(i * 0.3) * 40 + Math.random() * 20 - 10,
}));
const SILVER_HISTORY = Array.from({ length: 30 }, (_, i) => ({
  day: i + 1,
  price: SILVER_BASE + Math.sin(i * 0.25) * 1.5 + Math.random() * 0.8 - 0.4,
}));

const TABS = [
  { id: "home", label: "Home", icon: "⌂" },
  { id: "trade", label: "Trade", icon: "⇄" },
  { id: "portfolio", label: "Portfolio", icon: "◉" },
  { id: "wallet", label: "Wallet", icon: "◈" },
  { id: "profile", label: "Profile", icon: "⦿" },
];

const KYC_STEPS = ["Personal Info", "Identity", "Address", "Review"];

/* ══════════════════════════════════════════════════════════════════════
   UTILITY COMPONENTS
   ══════════════════════════════════════════════════════════════════════ */

const GoldIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="10" fill="url(#goldGrad)" stroke="#C5975B" strokeWidth="1.5" />
    <text x="12" y="16" textAnchor="middle" fill="#1A1612" fontSize="11" fontWeight="700" fontFamily="serif">G</text>
    <defs>
      <linearGradient id="goldGrad" x1="0" y1="0" x2="24" y2="24">
        <stop offset="0%" stopColor="#F2D06B" />
        <stop offset="50%" stopColor="#C5975B" />
        <stop offset="100%" stopColor="#F2D06B" />
      </linearGradient>
    </defs>
  </svg>
);

const SilverIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="10" fill="url(#silverGrad)" stroke="#A8A8A8" strokeWidth="1.5" />
    <text x="12" y="16" textAnchor="middle" fill="#2A2A2A" fontSize="11" fontWeight="700" fontFamily="serif">S</text>
    <defs>
      <linearGradient id="silverGrad" x1="0" y1="0" x2="24" y2="24">
        <stop offset="0%" stopColor="#E8E8E8" />
        <stop offset="50%" stopColor="#A8A8A8" />
        <stop offset="100%" stopColor="#E8E8E8" />
      </linearGradient>
    </defs>
  </svg>
);

const MiniChart = ({ data, color = "#C5975B", width = 120, height = 40 }) => {
  const min = Math.min(...data.map((d) => d.price));
  const max = Math.max(...data.map((d) => d.price));
  const range = max - min || 1;
  const points = data
    .map((d, i) => `${(i / (data.length - 1)) * width},${height - ((d.price - min) / range) * height}`)
    .join(" ");
  const uid = `mc-${color.replace("#", "")}-${Math.random().toString(36).slice(2, 6)}`;
  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={uid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${height} ${points} ${width},${height}`} fill={`url(#${uid})`} />
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

const PriceChart = ({ data }) => {
  const W = 600, H = 200, P = 40;
  const min = Math.min(...data.map((d) => d.price)) - 10;
  const max = Math.max(...data.map((d) => d.price)) + 10;
  const range = max - min;
  const x = (i) => P + (i / (data.length - 1)) * (W - P * 2);
  const y = (v) => H - P - ((v - min) / range) * (H - P * 2);
  const pathD = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(d.price)}`).join(" ");
  const areaD = `${pathD} L${x(data.length - 1)},${H - P} L${P},${H - P} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }}>
      <defs>
        <linearGradient id="chartAreaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C5975B" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#C5975B" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.25, 0.5, 0.75, 1].map((f, i) => (
        <g key={i}>
          <line x1={P} y1={y(min + range * f)} x2={W - P} y2={y(min + range * f)} stroke="#2A2520" strokeWidth="0.5" />
          <text x={P - 6} y={y(min + range * f) + 4} textAnchor="end" fill="#7A7068" fontSize="9" fontFamily="'JetBrains Mono', monospace">
            ${(min + range * f).toFixed(0)}
          </text>
        </g>
      ))}
      <path d={areaD} fill="url(#chartAreaFill)" />
      <path d={pathD} fill="none" stroke="#C5975B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(data.length - 1)} cy={y(data[data.length - 1].price)} r="4" fill="#C5975B" />
      <circle cx={x(data.length - 1)} cy={y(data[data.length - 1].price)} r="8" fill="#C5975B" opacity="0.2">
        <animate attributeName="r" values="6;14;6" dur="2s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.35;0;0.35" dur="2s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
};

/* ══════════════════════════════════════════════════════════════════════
   MODAL OVERLAY
   ══════════════════════════════════════════════════════════════════════ */

const Modal = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 1000, display: "flex",
        alignItems: "flex-end", justifyContent: "center",
        background: "rgba(0,0,0,0.65)", backdropFilter: "blur(10px)",
        animation: "aFadeIn 0.2s ease",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#151210", borderRadius: "28px 28px 0 0", width: "100%",
          maxWidth: 480, maxHeight: "88vh", overflow: "auto",
          padding: "28px 24px 44px", animation: "aSlideUp 0.35s cubic-bezier(.22,1,.36,1)",
          border: "1px solid #2A2520", borderBottom: "none",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ width: 36, height: 4, borderRadius: 2, background: "#2A2520", margin: "0 auto 18px" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
          <h3 style={{ color: "#F5E6D0", fontSize: 19, fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, margin: 0, letterSpacing: "0.3px" }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            style={{
              background: "#2A2520", border: "none", color: "#7A7068", width: 32, height: 32,
              borderRadius: 16, cursor: "pointer", fontSize: 14,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >✕</button>
        </div>
        {children}
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════════════
   AI CHAT ASSISTANT
   ══════════════════════════════════════════════════════════════════════ */

const AIChat = ({ open, onClose }) => {
  const [messages, setMessages] = useState([
    {
      role: "ai",
      text: "Welcome to Aurum AI — your personal gold market analyst. I can surface real-time insights, optimise your portfolio, or execute trades on command. How can I help?",
    },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const chatRef = useRef(null);

  const aiResponses = [
    "Gold is exhibiting a bullish pennant pattern on the 4H chart. The 50-day MA crossed above the 200-day — a classic golden cross — suggesting further upside. I'd watch the $2,380 resistance level.",
    "Given current macro conditions (inflation at 3.1%, real yields negative), a 70/30 gold-to-silver allocation maximises risk-adjusted returns. Shall I rebalance automatically?",
    "Your auto-hedge triggered twice this week, saving you an estimated $127 in downside. The -5% stop-loss threshold appears well-calibrated for current volatility.",
    "Geopolitical risk premia are elevated. Central bank buying (led by PBOC and RBI) hit 290 tonnes last quarter. This structural demand supports a floor around $2,300.",
    "The BNPL plan for your next purchase is interest-free for 3 months on orders above $500. At current prices, $1,000 gets you 0.426 oz — delivered to your vault instantly.",
    "Silver's gold ratio sits at 75:1 vs. the 20-year mean of 65:1. This divergence historically corrects within 6–12 months — a potential tactical opportunity if you're underweight silver.",
  ];

  const sendMessage = () => {
    if (!input.trim()) return;
    setMessages((m) => [...m, { role: "user", text: input }]);
    setInput("");
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMessages((m) => [
        ...m,
        { role: "ai", text: aiResponses[Math.floor(Math.random() * aiResponses.length)] },
      ]);
    }, 1200);
  };

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, typing]);

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed", bottom: 88, right: 16, width: 370, height: 500, zIndex: 999,
        background: "#111", borderRadius: 24, border: "1px solid #2A2520",
        display: "flex", flexDirection: "column",
        boxShadow: "0 24px 80px rgba(0,0,0,0.6)", animation: "aSlideUp 0.35s cubic-bezier(.22,1,.36,1)",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "14px 18px", borderBottom: "1px solid #1E1A16",
          background: "linear-gradient(135deg, #1A1612, #111)",
          display: "flex", alignItems: "center", gap: 10,
        }}
      >
        <div
          style={{
            width: 34, height: 34, borderRadius: "50%",
            background: "linear-gradient(135deg, #C5975B, #F2D06B)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 15, fontWeight: 700, color: "#1A1612",
          }}
        >✦</div>
        <div style={{ flex: 1 }}>
          <div style={{ color: "#F5E6D0", fontSize: 14, fontWeight: 600 }}>Aurum AI</div>
          <div style={{ color: "#4CAF50", fontSize: 10, display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#4CAF50", display: "inline-block" }} />
            Online
          </div>
        </div>
        <button
          onClick={onClose}
          style={{
            background: "transparent", border: "none", color: "#7A7068",
            cursor: "pointer", fontSize: 18, padding: 4,
          }}
        >✕</button>
      </div>

      {/* Messages */}
      <div ref={chatRef} style={{ flex: 1, overflow: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              alignSelf: m.role === "user" ? "flex-end" : "flex-start",
              background:
                m.role === "user"
                  ? "linear-gradient(135deg, #C5975B, #A07840)"
                  : "rgba(255,255,255,0.04)",
              color: m.role === "user" ? "#1A1612" : "#D4C4B0",
              padding: "10px 14px", borderRadius: 18, maxWidth: "82%",
              fontSize: 13, lineHeight: 1.55,
              borderBottomRightRadius: m.role === "user" ? 4 : 18,
              borderBottomLeftRadius: m.role === "ai" ? 4 : 18,
              border: m.role === "ai" ? "1px solid #1E1A16" : "none",
            }}
          >
            {m.text}
          </div>
        ))}
        {typing && (
          <div
            style={{
              alignSelf: "flex-start", background: "rgba(255,255,255,0.04)",
              padding: "10px 18px", borderRadius: 18, borderBottomLeftRadius: 4,
              border: "1px solid #1E1A16", display: "flex", gap: 4,
            }}
          >
            {[0, 1, 2].map((d) => (
              <span
                key={d}
                style={{
                  width: 6, height: 6, borderRadius: "50%", background: "#7A7068",
                  animation: `aDot 1s ${d * 0.15}s infinite`,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Input */}
      <div style={{ padding: "10px 14px", borderTop: "1px solid #1E1A16", display: "flex", gap: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder="Ask about markets, trades..."
          style={{
            flex: 1, background: "#0A0908", border: "1px solid #1E1A16", borderRadius: 14,
            padding: "10px 14px", color: "#F5E6D0", fontSize: 13, outline: "none",
          }}
        />
        <button
          onClick={sendMessage}
          style={{
            background: "linear-gradient(135deg, #C5975B, #F2D06B)", border: "none",
            borderRadius: 14, width: 42, cursor: "pointer", fontSize: 16, color: "#1A1612",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >↑</button>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════════════
   KYC FLOW
   ══════════════════════════════════════════════════════════════════════ */

const KYCFlow = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    firstName: "", lastName: "", dob: "", nationality: "", phone: "", email: "",
    idType: "passport", idNumber: "", address: "", city: "", country: "", zip: "",
  });

  const update = (key, val) => setForm({ ...form, [key]: val });

  const Field = ({ label, field, type = "text", placeholder }) => (
    <div style={{ marginBottom: 16 }}>
      <label style={{ color: "#7A7068", fontSize: 11, marginBottom: 6, display: "block", letterSpacing: "0.8px", textTransform: "uppercase", fontWeight: 500 }}>
        {label}
      </label>
      <input
        type={type} value={form[field]}
        onChange={(e) => update(field, e.target.value)}
        placeholder={placeholder}
        style={{
          width: "100%", background: "#0F0D0A", border: "1px solid #2A2520", borderRadius: 14,
          padding: "13px 16px", color: "#F5E6D0", fontSize: 14, outline: "none",
          boxSizing: "border-box", transition: "border-color 0.2s",
          fontFamily: "'DM Sans', sans-serif",
        }}
        onFocus={(e) => (e.target.style.borderColor = "#C5975B")}
        onBlur={(e) => (e.target.style.borderColor = "#2A2520")}
      />
    </div>
  );

  const steps = [
    /* Step 0 — Personal Info */
    <div key="p">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="First Name" field="firstName" placeholder="John" />
        <Field label="Last Name" field="lastName" placeholder="Doe" />
      </div>
      <Field label="Date of Birth" field="dob" type="date" />
      <Field label="Email Address" field="email" type="email" placeholder="john@example.com" />
      <Field label="Phone Number" field="phone" placeholder="+65 9123 4567" />
    </div>,
    /* Step 1 — Identity */
    <div key="i">
      <label style={{ color: "#7A7068", fontSize: 11, marginBottom: 8, display: "block", textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: 500 }}>
        Document Type
      </label>
      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        {["passport", "nric", "driver"].map((t) => (
          <button
            key={t}
            onClick={() => update("idType", t)}
            style={{
              flex: 1, padding: "11px 0", borderRadius: 12,
              background: form.idType === t ? "linear-gradient(135deg, #C5975B, #A07840)" : "#0F0D0A",
              color: form.idType === t ? "#1A1612" : "#7A7068",
              border: form.idType === t ? "none" : "1px solid #2A2520",
              cursor: "pointer", fontSize: 12, fontWeight: 600,
            }}
          >
            {t === "nric" ? "NRIC" : t === "driver" ? "License" : "Passport"}
          </button>
        ))}
      </div>
      <Field label="Document Number" field="idNumber" placeholder="E1234567X" />
      <div
        style={{
          border: "2px dashed #2A2520", borderRadius: 18, padding: "36px 20px",
          textAlign: "center", cursor: "pointer", transition: "border-color 0.2s",
        }}
      >
        <div style={{ fontSize: 36, marginBottom: 8 }}>📸</div>
        <div style={{ color: "#7A7068", fontSize: 13, fontWeight: 500 }}>Upload front of your document</div>
        <div style={{ color: "#4A4038", fontSize: 11, marginTop: 4 }}>JPG, PNG up to 10 MB</div>
      </div>
    </div>,
    /* Step 2 — Address */
    <div key="a">
      <Field label="Street Address" field="address" placeholder="123 Orchard Road" />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="City" field="city" placeholder="Singapore" />
        <Field label="Postal Code" field="zip" placeholder="238858" />
      </div>
      <Field label="Country" field="country" placeholder="Singapore" />
      <div
        style={{
          border: "2px dashed #2A2520", borderRadius: 18, padding: "36px 20px",
          textAlign: "center", cursor: "pointer",
        }}
      >
        <div style={{ fontSize: 36, marginBottom: 8 }}>📄</div>
        <div style={{ color: "#7A7068", fontSize: 13, fontWeight: 500 }}>Upload proof of address</div>
        <div style={{ color: "#4A4038", fontSize: 11, marginTop: 4 }}>Utility bill or bank statement (last 3 months)</div>
      </div>
    </div>,
    /* Step 3 — Review */
    <div key="r" style={{ color: "#D4C4B0", fontSize: 14 }}>
      {[
        {
          title: "Personal Information",
          rows: [
            ["Name", `${form.firstName} ${form.lastName}`],
            ["Email", form.email || "—"],
            ["Phone", form.phone || "—"],
          ],
        },
        {
          title: "Identity",
          rows: [[`${form.idType.toUpperCase()}`, form.idNumber || "—"]],
        },
        {
          title: "Address",
          rows: [[null, `${form.address || "—"}, ${form.city} ${form.zip}, ${form.country}`]],
        },
      ].map((sec, si) => (
        <div
          key={si}
          style={{
            background: "#0F0D0A", borderRadius: 16, padding: 18, marginBottom: 14,
          }}
        >
          <div style={{ color: "#7A7068", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 12, fontWeight: 500 }}>
            {sec.title}
          </div>
          <div style={{ display: "grid", gap: 8 }}>
            {sec.rows.map(([k, v], ri) =>
              k ? (
                <div key={ri} style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#7A7068" }}>{k}</span>
                  <span>{v}</span>
                </div>
              ) : (
                <div key={ri}>{v}</div>
              )
            )}
          </div>
        </div>
      ))}
      <label
        style={{
          display: "flex", alignItems: "flex-start", gap: 10, marginTop: 8,
          cursor: "pointer", fontSize: 12, color: "#7A7068", lineHeight: 1.5,
        }}
      >
        <input type="checkbox" style={{ accentColor: "#C5975B", marginTop: 3 }} />
        I confirm that all information provided is accurate and agree to the Terms of Service and Privacy Policy.
      </label>
    </div>,
  ];

  return (
    <div style={{
      minHeight: "100vh", background: "#0F0D0A", display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", padding: 24,
    }}>
      <div style={{ width: "100%", maxWidth: 440 }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <GoldIcon size={44} />
          <h2 style={{ color: "#F5E6D0", fontFamily: "'Cormorant Garamond', serif", fontSize: 26, margin: "14px 0 4px", fontWeight: 600 }}>
            Verify Your Identity
          </h2>
          <p style={{ color: "#7A7068", fontSize: 13, margin: 0 }}>Complete KYC to begin trading gold</p>
        </div>

        {/* Stepper */}
        <div style={{ display: "flex", alignItems: "center", gap: 0, marginBottom: 36, padding: "0 20px" }}>
          {KYC_STEPS.map((s, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", flex: i < 3 ? 1 : "none" }}>
              <div
                style={{
                  width: 30, height: 30, borderRadius: 15, display: "flex",
                  alignItems: "center", justifyContent: "center",
                  background: i <= step ? "linear-gradient(135deg, #C5975B, #F2D06B)" : "#1A1612",
                  color: i <= step ? "#1A1612" : "#4A4038", fontSize: 12, fontWeight: 700,
                  border: i <= step ? "none" : "1px solid #2A2520",
                  transition: "all 0.3s", flexShrink: 0,
                }}
              >
                {i < step ? "✓" : i + 1}
              </div>
              {i < 3 && (
                <div
                  style={{
                    flex: 1, height: 2,
                    background: i < step ? "#C5975B" : "#2A2520",
                    transition: "background 0.3s",
                  }}
                />
              )}
            </div>
          ))}
        </div>

        <div style={{ minHeight: 300 }}>{steps[step]}</div>

        <div style={{ display: "flex", gap: 12, marginTop: 28 }}>
          {step > 0 && (
            <button
              onClick={() => setStep(step - 1)}
              style={{
                flex: 1, padding: "14px 0", borderRadius: 14, background: "#1A1612",
                border: "1px solid #2A2520", color: "#7A7068", fontSize: 14,
                fontWeight: 600, cursor: "pointer",
              }}
            >Back</button>
          )}
          <button
            onClick={() => (step < 3 ? setStep(step + 1) : onComplete())}
            style={{
              flex: 2, padding: "14px 0", borderRadius: 14,
              background: "linear-gradient(135deg, #C5975B, #F2D06B)", border: "none",
              color: "#1A1612", fontSize: 14, fontWeight: 700, cursor: "pointer",
              boxShadow: "0 4px 24px rgba(197,151,91,0.3)",
            }}
          >
            {step < 3 ? "Continue" : "Submit Verification"}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════════════
   BIOMETRIC AUTH
   ══════════════════════════════════════════════════════════════════════ */

const BiometricAuth = ({ onSuccess }) => {
  const [phase, setPhase] = useState("idle");
  const [progress, setProgress] = useState(0);

  const startScan = () => {
    setPhase("scanning");
    setProgress(0);
    const iv = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) { clearInterval(iv); setPhase("success"); setTimeout(onSuccess, 900); return 100; }
        return p + 3;
      });
    }, 50);
  };

  return (
    <div
      style={{
        minHeight: "100vh", background: "#0F0D0A", display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", padding: 24,
      }}
    >
      <div style={{ textAlign: "center", maxWidth: 340 }}>
        <div
          style={{
            width: 160, height: 160, borderRadius: "50%", margin: "0 auto 36px",
            background:
              phase === "success"
                ? "radial-gradient(circle, rgba(76,175,80,0.15), transparent 70%)"
                : "radial-gradient(circle, rgba(197,151,91,0.08), transparent 70%)",
            display: "flex", alignItems: "center", justifyContent: "center", position: "relative",
          }}
        >
          <svg width="130" height="130" viewBox="0 0 130 130">
            <circle cx="65" cy="65" r="58" fill="none" stroke="#1E1A16" strokeWidth="2.5" />
            {phase !== "idle" && (
              <circle
                cx="65" cy="65" r="58" fill="none"
                stroke={phase === "success" ? "#4CAF50" : "#C5975B"}
                strokeWidth="3" strokeDasharray={`${progress * 3.64} 364`}
                strokeLinecap="round" transform="rotate(-90 65 65)"
                style={{ transition: "stroke-dasharray 0.08s linear" }}
              />
            )}
          </svg>
          <div style={{ position: "absolute", fontSize: 52, filter: phase === "success" ? "none" : "grayscale(30%)" }}>
            {phase === "success" ? "✓" : "🔐"}
          </div>
        </div>
        <h2
          style={{
            color: phase === "success" ? "#4CAF50" : "#F5E6D0",
            fontFamily: "'Cormorant Garamond', serif", fontSize: 26, margin: "0 0 8px", fontWeight: 600,
          }}
        >
          {phase === "idle" ? "Biometric Login" : phase === "scanning" ? "Verifying..." : "Welcome Back"}
        </h2>
        <p style={{ color: "#7A7068", fontSize: 14, margin: "0 0 36px" }}>
          {phase === "idle" ? "Authenticate to access your vault" : phase === "scanning" ? "Hold still..." : "Identity confirmed"}
        </p>
        {phase === "idle" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <button
              onClick={startScan}
              style={{
                padding: "15px 32px", borderRadius: 16,
                background: "linear-gradient(135deg, #C5975B, #F2D06B)", border: "none",
                color: "#1A1612", fontSize: 15, fontWeight: 700, cursor: "pointer",
                boxShadow: "0 4px 24px rgba(197,151,91,0.3)",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              }}
            >
              Authenticate with Biometrics
            </button>
            <button
              onClick={onSuccess}
              style={{
                padding: "13px 32px", borderRadius: 16, background: "transparent",
                border: "1px solid #2A2520", color: "#7A7068", fontSize: 13, cursor: "pointer",
              }}
            >
              Use PIN instead
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════════════
   MAIN APP
   ══════════════════════════════════════════════════════════════════════ */

export default function AurumGold() {
  const [authState, setAuthState] = useState("kyc");
  const [tab, setTab] = useState("home");
  const [goldPrice, setGoldPrice] = useState(GOLD_BASE);
  const [silverPrice, setSilverPrice] = useState(SILVER_BASE);
  const [modal, setModal] = useState(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [tradeAmount, setTradeAmount] = useState("");
  const [tradeMetal, setTradeMetal] = useState("gold");
  const [bnplMonths, setBnplMonths] = useState(3);
  const [redeemDate, setRedeemDate] = useState("");
  const [redeemTime, setRedeemTime] = useState("");
  const [payMethod, setPayMethod] = useState("bank");
  const [notification, setNotification] = useState(null);
  const [autoHedge, setAutoHedge] = useState(false);
  const [chartPeriod, setChartPeriod] = useState("1M");
  const [sendTo, setSendTo] = useState("");
  const [hedgeThreshold, setHedgeThreshold] = useState("-5%");
  const [hedgeCoverage, setHedgeCoverage] = useState("50%");

  // Portfolio data (recalculated on every price tick)
  const portfolio = {
    goldOz: 3.45, silverOz: 48.2,
    get goldValue() { return this.goldOz * goldPrice; },
    get silverValue() { return this.silverOz * silverPrice; },
    totalInvested: 8200,
    get totalValue() { return this.goldValue + this.silverValue; },
    get pnl() { return this.totalValue - this.totalInvested; },
    get pnlPct() { return ((this.pnl / this.totalInvested) * 100).toFixed(2); },
  };

  // Simulate live prices
  useEffect(() => {
    const iv = setInterval(() => {
      setGoldPrice((p) => +(p + (Math.random() - 0.48) * 1.2).toFixed(2));
      setSilverPrice((p) => +(p + (Math.random() - 0.48) * 0.08).toFixed(2));
    }, 2500);
    return () => clearInterval(iv);
  }, []);

  const showNotif = (msg) => { setNotification(msg); setTimeout(() => setNotification(null), 3000); };
  const exec = (label) => { setModal(null); showNotif(`✓ ${label} completed successfully`); };

  // ─── Auth gates ────────────────────────────────────────
  if (authState === "kyc") return <KYCFlow onComplete={() => setAuthState("biometric")} />;
  if (authState === "biometric") return <BiometricAuth onSuccess={() => setAuthState("app")} />;

  // ─── Trade action definitions ──────────────────────────
  const actions = [
    { id: "buy", label: "Buy", icon: "↗", color: "#4CAF50", desc: "Purchase gold & silver" },
    { id: "sell", label: "Sell", icon: "↙", color: "#EF5350", desc: "Sell your holdings" },
    { id: "bnpl", label: "BNPL", icon: "◫", color: "#C5975B", desc: "Buy now, pay later" },
    { id: "borrow", label: "Borrow", icon: "⊘", color: "#7C8CF8", desc: "Collateralised loan" },
    { id: "send", label: "Send", icon: "➤", color: "#26C6DA", desc: "Send gold to anyone" },
    { id: "hedge", label: "Hedge", icon: "⛊", color: "#FF9800", desc: "Auto-protect portfolio" },
    { id: "redeem", label: "Redeem", icon: "⬡", color: "#AB47BC", desc: "Physical delivery" },
    { id: "payment", label: "Pay", icon: "⊞", color: "#66BB6A", desc: "Manage payments" },
  ];

  /* ─── Shared modal helpers ──────────────────────────── */
  const MetalPicker = () => (
    <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
      {["gold", "silver"].map((m) => (
        <button
          key={m} onClick={() => setTradeMetal(m)}
          style={{
            flex: 1, padding: "10px 0", borderRadius: 12,
            background: tradeMetal === m
              ? m === "gold" ? "linear-gradient(135deg, #C5975B, #F2D06B)" : "linear-gradient(135deg, #A8A8A8, #D8D8D8)"
              : "#0A0908",
            color: tradeMetal === m ? "#1A1612" : "#7A7068",
            border: tradeMetal === m ? "none" : "1px solid #1E1A16",
            cursor: "pointer", fontSize: 13, fontWeight: 600, textTransform: "capitalize",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
          }}
        >
          {m === "gold" ? <GoldIcon size={16} /> : <SilverIcon size={16} />} {m}
        </button>
      ))}
    </div>
  );

  const AmountInput = ({ label = "Amount (USD)" }) => (
    <div style={{ marginBottom: 18 }}>
      <label style={{ color: "#7A7068", fontSize: 11, marginBottom: 6, display: "block", textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: 500 }}>
        {label}
      </label>
      <div style={{ position: "relative" }}>
        <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "#C5975B", fontSize: 22, fontWeight: 700 }}>$</span>
        <input
          type="number" value={tradeAmount}
          onChange={(e) => setTradeAmount(e.target.value)}
          placeholder="0.00"
          style={{
            width: "100%", background: "#0A0908", border: "1px solid #1E1A16", borderRadius: 14,
            padding: "16px 16px 16px 38px", color: "#F5E6D0", fontSize: 26, fontWeight: 700,
            outline: "none", boxSizing: "border-box", fontFamily: "'JetBrains Mono', monospace",
          }}
        />
      </div>
      {tradeAmount && (
        <div style={{ color: "#7A7068", fontSize: 12, marginTop: 6, fontFamily: "'JetBrains Mono', monospace" }}>
          ≈ {(tradeAmount / (tradeMetal === "gold" ? goldPrice : silverPrice)).toFixed(4)} oz {tradeMetal}
        </div>
      )}
    </div>
  );

  const QuickAmts = () => (
    <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
      {[100, 500, 1000, 5000].map((a) => (
        <button
          key={a} onClick={() => setTradeAmount(String(a))}
          style={{
            flex: 1, padding: "8px 0", borderRadius: 10, background: "#0A0908",
            border: tradeAmount === String(a) ? "1px solid #C5975B" : "1px solid #1E1A16",
            color: tradeAmount === String(a) ? "#C5975B" : "#7A7068",
            cursor: "pointer", fontSize: 12, fontWeight: 600,
          }}
        >
          ${a >= 1000 ? `${a / 1000}k` : a}
        </button>
      ))}
    </div>
  );

  const Btn = ({ label, onClick }) => (
    <button
      onClick={onClick}
      style={{
        width: "100%", padding: "15px 0", borderRadius: 16,
        background: "linear-gradient(135deg, #C5975B, #F2D06B)", border: "none",
        color: "#1A1612", fontSize: 15, fontWeight: 700, cursor: "pointer",
        boxShadow: "0 4px 24px rgba(197,151,91,0.25)", marginTop: 8,
        letterSpacing: "0.3px",
      }}
    >
      {label}
    </button>
  );

  const InfoRow = ({ left, right, rightColor }) => (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
      <span style={{ color: "#7A7068" }}>{left}</span>
      <span style={{ color: rightColor || "#F5E6D0", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>{right}</span>
    </div>
  );

  /* ─── Modals ────────────────────────────────────────── */
  const renderModal = () => {
    switch (modal) {
      case "buy":
        return (
          <Modal open title="Buy Precious Metals" onClose={() => setModal(null)}>
            <MetalPicker />
            <AmountInput />
            <QuickAmts />
            <div style={{ background: "#0A0908", borderRadius: 14, padding: 14, marginBottom: 16 }}>
              <InfoRow left="Spot Price" right={`$${(tradeMetal === "gold" ? goldPrice : silverPrice).toFixed(2)}/oz`} rightColor="#C5975B" />
              <InfoRow left="Spread" right="0.3%" />
              {tradeAmount && <InfoRow left="You Receive" right={`${(tradeAmount / (tradeMetal === "gold" ? goldPrice : silverPrice)).toFixed(4)} oz`} rightColor="#4CAF50" />}
            </div>
            <Btn label="Confirm Purchase" onClick={() => exec("Purchase")} />
          </Modal>
        );

      case "sell":
        return (
          <Modal open title="Sell Holdings" onClose={() => setModal(null)}>
            <MetalPicker />
            <div style={{ background: "#0A0908", borderRadius: 14, padding: 14, marginBottom: 18 }}>
              <InfoRow left="Available" right={tradeMetal === "gold" ? `${portfolio.goldOz} oz` : `${portfolio.silverOz} oz`} />
              <InfoRow left="Value" right={`$${(tradeMetal === "gold" ? portfolio.goldValue : portfolio.silverValue).toFixed(2)}`} rightColor="#C5975B" />
            </div>
            <AmountInput />
            <QuickAmts />
            <Btn label="Confirm Sale" onClick={() => exec("Sale")} />
          </Modal>
        );

      case "bnpl":
        return (
          <Modal open title="Buy Now, Pay Later" onClose={() => setModal(null)}>
            <MetalPicker />
            <AmountInput />
            <QuickAmts />
            <label style={{ color: "#7A7068", fontSize: 11, marginBottom: 10, display: "block", textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: 500 }}>
              Instalment Plan
            </label>
            <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
              {[3, 6, 12].map((m) => (
                <button
                  key={m} onClick={() => setBnplMonths(m)}
                  style={{
                    flex: 1, padding: "12px 0", borderRadius: 14, textAlign: "center",
                    background: bnplMonths === m ? "#151210" : "#0A0908",
                    border: bnplMonths === m ? "1px solid #C5975B" : "1px solid #1E1A16",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ color: bnplMonths === m ? "#C5975B" : "#7A7068", fontSize: 18, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>{m}</div>
                  <div style={{ color: "#4A4038", fontSize: 10 }}>months</div>
                </button>
              ))}
            </div>
            {tradeAmount && (
              <div style={{ background: "#0A0908", borderRadius: 14, padding: 14, marginBottom: 16 }}>
                <InfoRow left="Monthly Payment" right={`$${(tradeAmount / bnplMonths).toFixed(2)}`} />
                <div style={{ color: "#4CAF50", fontSize: 11, fontWeight: 600, marginTop: 4 }}>0% interest · No hidden fees</div>
              </div>
            )}
            <Btn label="Start BNPL Plan" onClick={() => exec("BNPL plan")} />
          </Modal>
        );

      case "borrow":
        return (
          <Modal open title="Borrow Against Gold" onClose={() => setModal(null)}>
            <div style={{ background: "#0A0908", borderRadius: 14, padding: 16, marginBottom: 20 }}>
              <div style={{ color: "#7A7068", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 12, fontWeight: 500 }}>Collateral</div>
              <InfoRow left="Gold Holdings" right={`${portfolio.goldOz} oz`} />
              <InfoRow left="Collateral Value" right={`$${portfolio.goldValue.toFixed(2)}`} rightColor="#C5975B" />
              <InfoRow left="Max Loan (70% LTV)" right={`$${(portfolio.goldValue * 0.7).toFixed(2)}`} rightColor="#4CAF50" />
            </div>
            <AmountInput label="Loan Amount (USD)" />
            <div style={{ background: "#0A0908", borderRadius: 14, padding: 14, marginBottom: 16 }}>
              <InfoRow left="Interest Rate" right="5.9% APR" />
              <InfoRow left="Term" right="12 months" />
              {tradeAmount && <InfoRow left="Monthly Repayment" right={`$${(tradeAmount * 1.059 / 12).toFixed(2)}`} rightColor="#C5975B" />}
            </div>
            <Btn label="Request Loan" onClick={() => exec("Loan")} />
          </Modal>
        );

      case "send":
        return (
          <Modal open title="Send Gold" onClose={() => setModal(null)}>
            <MetalPicker />
            <div style={{ marginBottom: 16 }}>
              <label style={{ color: "#7A7068", fontSize: 11, marginBottom: 6, display: "block", textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: 500 }}>
                Recipient
              </label>
              <input
                value={sendTo} onChange={(e) => setSendTo(e.target.value)}
                placeholder="Email, phone, or wallet address"
                style={{
                  width: "100%", background: "#0A0908", border: "1px solid #1E1A16", borderRadius: 14,
                  padding: "13px 16px", color: "#F5E6D0", fontSize: 14, outline: "none", boxSizing: "border-box",
                }}
              />
            </div>
            <AmountInput />
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              {["⚡ Instant", "📅 Scheduled"].map((opt, i) => (
                <button
                  key={i}
                  style={{
                    flex: 1, padding: "10px 0", borderRadius: 12,
                    background: i === 0 ? "#151210" : "#0A0908",
                    border: i === 0 ? "1px solid #C5975B" : "1px solid #1E1A16",
                    color: i === 0 ? "#C5975B" : "#7A7068", cursor: "pointer", fontSize: 12,
                  }}
                >{opt}</button>
              ))}
            </div>
            <Btn label="Send Gold" onClick={() => exec("Transfer")} />
          </Modal>
        );

      case "hedge":
        return (
          <Modal open title="Auto-Hedge" onClose={() => setModal(null)}>
            <p style={{ color: "#7A7068", fontSize: 13, lineHeight: 1.65, marginBottom: 20 }}>
              Auto-hedge monitors your portfolio 24/7 and automatically executes protective trades when prices breach your threshold.
            </p>
            <div
              style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                background: "#0A0908", borderRadius: 14, padding: "14px 16px", marginBottom: 18,
              }}
            >
              <div>
                <div style={{ color: "#F5E6D0", fontSize: 14, fontWeight: 600 }}>Enable Auto-Hedge</div>
                <div style={{ color: "#7A7068", fontSize: 12 }}>Always-on downside protection</div>
              </div>
              <button
                onClick={() => setAutoHedge(!autoHedge)}
                style={{
                  width: 50, height: 28, borderRadius: 14, border: "none", cursor: "pointer",
                  background: autoHedge ? "linear-gradient(135deg, #C5975B, #F2D06B)" : "#2A2520",
                  position: "relative", transition: "background 0.3s",
                }}
              >
                <div
                  style={{
                    width: 22, height: 22, borderRadius: 11, background: "#fff",
                    position: "absolute", top: 3,
                    left: autoHedge ? 25 : 3, transition: "left 0.3s",
                  }}
                />
              </button>
            </div>
            <label style={{ color: "#7A7068", fontSize: 11, marginBottom: 8, display: "block", textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: 500 }}>
              Stop-Loss Threshold
            </label>
            <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
              {["-3%", "-5%", "-10%", "Custom"].map((t) => (
                <button
                  key={t} onClick={() => setHedgeThreshold(t)}
                  style={{
                    flex: 1, padding: "10px 0", borderRadius: 10,
                    background: hedgeThreshold === t ? "#151210" : "#0A0908",
                    border: hedgeThreshold === t ? "1px solid #C5975B" : "1px solid #1E1A16",
                    color: hedgeThreshold === t ? "#C5975B" : "#7A7068",
                    cursor: "pointer", fontSize: 12, fontWeight: 600,
                  }}
                >{t}</button>
              ))}
            </div>
            <label style={{ color: "#7A7068", fontSize: 11, marginBottom: 8, display: "block", textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: 500 }}>
              Portfolio Coverage
            </label>
            <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
              {["25%", "50%", "75%", "100%"].map((t) => (
                <button
                  key={t} onClick={() => setHedgeCoverage(t)}
                  style={{
                    flex: 1, padding: "10px 0", borderRadius: 10,
                    background: hedgeCoverage === t ? "#151210" : "#0A0908",
                    border: hedgeCoverage === t ? "1px solid #C5975B" : "1px solid #1E1A16",
                    color: hedgeCoverage === t ? "#C5975B" : "#7A7068",
                    cursor: "pointer", fontSize: 12, fontWeight: 600,
                  }}
                >{t}</button>
              ))}
            </div>
            <Btn label="Save Configuration" onClick={() => exec("Auto-hedge setup")} />
          </Modal>
        );

      case "redeem":
        return (
          <Modal open title="Redeem Physical Gold" onClose={() => setModal(null)}>
            <MetalPicker />
            <AmountInput label="Amount (oz)" />
            <div style={{ marginBottom: 16 }}>
              <label style={{ color: "#7A7068", fontSize: 11, marginBottom: 6, display: "block", textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: 500 }}>
                Collection Date
              </label>
              <input
                type="date" value={redeemDate} onChange={(e) => setRedeemDate(e.target.value)}
                style={{
                  width: "100%", background: "#0A0908", border: "1px solid #1E1A16", borderRadius: 14,
                  padding: "13px 16px", color: "#F5E6D0", fontSize: 14, outline: "none", boxSizing: "border-box",
                }}
              />
            </div>
            <label style={{ color: "#7A7068", fontSize: 11, marginBottom: 8, display: "block", textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: 500 }}>
              Collection Time
            </label>
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              {["10:00 AM", "12:00 PM", "2:00 PM", "4:00 PM"].map((t) => (
                <button
                  key={t} onClick={() => setRedeemTime(t)}
                  style={{
                    flex: 1, padding: "10px 0", borderRadius: 10,
                    background: redeemTime === t ? "#151210" : "#0A0908",
                    border: redeemTime === t ? "1px solid #C5975B" : "1px solid #1E1A16",
                    color: redeemTime === t ? "#C5975B" : "#7A7068",
                    cursor: "pointer", fontSize: 11, fontWeight: 600,
                  }}
                >{t}</button>
              ))}
            </div>
            <label style={{ color: "#7A7068", fontSize: 11, marginBottom: 8, display: "block", textTransform: "uppercase", letterSpacing: "0.8px", fontWeight: 500 }}>
              Collection Point
            </label>
            <div style={{ background: "#0A0908", borderRadius: 14, padding: 4, marginBottom: 16 }}>
              {[
                { name: "Raffles Place Vault", addr: "1 Raffles Place, #01-01", selected: true },
                { name: "Marina Bay Branch", addr: "10 Bayfront Avenue" },
                { name: "Orchard Centre", addr: "238 Orchard Road, #B1-08" },
              ].map((loc, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex", alignItems: "center", gap: 12, padding: "12px",
                    borderRadius: 12, cursor: "pointer",
                    background: loc.selected ? "rgba(197,151,91,0.06)" : "transparent",
                    border: loc.selected ? "1px solid rgba(197,151,91,0.2)" : "1px solid transparent",
                  }}
                >
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: "#151210", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>
                    📍
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ color: "#F5E6D0", fontSize: 13, fontWeight: 600 }}>{loc.name}</div>
                    <div style={{ color: "#7A7068", fontSize: 11 }}>{loc.addr}</div>
                  </div>
                  {loc.selected && <div style={{ color: "#C5975B", fontSize: 14 }}>✓</div>}
                </div>
              ))}
            </div>
            <Btn label="Schedule Collection" onClick={() => exec("Redemption")} />
          </Modal>
        );

      case "payment":
        return (
          <Modal open title="Payment Methods" onClose={() => setModal(null)}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[
                { id: "bank", icon: "🏦", name: "Bank Transfer", desc: "DBS ****4521", badge: "Primary" },
                { id: "card1", icon: "💳", name: "Visa ****8832", desc: "Expires 09/27" },
                { id: "card2", icon: "💳", name: "Mastercard ****1105", desc: "Expires 03/26" },
                { id: "paynow", icon: "📱", name: "PayNow", desc: "Linked to +65 ****4567" },
              ].map((p) => (
                <button
                  key={p.id} onClick={() => setPayMethod(p.id)}
                  style={{
                    display: "flex", alignItems: "center", gap: 14, padding: "14px 16px",
                    borderRadius: 14, background: payMethod === p.id ? "#151210" : "#0A0908",
                    border: payMethod === p.id ? "1px solid #C5975B" : "1px solid #1E1A16",
                    cursor: "pointer", width: "100%", textAlign: "left",
                  }}
                >
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: "#151210", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>
                    {p.icon}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ color: "#F5E6D0", fontSize: 14, fontWeight: 600 }}>{p.name}</div>
                    <div style={{ color: "#7A7068", fontSize: 12 }}>{p.desc}</div>
                  </div>
                  {p.badge && (
                    <div style={{ background: "rgba(197,151,91,0.12)", color: "#C5975B", fontSize: 10, padding: "3px 8px", borderRadius: 6, fontWeight: 600 }}>
                      {p.badge}
                    </div>
                  )}
                  <div style={{ width: 20, height: 20, borderRadius: 10, border: payMethod === p.id ? "2px solid #C5975B" : "2px solid #2A2520", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {payMethod === p.id && <div style={{ width: 10, height: 10, borderRadius: 5, background: "#C5975B" }} />}
                  </div>
                </button>
              ))}
            </div>
            <button
              style={{
                width: "100%", padding: "13px 0", borderRadius: 14, border: "1px dashed #2A2520",
                background: "transparent", color: "#7A7068", cursor: "pointer", fontSize: 13, marginTop: 14,
              }}
            >+ Add New Payment Method</button>
          </Modal>
        );

      default:
        return null;
    }
  };

  /* ═══════════════════════════════════════════════════════
     TAB: HOME
     ═══════════════════════════════════════════════════════ */
  const HomeTab = () => (
    <div style={{ padding: "0 20px 110px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 0" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 42, height: 42, borderRadius: 21,
              background: "linear-gradient(135deg, #C5975B, #F2D06B)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 17, fontWeight: 700, color: "#1A1612",
              fontFamily: "'Cormorant Garamond', serif",
            }}
          >J</div>
          <div>
            <div style={{ color: "#7A7068", fontSize: 12 }}>Good morning</div>
            <div style={{ color: "#F5E6D0", fontSize: 16, fontWeight: 600 }}>John Doe</div>
          </div>
        </div>
        <button
          style={{
            width: 40, height: 40, borderRadius: 12, background: "#151210",
            border: "1px solid #1E1A16", color: "#7A7068", cursor: "pointer",
            fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >🔔</button>
      </div>

      {/* Portfolio Card */}
      <div
        style={{
          background: "linear-gradient(160deg, #1A1612 0%, #201B16 50%, #1A1612 100%)",
          borderRadius: 24, padding: 26, marginBottom: 22,
          border: "1px solid #2A2520", position: "relative", overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute", top: -40, right: -40, width: 140, height: 140,
            borderRadius: "50%", background: "radial-gradient(circle, rgba(197,151,91,0.1), transparent 70%)",
          }}
        />
        <div style={{ position: "absolute", bottom: -20, left: -20, width: 80, height: 80, borderRadius: "50%", background: "radial-gradient(circle, rgba(197,151,91,0.06), transparent 70%)" }} />
        <div style={{ color: "#7A7068", fontSize: 11, textTransform: "uppercase", letterSpacing: "1px", marginBottom: 8, fontWeight: 500 }}>
          Total Portfolio Value
        </div>
        <div
          style={{
            color: "#F5E6D0", fontSize: 38, fontWeight: 600,
            fontFamily: "'Cormorant Garamond', serif", letterSpacing: "-0.5px", marginBottom: 6,
          }}
        >
          ${portfolio.totalValue.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              color: portfolio.pnl >= 0 ? "#4CAF50" : "#EF5350", fontSize: 14, fontWeight: 600,
              fontFamily: "'JetBrains Mono', monospace",
            }}
          >
            {portfolio.pnl >= 0 ? "+" : ""}${portfolio.pnl.toFixed(2)} ({portfolio.pnlPct}%)
          </span>
          <span style={{ color: "#4A4038", fontSize: 12 }}>all time</span>
        </div>
      </div>

      {/* Live Prices */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 26 }}>
        {[
          { metal: "Gold", icon: <GoldIcon size={22} />, price: goldPrice, base: GOLD_BASE, data: GOLD_HISTORY, color: "#C5975B" },
          { metal: "Silver", icon: <SilverIcon size={22} />, price: silverPrice, base: SILVER_BASE, data: SILVER_HISTORY, color: "#A8A8A8" },
        ].map((m) => {
          const change = ((m.price - m.base) / m.base * 100).toFixed(2);
          return (
            <div key={m.metal} style={{ background: "#151210", borderRadius: 20, padding: 16, border: "1px solid #1E1A16" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                {m.icon}
                <span style={{ color: "#7A7068", fontSize: 13, fontWeight: 500 }}>{m.metal}</span>
                <div
                  style={{
                    marginLeft: "auto", width: 6, height: 6, borderRadius: 3,
                    background: "#4CAF50", boxShadow: "0 0 8px rgba(76,175,80,0.5)",
                    animation: "aPulse 2s infinite",
                  }}
                />
              </div>
              <div style={{ color: "#F5E6D0", fontSize: 20, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                ${m.price.toFixed(2)}
              </div>
              <div style={{ color: parseFloat(change) >= 0 ? "#4CAF50" : "#EF5350", fontSize: 12, fontWeight: 600, marginBottom: 10, fontFamily: "'JetBrains Mono', monospace" }}>
                {parseFloat(change) >= 0 ? "+" : ""}{change}%
              </div>
              <MiniChart data={m.data} color={m.color} width={130} height={36} />
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ color: "#7A7068", fontSize: 11, textTransform: "uppercase", letterSpacing: "1px", marginBottom: 12, fontWeight: 500 }}>
          Quick Actions
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
          {actions.map((a) => (
            <button
              key={a.id} onClick={() => setModal(a.id)}
              style={{
                background: "#151210", borderRadius: 16, padding: "14px 0",
                border: "1px solid #1E1A16", cursor: "pointer", textAlign: "center",
                transition: "border-color 0.2s, transform 0.15s",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#3A3530"; e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#1E1A16"; e.currentTarget.style.transform = "none"; }}
            >
              <div
                style={{
                  width: 36, height: 36, borderRadius: 10, margin: "0 auto 8px",
                  background: `${a.color}14`, display: "flex", alignItems: "center",
                  justifyContent: "center", color: a.color, fontSize: 16,
                }}
              >{a.icon}</div>
              <div style={{ color: "#D4C4B0", fontSize: 11, fontWeight: 600 }}>{a.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ color: "#7A7068", fontSize: 11, textTransform: "uppercase", letterSpacing: "1px", fontWeight: 500 }}>Recent Activity</div>
          <button style={{ background: "none", border: "none", color: "#C5975B", fontSize: 12, cursor: "pointer", fontWeight: 600 }}>See all</button>
        </div>
        {[
          { type: "Bought Gold", amount: "+0.25 oz", value: "$586.88", time: "2h ago", icon: "↗", color: "#4CAF50" },
          { type: "Auto-Hedge Trigger", amount: "Sold 0.1 oz", value: "$234.75", time: "5h ago", icon: "⛊", color: "#FF9800" },
          { type: "BNPL Payment", amount: "3/6 paid", value: "$166.67", time: "1d ago", icon: "◫", color: "#C5975B" },
          { type: "Received Silver", amount: "+10 oz", value: "$312.40", time: "2d ago", icon: "➤", color: "#26C6DA" },
          { type: "Borrowed USD", amount: "Gold collateral", value: "$3,200", time: "5d ago", icon: "⊘", color: "#7C8CF8" },
        ].map((tx, i) => (
          <div
            key={i}
            style={{
              display: "flex", alignItems: "center", gap: 14, padding: "13px 0",
              borderTop: i > 0 ? "1px solid #1A1612" : "none",
            }}
          >
            <div
              style={{
                width: 40, height: 40, borderRadius: 12, background: `${tx.color}12`,
                display: "flex", alignItems: "center", justifyContent: "center",
                color: tx.color, fontSize: 16,
              }}
            >{tx.icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: "#F5E6D0", fontSize: 14, fontWeight: 500 }}>{tx.type}</div>
              <div style={{ color: "#7A7068", fontSize: 12 }}>{tx.time}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ color: "#F5E6D0", fontSize: 14, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>{tx.value}</div>
              <div style={{ color: "#7A7068", fontSize: 11 }}>{tx.amount}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  /* ═══════════════════════════════════════════════════════
     TAB: TRADE
     ═══════════════════════════════════════════════════════ */
  const TradeTab = () => (
    <div style={{ padding: "0 20px 110px" }}>
      <h2 style={{ color: "#F5E6D0", fontFamily: "'Cormorant Garamond', serif", fontSize: 24, margin: "18px 0 22px", fontWeight: 600 }}>
        Trade
      </h2>
      {/* Chart */}
      <div style={{ background: "#151210", borderRadius: 22, padding: 22, marginBottom: 22, border: "1px solid #1E1A16" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <GoldIcon size={20} />
              <span style={{ color: "#7A7068", fontSize: 13 }}>Gold / USD</span>
            </div>
            <div style={{ color: "#F5E6D0", fontSize: 30, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
              ${goldPrice.toFixed(2)}
            </div>
            <div style={{ color: "#4CAF50", fontSize: 13, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>
              +${(goldPrice - GOLD_BASE).toFixed(2)} ({((goldPrice - GOLD_BASE) / GOLD_BASE * 100).toFixed(2)}%)
            </div>
          </div>
          <div style={{ display: "flex", gap: 3 }}>
            {["1D", "1W", "1M", "3M", "1Y", "ALL"].map((p) => (
              <button
                key={p} onClick={() => setChartPeriod(p)}
                style={{
                  padding: "5px 9px", borderRadius: 8,
                  background: chartPeriod === p ? "rgba(197,151,91,0.12)" : "transparent",
                  color: chartPeriod === p ? "#C5975B" : "#4A4038",
                  border: "none", cursor: "pointer", fontSize: 11, fontWeight: 600,
                }}
              >{p}</button>
            ))}
          </div>
        </div>
        <PriceChart data={GOLD_HISTORY} />
      </div>
      {/* Actions Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {actions.map((a) => (
          <button
            key={a.id} onClick={() => setModal(a.id)}
            style={{
              background: "#151210", borderRadius: 18, padding: 18,
              border: "1px solid #1E1A16", cursor: "pointer", textAlign: "left",
              transition: "all 0.2s",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = a.color + "50"; e.currentTarget.style.transform = "translateY(-2px)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#1E1A16"; e.currentTarget.style.transform = "none"; }}
          >
            <div
              style={{
                width: 42, height: 42, borderRadius: 12, marginBottom: 12,
                background: `${a.color}14`, display: "flex", alignItems: "center",
                justifyContent: "center", color: a.color, fontSize: 18,
              }}
            >{a.icon}</div>
            <div style={{ color: "#F5E6D0", fontSize: 15, fontWeight: 600, marginBottom: 3 }}>{a.label}</div>
            <div style={{ color: "#7A7068", fontSize: 11, lineHeight: 1.4 }}>{a.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );

  /* ═══════════════════════════════════════════════════════
     TAB: PORTFOLIO
     ═══════════════════════════════════════════════════════ */
  const PortfolioTab = () => (
    <div style={{ padding: "0 20px 110px" }}>
      <h2 style={{ color: "#F5E6D0", fontFamily: "'Cormorant Garamond', serif", fontSize: 24, margin: "18px 0 22px", fontWeight: 600 }}>
        Portfolio
      </h2>
      {/* Allocation */}
      <div
        style={{
          background: "#151210", borderRadius: 22, padding: 24, marginBottom: 20,
          border: "1px solid #1E1A16", display: "flex", alignItems: "center", gap: 24,
        }}
      >
        <svg width="100" height="100" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" fill="none" stroke="#1E1A16" strokeWidth="12" />
          <circle
            cx="50" cy="50" r="40" fill="none" stroke="#C5975B" strokeWidth="12"
            strokeDasharray={`${(portfolio.goldValue / portfolio.totalValue) * 251} 251`}
            strokeLinecap="round" transform="rotate(-90 50 50)"
          />
          <circle
            cx="50" cy="50" r="40" fill="none" stroke="#A8A8A8" strokeWidth="12"
            strokeDasharray={`${(portfolio.silverValue / portfolio.totalValue) * 251} 251`}
            strokeDashoffset={`-${(portfolio.goldValue / portfolio.totalValue) * 251}`}
            strokeLinecap="round" transform="rotate(-90 50 50)"
          />
          <text x="50" y="47" textAnchor="middle" fill="#F5E6D0" fontSize="13" fontWeight="700" fontFamily="'JetBrains Mono', monospace">
            ${(portfolio.totalValue / 1000).toFixed(1)}k
          </text>
          <text x="50" y="60" textAnchor="middle" fill="#7A7068" fontSize="8" letterSpacing="1">TOTAL</text>
        </svg>
        <div style={{ flex: 1 }}>
          {[
            { label: "Gold", value: portfolio.goldValue, oz: portfolio.goldOz, color: "#C5975B", pct: (portfolio.goldValue / portfolio.totalValue * 100).toFixed(0) },
            { label: "Silver", value: portfolio.silverValue, oz: portfolio.silverOz, color: "#A8A8A8", pct: (portfolio.silverValue / portfolio.totalValue * 100).toFixed(0) },
          ].map((item, i) => (
            <div
              key={i}
              style={{
                display: "flex", alignItems: "center", gap: 10, padding: "10px 0",
                borderTop: i > 0 ? "1px solid #1E1A16" : "none",
              }}
            >
              <div style={{ width: 8, height: 8, borderRadius: 4, background: item.color }} />
              <div style={{ flex: 1 }}>
                <div style={{ color: "#F5E6D0", fontSize: 13, fontWeight: 600 }}>{item.label} <span style={{ color: "#4A4038", fontWeight: 400 }}>{item.pct}%</span></div>
                <div style={{ color: "#7A7068", fontSize: 11 }}>{item.oz} oz</div>
              </div>
              <div style={{ color: "#F5E6D0", fontSize: 14, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>
                ${item.value.toFixed(2)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 22 }}>
        {[
          { label: "Invested", value: `$${portfolio.totalInvested.toLocaleString()}` },
          { label: "P&L", value: `${portfolio.pnl >= 0 ? "+" : ""}$${portfolio.pnl.toFixed(2)}`, color: portfolio.pnl >= 0 ? "#4CAF50" : "#EF5350" },
          { label: "Return", value: `${portfolio.pnlPct}%`, color: portfolio.pnl >= 0 ? "#4CAF50" : "#EF5350" },
          { label: "Auto-Hedge", value: autoHedge ? "Active" : "Off", color: autoHedge ? "#4CAF50" : "#7A7068" },
        ].map((s, i) => (
          <div key={i} style={{ background: "#151210", borderRadius: 16, padding: 16, border: "1px solid #1E1A16" }}>
            <div style={{ color: "#7A7068", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 6, fontWeight: 500 }}>{s.label}</div>
            <div style={{ color: s.color || "#F5E6D0", fontSize: 18, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Active BNPL */}
      <div style={{ color: "#7A7068", fontSize: 11, textTransform: "uppercase", letterSpacing: "1px", marginBottom: 12, fontWeight: 500 }}>Active Plans</div>
      <div style={{ background: "#151210", borderRadius: 18, padding: 18, border: "1px solid #1E1A16" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ color: "#F5E6D0", fontSize: 14, fontWeight: 600 }}>BNPL — 1.0 oz Gold</div>
          <div style={{ color: "#C5975B", fontSize: 12, fontWeight: 600 }}>3/6 paid</div>
        </div>
        <div style={{ background: "#0A0908", borderRadius: 8, height: 6, overflow: "hidden", marginBottom: 10 }}>
          <div
            style={{
              width: "50%", height: "100%",
              background: "linear-gradient(90deg, #C5975B, #F2D06B)", borderRadius: 8,
            }}
          />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
          <span style={{ color: "#7A7068" }}>Next: $166.67 on Mar 1</span>
          <span style={{ color: "#4A4038" }}>$500.01 left</span>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════════════════════════════════════════
     TAB: WALLET
     ═══════════════════════════════════════════════════════ */
  const WalletTab = () => (
    <div style={{ padding: "0 20px 110px" }}>
      <h2 style={{ color: "#F5E6D0", fontFamily: "'Cormorant Garamond', serif", fontSize: 24, margin: "18px 0 22px", fontWeight: 600 }}>
        Wallet
      </h2>
      {/* Cash Balance */}
      <div
        style={{
          background: "linear-gradient(160deg, #1A1612, #201B16)", borderRadius: 22, padding: 24,
          marginBottom: 22, border: "1px solid #2A2520",
        }}
      >
        <div style={{ color: "#7A7068", fontSize: 11, textTransform: "uppercase", letterSpacing: "1px", marginBottom: 8, fontWeight: 500 }}>Cash Balance</div>
        <div style={{ color: "#F5E6D0", fontSize: 34, fontWeight: 600, fontFamily: "'Cormorant Garamond', serif", marginBottom: 18 }}>$2,450.00</div>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            style={{
              flex: 1, padding: "11px 0", borderRadius: 14,
              background: "linear-gradient(135deg, #C5975B, #F2D06B)", border: "none",
              color: "#1A1612", fontWeight: 700, cursor: "pointer", fontSize: 13,
            }}
          >Deposit</button>
          <button
            style={{
              flex: 1, padding: "11px 0", borderRadius: 14, background: "#0A0908",
              border: "1px solid #1E1A16", color: "#7A7068", fontWeight: 600, cursor: "pointer", fontSize: 13,
            }}
          >Withdraw</button>
        </div>
      </div>

      {/* Payment Methods */}
      <div style={{ color: "#7A7068", fontSize: 11, textTransform: "uppercase", letterSpacing: "1px", marginBottom: 12, fontWeight: 500 }}>Linked Accounts</div>
      {[
        { icon: "🏦", name: "DBS Savings Account", desc: "****4521", connected: true },
        { icon: "💳", name: "Visa Platinum", desc: "****8832", connected: true },
        { icon: "💳", name: "Mastercard", desc: "****1105", connected: true },
        { icon: "📱", name: "PayNow", desc: "+65 ****4567", connected: true },
      ].map((p, i) => (
        <div
          key={i}
          style={{
            display: "flex", alignItems: "center", gap: 14, padding: "14px 16px",
            background: "#151210", borderRadius: 16, marginBottom: 8, border: "1px solid #1E1A16",
          }}
        >
          <div style={{ width: 40, height: 40, borderRadius: 12, background: "#0A0908", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>
            {p.icon}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ color: "#F5E6D0", fontSize: 14, fontWeight: 500 }}>{p.name}</div>
            <div style={{ color: "#7A7068", fontSize: 12 }}>{p.desc}</div>
          </div>
          <div style={{ width: 8, height: 8, borderRadius: 4, background: p.connected ? "#4CAF50" : "#EF5350" }} />
        </div>
      ))}
      <button
        onClick={() => setModal("payment")}
        style={{
          width: "100%", padding: "13px 0", borderRadius: 14, border: "1px dashed #2A2520",
          background: "transparent", color: "#7A7068", cursor: "pointer", fontSize: 13, marginTop: 4,
        }}
      >+ Add Payment Method</button>

      {/* Active Loan */}
      <div style={{ color: "#7A7068", fontSize: 11, textTransform: "uppercase", letterSpacing: "1px", margin: "26px 0 12px", fontWeight: 500 }}>Active Loan</div>
      <div style={{ background: "#151210", borderRadius: 18, padding: 18, border: "1px solid #1E1A16" }}>
        <InfoRow left="Outstanding" right="$3,200.00" />
        <InfoRow left="Collateral (2.0 oz Gold)" right={`$${(2 * goldPrice).toFixed(2)}`} rightColor="#C5975B" />
        <InfoRow left="LTV Ratio" right={`${((3200 / (2 * goldPrice)) * 100).toFixed(1)}%`} rightColor="#4CAF50" />
        <InfoRow left="Next Payment" right="$283.33 — Mar 15" />
      </div>
    </div>
  );

  /* ═══════════════════════════════════════════════════════
     TAB: PROFILE
     ═══════════════════════════════════════════════════════ */
  const ProfileTab = () => (
    <div style={{ padding: "0 20px 110px" }}>
      <div style={{ textAlign: "center", padding: "26px 0 22px" }}>
        <div
          style={{
            width: 76, height: 76, borderRadius: 38, margin: "0 auto 14px",
            background: "linear-gradient(135deg, #C5975B, #F2D06B)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 30, fontWeight: 700, color: "#1A1612",
            fontFamily: "'Cormorant Garamond', serif",
          }}
        >JD</div>
        <div style={{ color: "#F5E6D0", fontSize: 20, fontWeight: 600 }}>John Doe</div>
        <div style={{ color: "#7A7068", fontSize: 13, marginTop: 2 }}>john.doe@email.com</div>
        <div
          style={{
            display: "inline-flex", alignItems: "center", gap: 4, marginTop: 10,
            padding: "5px 14px", borderRadius: 20,
            background: "rgba(76,175,80,0.08)", color: "#4CAF50",
            fontSize: 11, fontWeight: 600,
          }}
        >✓ KYC Verified</div>
      </div>
      {[
        {
          section: "Account",
          items: [
            { icon: "👤", label: "Personal Information" },
            { icon: "🔐", label: "Security & Biometrics" },
            { icon: "🔔", label: "Notifications" },
          ],
        },
        {
          section: "Trading",
          items: [
            { icon: "⛊", label: "Auto-Hedge Settings", badge: autoHedge ? "Active" : "Off" },
            { icon: "📊", label: "Trade History" },
            { icon: "📄", label: "Statements & Tax" },
          ],
        },
        {
          section: "Support",
          items: [
            { icon: "💬", label: "Help Centre" },
            { icon: "📞", label: "Contact Support" },
            { icon: "📋", label: "Terms & Privacy" },
          ],
        },
      ].map((sec, si) => (
        <div key={si} style={{ marginBottom: 22 }}>
          <div style={{ color: "#7A7068", fontSize: 11, textTransform: "uppercase", letterSpacing: "1px", marginBottom: 10, fontWeight: 500 }}>
            {sec.section}
          </div>
          <div style={{ background: "#151210", borderRadius: 18, overflow: "hidden", border: "1px solid #1E1A16" }}>
            {sec.items.map((item, i) => (
              <div
                key={i}
                style={{
                  display: "flex", alignItems: "center", gap: 14, padding: "15px 16px",
                  borderTop: i > 0 ? "1px solid #0A0908" : "none", cursor: "pointer",
                }}
              >
                <span style={{ fontSize: 18 }}>{item.icon}</span>
                <span style={{ color: "#D4C4B0", fontSize: 14, flex: 1 }}>{item.label}</span>
                {item.badge && (
                  <span
                    style={{
                      fontSize: 11, padding: "3px 10px", borderRadius: 8,
                      background: item.badge === "Active" ? "rgba(76,175,80,0.08)" : "rgba(122,112,104,0.08)",
                      color: item.badge === "Active" ? "#4CAF50" : "#7A7068", fontWeight: 600,
                    }}
                  >{item.badge}</span>
                )}
                <span style={{ color: "#3A3530", fontSize: 16 }}>›</span>
              </div>
            ))}
          </div>
        </div>
      ))}
      <button
        style={{
          width: "100%", padding: "14px 0", borderRadius: 16, background: "#151210",
          border: "1px solid rgba(239,83,80,0.2)", color: "#EF5350", cursor: "pointer",
          fontSize: 14, fontWeight: 600,
        }}
      >Sign Out</button>
    </div>
  );

  /* ═══════════════════════════════════════════════════════
     RENDER
     ═══════════════════════════════════════════════════════ */
  const tabContent = { home: <HomeTab />, trade: <TradeTab />, portfolio: <PortfolioTab />, wallet: <WalletTab />, profile: <ProfileTab /> };

  return (
    <div
      style={{
        minHeight: "100vh", background: "#0A0908",
        fontFamily: "'DM Sans', sans-serif", maxWidth: 480,
        margin: "0 auto", position: "relative",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0A0908; margin: 0; }
        ::-webkit-scrollbar { width: 0; }
        input::placeholder { color: #3A3530; }
        input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(0.5); }
        @keyframes aFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes aSlideUp { from { transform: translateY(40px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes aPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        @keyframes aDot { 0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); } 40% { opacity: 1; transform: scale(1.1); } }
      `}</style>

      {/* Notification */}
      {notification && (
        <div
          style={{
            position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)",
            zIndex: 2000, background: "#151210", border: "1px solid rgba(197,151,91,0.25)",
            borderRadius: 16, padding: "12px 22px", color: "#F5E6D0", fontSize: 14,
            fontWeight: 600, boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
            animation: "aSlideUp 0.3s ease", display: "flex", alignItems: "center", gap: 8,
          }}
        >
          <div style={{ width: 20, height: 20, borderRadius: 10, background: "rgba(76,175,80,0.15)", color: "#4CAF50", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11 }}>✓</div>
          {notification}
        </div>
      )}

      {/* Content */}
      <div style={{ paddingBottom: 80 }}>{tabContent[tab]}</div>

      {/* AI Chat */}
      <AIChat open={aiOpen} onClose={() => setAiOpen(false)} />

      {/* AI FAB */}
      <button
        onClick={() => setAiOpen(!aiOpen)}
        style={{
          position: "fixed", bottom: 92, right: 20, width: 54, height: 54,
          borderRadius: 27, zIndex: 998,
          background: "linear-gradient(135deg, #C5975B, #F2D06B)", border: "none",
          cursor: "pointer", boxShadow: "0 6px 28px rgba(197,151,91,0.35)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 22, color: "#1A1612", transition: "transform 0.2s, box-shadow 0.2s",
        }}
        onMouseEnter={(e) => { e.currentTarget.style.transform = "scale(1.08)"; e.currentTarget.style.boxShadow = "0 8px 36px rgba(197,151,91,0.5)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)"; e.currentTarget.style.boxShadow = "0 6px 28px rgba(197,151,91,0.35)"; }}
      >✦</button>

      {/* Tab Bar */}
      <div
        style={{
          position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
          width: "100%", maxWidth: 480,
          background: "linear-gradient(180deg, transparent 0%, #0A0908 30%)",
          padding: "24px 16px 14px", display: "flex", justifyContent: "space-around", zIndex: 900,
        }}
      >
        <div
          style={{
            display: "flex", justifyContent: "space-around", width: "100%",
            background: "rgba(21,18,16,0.95)", borderRadius: 22, padding: "8px 4px",
            border: "1px solid #1E1A16", backdropFilter: "blur(24px)",
          }}
        >
          {TABS.map((t) => (
            <button
              key={t.id} onClick={() => setTab(t.id)}
              style={{
                background: tab === t.id ? "rgba(197,151,91,0.1)" : "transparent",
                border: "none", borderRadius: 16, padding: "8px 16px", cursor: "pointer",
                display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
                transition: "all 0.2s",
              }}
            >
              <span style={{ fontSize: 18, color: tab === t.id ? "#C5975B" : "#3A3530", transition: "color 0.2s" }}>
                {t.icon}
              </span>
              <span style={{ fontSize: 10, fontWeight: 600, color: tab === t.id ? "#C5975B" : "#3A3530", transition: "color 0.2s" }}>
                {t.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Modals */}
      {renderModal()}
    </div>
  );
}
