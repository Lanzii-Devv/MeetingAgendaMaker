import { useState, useEffect } from "react";
import { auth, googleProvider, saveAgenda, getUserAgendas } from "./firebase";
import { signInWithPopup, signOut } from "firebase/auth";

// ========== STYLES (from your original App.jsx) ==========
const COLORS = {
  bg: "#0F172A",
  card: "#1E293B",
  border: "#334155",
  accent: "#38BDF8",
  accentDark: "#0EA5E9",
  text: "#F1F5F9",
  muted: "#94A3B8",
  inputBg: "#0F172A",
  success: "#34D399",
  warning: "#FBBF24",
  danger: "#F87171",
};

const s = {
  app: { minHeight: "100vh", background: COLORS.bg, fontFamily: "'DM Sans', sans-serif", color: COLORS.text, display: "flex", flexDirection: "column", alignItems: "center", padding: "40px 16px" },
  header: { textAlign: "center", marginBottom: "32px" },
  badge: (color) => ({ display: "inline-block", background: `${color}22`, border: `1px solid ${color}55`, color, borderRadius: "999px", padding: "4px 14px", fontSize: "12px", fontWeight: "700", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "12px" }),
  title: { fontSize: "clamp(26px, 5vw, 44px)", fontWeight: "800", margin: "0 0 8px", lineHeight: 1.1, background: `linear-gradient(135deg, ${COLORS.text} 0%, ${COLORS.accent} 100%)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
  subtitle: { color: COLORS.muted, fontSize: "15px", margin: 0 },
  card: { background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: "20px", padding: "32px", width: "100%", maxWidth: "580px", marginBottom: "20px", boxShadow: "0 25px 50px rgba(0,0,0,0.4)" },
  label: { display: "block", fontSize: "12px", fontWeight: "700", color: COLORS.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "8px" },
  input: { width: "100%", background: COLORS.inputBg, border: `1px solid ${COLORS.border}`, borderRadius: "12px", padding: "12px 16px", color: COLORS.text, fontSize: "15px", outline: "none", boxSizing: "border-box", fontFamily: "'DM Sans', sans-serif" },
  fg: { marginBottom: "18px" },
  btn: (bg, color = "#0F172A") => ({ width: "100%", background: bg, border: "none", borderRadius: "12px", padding: "14px", color, fontSize: "15px", fontWeight: "700", cursor: "pointer", marginTop: "8px", fontFamily: "'DM Sans', sans-serif" }),
  outlineBtn: { background: "transparent", border: `1px solid ${COLORS.border}`, borderRadius: "10px", padding: "8px 18px", color: COLORS.muted, fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: "'DM Sans', sans-serif" },
  row: { display: "flex", gap: "12px", marginBottom: "18px" },
  roleBtn: (active, color) => ({ flex: 1, padding: "14px", borderRadius: "14px", border: `2px solid ${active ? color : COLORS.border}`, background: active ? `${color}18` : "transparent", color: active ? color : COLORS.muted, fontWeight: "700", fontSize: "14px", cursor: "pointer", fontFamily: "'DM Sans', sans-serif", transition: "all 0.2s" }),
  agendaBox: { color: COLORS.text, fontSize: "14px", lineHeight: "1.9", whiteSpace: "pre-wrap", background: COLORS.inputBg, borderRadius: "12px", padding: "20px", border: `1px solid ${COLORS.border}` },
  errBox: { background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: "12px", padding: "12px 16px", color: COLORS.danger, fontSize: "13px", marginBottom: "12px" },
  tag: (color) => ({ display: "inline-block", background: `${color}22`, border: `1px solid ${color}44`, color, borderRadius: "999px", padding: "2px 10px", fontSize: "11px", fontWeight: "700", textTransform: "uppercase" }),
  divider: { border: "none", borderTop: `1px solid ${COLORS.border}`, margin: "20px 0" },
  meetingCard: { background: COLORS.inputBg, border: `1px solid ${COLORS.border}`, borderRadius: "14px", padding: "16px 20px", marginBottom: "12px", cursor: "pointer" },
  sectionTitle: { fontSize: "12px", fontWeight: "700", color: COLORS.muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "12px" },
};
// ========== END OF STYLES ==========

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [meetings, setMeetings] = useState([]);
  const [topic, setTopic] = useState("");
  const [attendees, setAttendees] = useState("");
  const [duration, setDuration] = useState("");
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [err, setErr] = useState("");

  // Check auth state on load
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
      if (firebaseUser) {
        // Load user's agendas from Firestore
        try {
          const agendas = await getUserAgendas(firebaseUser.uid);
          setMeetings(agendas);
        } catch (error) {
          console.error("Failed to load agendas:", error);
        }
        setUser(firebaseUser);
      } else {
        setUser(null);
        setMeetings([]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setErr(""); // Clear any previous errors
    } catch (error) {
      console.error("Login failed:", error);
      setErr("Google login failed. Please try again.");
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setSelectedMeeting(null);
    setMeetings([]);
  };

  const handleCreate = async () => {
    if (!topic.trim() || !attendees.trim() || !duration.trim()) {
      setErr("Fill in all fields.");
      return;
    }
    
    setErr("");
    setGenerating(true);
    
    try {
      // IMPORTANT: Use full URL for development
      const apiUrl = process.env.NODE_ENV === 'development' 
        ? 'http://localhost:3001/api/generate'
        : '/api/generate';
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, attendees, duration })
      });
      
      const data = await response.json();
      
      if (!response.ok) throw new Error(data.error || 'Failed to generate');
      
      const agenda = data.agenda;
      
      const meeting = {
        topic,
        attendees,
        duration,
        agenda,
        createdBy: user.displayName || user.email,
        createdAt: new Date().toISOString()
      };
      
      // Save to Firestore
      const docRef = await saveAgenda(user.uid, meeting);
      const newMeeting = { id: docRef.id, ...meeting };
      
      setMeetings([newMeeting, ...meetings]);
      setSelectedMeeting(newMeeting);
      setTopic("");
      setAttendees("");
      setDuration("");
      
    } catch (error) {
      console.error("Generation error:", error);
      setErr(error.message || "Failed to generate agenda. Make sure the backend is running on port 3001");
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = () => {
    if (selectedMeeting) {
      navigator.clipboard.writeText(selectedMeeting.agenda);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div style={s.app}>
        <div style={{ textAlign: "center", color: COLORS.muted }}>Loading...</div>
      </div>
    );
  }

  // LOGIN SCREEN
  if (!user) {
    return (
      <div style={s.app}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700;800&display=swap');`}</style>
        <div style={s.header}>
          <div style={s.badge(COLORS.accent)}>✦ Meeting Agenda Maker</div>
          <h1 style={s.title}>AI-Powered Meeting Agendas</h1>
          <p style={s.subtitle}>Sign in with Google to start creating agendas</p>
        </div>
        <div style={s.card}>
          {err && <div style={s.errBox}>⚠️ {err}</div>}
          <button 
            style={s.btn(`linear-gradient(135deg, ${COLORS.accent}, ${COLORS.accentDark})`)}
            onClick={handleGoogleLogin}
          >
            🚀 Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  // MAIN APP SCREEN
  return (
    <div style={s.app}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700;800&display=swap'); input:focus{border-color:#38BDF8!important;outline:none;} button:hover{opacity:0.85;} button:active{transform:scale(0.98);}`}</style>
      
      <div style={s.header}>
        <div style={s.badge(COLORS.accent)}>✦ Meeting Agenda Maker</div>
        <h1 style={s.title}>Hello, {user.displayName?.split(' ')[0] || user.email?.split('@')[0]}!</h1>
        <p style={s.subtitle}>Create AI-powered agendas in seconds</p>
        <button 
          style={{ ...s.outlineBtn, marginTop: "12px" }}
          onClick={handleLogout}
        >
          Sign Out
        </button>
      </div>

      {/* Create Meeting Form */}
      <div style={s.card}>
        <p style={s.sectionTitle}>➕ Create New Meeting</p>
        <div style={s.fg}>
          <label style={s.label}>📌 Meeting Topic</label>
          <input 
            style={s.input} 
            placeholder="e.g., Q4 Sales Review, Sprint Planning" 
            value={topic} 
            onChange={e => setTopic(e.target.value)} 
          />
        </div>
        <div style={s.fg}>
          <label style={s.label}>👥 Attendees</label>
          <input 
            style={s.input} 
            placeholder="e.g., Sarah, Mike, Product Team" 
            value={attendees} 
            onChange={e => setAttendees(e.target.value)} 
          />
        </div>
        <div style={s.fg}>
          <label style={s.label}>⏱ Duration</label>
          <input 
            style={s.input} 
            placeholder="e.g., 30 min, 1 hour, 90 min" 
            value={duration} 
            onChange={e => setDuration(e.target.value)} 
          />
        </div>
        {err && <div style={s.errBox}>⚠️ {err}</div>}
        <button 
          style={s.btn(`linear-gradient(135deg, ${COLORS.accent}, ${COLORS.accentDark})`)}
          onClick={handleCreate}
          disabled={generating}
        >
          {generating ? "✦ Generating with AI..." : "✦ Generate Agenda"}
        </button>
      </div>

      {/* Generated Agenda Display */}
      {selectedMeeting && (
        <div style={s.card}>
          <p style={s.sectionTitle}>📋 Generated Agenda</p>
          <div style={s.agendaBox}>{selectedMeeting.agenda}</div>
          <button 
            style={{ ...s.outlineBtn, marginTop: "14px" }} 
            onClick={handleCopy}
          >
            {copied ? "✅ Copied!" : "📋 Copy to Clipboard"}
          </button>
        </div>
      )}

      {/* Saved Meetings List */}
      {meetings.length > 0 && (
        <div style={s.card}>
          <p style={s.sectionTitle}>📁 Your Saved Agendas ({meetings.length})</p>
          {meetings.map(m => (
            <div 
              key={m.id} 
              style={{ 
                ...s.meetingCard, 
                borderColor: selectedMeeting?.id === m.id ? COLORS.accent : COLORS.border 
              }} 
              onClick={() => setSelectedMeeting(m)}
            >
              <div style={{ fontWeight: "700", marginBottom: "4px" }}>{m.topic}</div>
              <div style={{ fontSize: "12px", color: COLORS.muted }}>
                👥 {m.attendees} &nbsp;·&nbsp; ⏱ {m.duration}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}