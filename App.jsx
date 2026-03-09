import { useState, useEffect, useCallback, useRef } from "react";

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const API_BASE = "/schooltrack/api.php";

async function api(endpoint, method = "GET", body = null, token = null) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${API_BASE}/${endpoint}`, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const CLASSES = ["M1/1","M1/2","M2/1","M2/2","M3/1","M3/2","M4/1","M4/2","M5/1","M5/2","M6/1","M6/2"];
const SCORE_PRESETS = [
  { label:"ช่วยงานโรงเรียน",    score: 5,   type:"add"    },
  { label:"ผลการเรียนดีเด่น",   score: 10,  type:"add"    },
  { label:"ตัวแทนโรงเรียน",     score: 8,   type:"add"    },
  { label:"ความประพฤติดี",       score: 3,   type:"add"    },
  { label:"หนีเรียน",            score: 10,  type:"deduct" },
  { label:"ขาดเรียน",            score: 5,   type:"deduct" },
  { label:"มาสาย",               score: 3,   type:"deduct" },
  { label:"ฝ่าฝืนระเบียบ",       score: 15,  type:"deduct" },
  { label:"ทะเลาะวิวาท",         score: 20,  type:"deduct" },
];

const formatDate = d => {
  if (!d) return "";
  const dt = new Date(d);
  return `${String(dt.getDate()).padStart(2,"0")}/${String(dt.getMonth()+1).padStart(2,"0")}/${dt.getFullYear()}`;
};
const formatDateTime = d => {
  if (!d) return "";
  const dt = new Date(d);
  return `${formatDate(d)} ${String(dt.getHours()).padStart(2,"0")}:${String(dt.getMinutes()).padStart(2,"0")}`;
};
const todayISO     = () => new Date().toISOString().split("T")[0];
const todayDisplay = () => formatDate(todayISO());

// ─── ICONS ────────────────────────────────────────────────────────────────────
const Icon = ({ name, size = 20, className = "" }) => {
  const icons = {
    dashboard:  <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
    attendance: <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>,
    behavior:   <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>,
    students:   <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>,
    users:      <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
    reports:    <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
    score:      <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>,
    excel:      <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
    logout:     <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
    menu:       <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
    close:      <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    search:     <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
    plus:       <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    minus:      <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    edit:       <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
    trash:      <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>,
    save:       <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>,
    upload:     <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0018 9h-1.26A8 8 0 103 16.3"/></svg>,
    download:   <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="8 17 12 21 16 17"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.88 18.09A5 5 0 0018 9h-1.26A8 8 0 103 16.29"/></svg>,
    moon:       <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>,
    sun:        <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
    bell:       <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>,
    chart:      <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
    alert:      <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
    check:      <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>,
    refresh:    <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>,
    history:    <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/></svg>,
    trending_up:<svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
    user:       <svg width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  };
  return icons[name] || null;
};

// ─── SHARED UI ────────────────────────────────────────────────────────────────
const ScoreBadge = ({ score }) => {
  const c = score>=90 ? "text-emerald-600 bg-emerald-50 ring-1 ring-emerald-200" :
            score>=70 ? "text-blue-600 bg-blue-50 ring-1 ring-blue-200" :
            score>=50 ? "text-amber-600 bg-amber-50 ring-1 ring-amber-200" :
                        "text-red-600 bg-red-50 ring-1 ring-red-200";
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${c}`}>{score}</span>;
};

const ScoreBar = ({ score, dark }) => {
  const pct = Math.min(100, score);
  const color = score>=90?"#10b981":score>=70?"#3b82f6":score>=50?"#f59e0b":"#ef4444";
  return (
    <div className={`h-1.5 rounded-full w-20 ${dark?"bg-gray-700":"bg-slate-100"}`}>
      <div className="h-1.5 rounded-full transition-all duration-700" style={{width:`${pct}%`,background:color}}/>
    </div>
  );
};

const Spinner = ({ size=20, className="" }) => (
  <svg width={size} height={size} className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/>
  </svg>
);

const Toast = ({ msg, type="success", onClose }) => (
  <div className={`fixed bottom-5 right-5 z-[300] flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-2xl
    text-sm font-medium text-white animate-[slideUp_0.3s_ease]
    ${type==="success"?"bg-gradient-to-r from-emerald-500 to-emerald-600":
      type==="error"?"bg-gradient-to-r from-red-500 to-red-600":
      "bg-gradient-to-r from-blue-500 to-blue-600"}`}
    style={{animation:"slideUp 0.3s ease"}}>
    <Icon name={type==="success"?"check":"alert"} size={16}/>
    {msg}
    <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100"><Icon name="close" size={14}/></button>
  </div>
);

const MiniBarChart = ({ data, dark }) => {
  const max = Math.max(...data.map(d=>d.value),1);
  const days = ["อา","จ","อ","พ","พฤ","ศ","ส"];
  return (
    <div className="flex items-end gap-1.5 h-20">
      {data.map((d,i)=>(
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <div className="w-full rounded-t-sm transition-all duration-500"
            style={{height:`${(d.value/max)*64}px`,minHeight:"4px",
              background:d.isToday?"linear-gradient(to top,#3b82f6,#60a5fa)":dark?"#374151":"#e2e8f0"}}/>
          <span className={`text-[9px] font-medium ${dark?"text-slate-500":"text-slate-400"}`}>{days[d.day]}</span>
        </div>
      ))}
    </div>
  );
};

const DonutChart = ({ data }) => {
  const total=data.reduce((s,d)=>s+d.value,0);
  let cum=0; const r=36,cx=44,cy=44,stroke=10,circ=2*Math.PI*r;
  const segs=data.map(d=>{
    const pct=total?d.value/total:0,dash=pct*circ,offset=circ-cum*circ;
    cum+=pct; return {...d,dash,offset};
  });
  return (
    <svg width="88" height="88" viewBox="0 0 88 88">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke}/>
      {segs.map((s,i)=>(
        <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color}
          strokeWidth={stroke} strokeDasharray={`${s.dash} ${circ}`}
          strokeDashoffset={s.offset} transform={`rotate(-90 ${cx} ${cy})`}/>
      ))}
      <text x={cx} y={cy+5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#1e293b">{total}</text>
    </svg>
  );
};

// ─── AVATAR HELPER ────────────────────────────────────────────────────────────
const AVATAR_COLORS = [
  "from-violet-500 to-purple-600","from-blue-500 to-cyan-600","from-emerald-500 to-teal-600",
  "from-orange-500 to-amber-600","from-rose-500 to-pink-600","from-indigo-500 to-blue-600",
];
const avatarGrad = name => AVATAR_COLORS[(name?.charCodeAt(0)||0) % AVATAR_COLORS.length];

// ════════════════════════════════════════════════════════════════════════════════
// STUDENT PROFILE MODAL
// ════════════════════════════════════════════════════════════════════════════════
const StudentProfileModal = ({ student, token, dark, onClose }) => {
  const [history, setHistory]  = useState([]);
  const [loading, setLoading]  = useState(true);
  const [tab, setTab]          = useState("history"); // history | scores

  useEffect(()=>{
    if (!student) return;
    api(`behavior?student_id=${student.id}`,"GET",null,token)
      .then(setHistory).catch(()=>{}).finally(()=>setLoading(false));
  },[student, token]);

  if (!student) return null;

  const totalAdd    = history.filter(h=>h.score>0).reduce((s,h)=>s+h.score,0);
  const totalDeduct = history.filter(h=>h.score<0).reduce((s,h)=>s+h.score,0);
  const scoreColor  = student.behavior_score>=90?"#10b981":student.behavior_score>=70?"#3b82f6":student.behavior_score>=50?"#f59e0b":"#ef4444";

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{background:"rgba(0,0,0,0.6)",backdropFilter:"blur(6px)"}}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className={`w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-3xl shadow-2xl flex flex-col
        ${dark?"bg-gray-900 border border-gray-700":"bg-white border border-slate-100"}`}
        style={{animation:"modalIn 0.25s cubic-bezier(0.34,1.56,0.64,1)"}}>

        {/* Header */}
        <div className="relative overflow-hidden p-6 pb-4"
          style={{background:`linear-gradient(135deg, ${scoreColor}22, ${scoreColor}08)`}}>
          <div className="absolute inset-0 opacity-5"
            style={{backgroundImage:"radial-gradient(circle at 80% 20%, white 1px, transparent 1px)",backgroundSize:"24px 24px"}}/>
          <div className="flex items-start justify-between relative">
            <div className="flex items-center gap-4">
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${avatarGrad(student.name)}
                flex items-center justify-center text-white text-2xl font-bold shadow-lg`}>
                {student.name.charAt(0)}
              </div>
              <div>
                <h2 className={`text-xl font-bold ${dark?"text-white":"text-slate-800"}`}>{student.name}</h2>
                <p className={`text-sm ${dark?"text-gray-400":"text-slate-500"}`}>#{student.student_number} · {student.class} · {student.gender==="Male"?"ชาย":"หญิง"}</p>
                <div className="flex items-center gap-2 mt-2">
                  <ScoreBadge score={student.behavior_score}/>
                  <ScoreBar score={student.behavior_score} dark={dark}/>
                </div>
              </div>
            </div>
            <button onClick={onClose} className={`p-2 rounded-xl ${dark?"hover:bg-gray-700":"hover:bg-black/10"} transition`}>
              <Icon name="close" size={18} className={dark?"text-gray-400":"text-slate-500"}/>
            </button>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3 mt-4">
            {[
              {label:"คะแนนปัจจุบัน",value:student.behavior_score,color:scoreColor},
              {label:"ได้รับทั้งหมด",  value:`+${totalAdd}`,      color:"#10b981"},
              {label:"ถูกหักทั้งหมด",  value:totalDeduct,         color:"#ef4444"},
            ].map((s,i)=>(
              <div key={i} className={`px-3 py-2 rounded-xl text-center ${dark?"bg-gray-800/60":"bg-white/60"} backdrop-blur-sm`}>
                <div className="text-lg font-bold" style={{color:s.color}}>{s.value}</div>
                <div className={`text-xs ${dark?"text-gray-400":"text-slate-500"}`}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className={`flex gap-1 px-6 pt-3 ${dark?"border-b border-gray-700":"border-b border-slate-100"}`}>
          {[{id:"history",label:"ประวัติคะแนน",icon:"history"},{id:"info",label:"ข้อมูลทั่วไป",icon:"user"}].map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-t-xl transition border-b-2 -mb-px
                ${tab===t.id
                  ?"border-blue-500 text-blue-600 bg-blue-50/50"
                  :`border-transparent ${dark?"text-gray-400 hover:text-gray-200":"text-slate-500 hover:text-slate-700"}`}`}>
              <Icon name={t.icon} size={14}/>{t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab==="history" && (
            loading ? <div className="flex justify-center py-10"><Spinner size={28} className="text-blue-400"/></div>
            : history.length===0
              ? <div className={`text-center py-12 ${dark?"text-gray-500":"text-slate-400"}`}>
                  <Icon name="history" size={40} className="mx-auto mb-3 opacity-30"/>
                  <p className="text-sm">ยังไม่มีประวัติคะแนน</p>
                </div>
              : <div className="space-y-2">
                  {history.map((r,i)=>(
                    <div key={r.id||i}
                      className={`flex items-center gap-3 p-3 rounded-xl border transition
                        ${dark?"border-gray-700 hover:bg-gray-800":"border-slate-100 hover:bg-slate-50"}`}>
                      {/* Icon */}
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0
                        ${r.score>0?"bg-emerald-100 text-emerald-600":"bg-red-100 text-red-600"}`}>
                        <Icon name={r.score>0?"plus":"minus"} size={16}/>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-semibold ${dark?"text-white":"text-slate-800"}`}>{r.reason}</p>
                        <div className={`flex items-center gap-2 text-xs ${dark?"text-gray-500":"text-slate-400"} mt-0.5`}>
                          <span>{formatDateTime(r.date||r.created_at)}</span>
                          {r.recorded_by && <><span>·</span><span>บันทึกโดย {r.recorded_by}</span></>}
                        </div>
                      </div>
                      <div className={`text-sm font-bold ${r.score>0?"text-emerald-600":"text-red-600"}`}>
                        {r.score>0?"+":""}{r.score}
                      </div>
                    </div>
                  ))}
                </div>
          )}
          {tab==="info" && (
            <div className="space-y-3">
              {[
                {label:"ชื่อ-นามสกุล",  value:student.name},
                {label:"รหัสนักเรียน",   value:student.student_number},
                {label:"ชั้นเรียน",      value:student.class},
                {label:"เพศ",            value:student.gender==="Male"?"ชาย":"หญิง"},
                {label:"คะแนนความประพฤติ",value:student.behavior_score},
                {label:"จำนวนประวัติ",   value:`${history.length} รายการ`},
              ].map((f,i)=>(
                <div key={i} className={`flex justify-between py-2.5 border-b text-sm
                  ${dark?"border-gray-700":"border-slate-100"}`}>
                  <span className={dark?"text-gray-400":"text-slate-500"}>{f.label}</span>
                  <span className={`font-semibold ${dark?"text-white":"text-slate-800"}`}>{f.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <style>{`
        @keyframes modalIn{from{opacity:0;transform:scale(0.92) translateY(8px)}to{opacity:1;transform:scale(1) translateY(0)}}
        @keyframes slideUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
      `}</style>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════════
// EXCEL IMPORT/EXPORT UTILITIES
// ════════════════════════════════════════════════════════════════════════════════
const ExcelUtils = {
  // Export array of objects to CSV download
  exportCSV(data, filename) {
    if (!data.length) return;
    const headers = Object.keys(data[0]);
    const rows = data.map(r => headers.map(h => `"${String(r[h]??'').replace(/"/g,'""')}"`).join(","));
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob(["\uFEFF"+csv], { type:"text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url; a.download=filename+".csv"; a.click();
    URL.revokeObjectURL(url);
  },

  // Parse CSV text to array of objects
  parseCSV(text) {
    const lines = text.trim().split("\n");
    if (lines.length < 2) return [];
    const headers = lines[0].split(",").map(h=>h.trim().replace(/^"|"$/g,"").toLowerCase());
    return lines.slice(1).map(line => {
      const vals = line.match(/(".*?"|[^,]+|(?<=,)(?=,)|(?<=,)$|^(?=,))/g) || [];
      const obj = {};
      headers.forEach((h,i)=>{ obj[h] = (vals[i]||"").replace(/^"|"$/g,"").trim(); });
      return obj;
    }).filter(r=>Object.values(r).some(v=>v!==""));
  },
};

// ════════════════════════════════════════════════════════════════════════════════
// PAGE: EXCEL IMPORT/EXPORT
// ════════════════════════════════════════════════════════════════════════════════
const ExcelPage = ({ token, dark }) => {
  const [students, setStudents]     = useState([]);
  const [behavior, setBehavior]     = useState([]);
  const [importing, setImporting]   = useState(false);
  const [preview, setPreview]       = useState(null);   // {rows, type}
  const [importMsg, setImportMsg]   = useState(null);   // {text, ok}
  const [loading, setLoading]       = useState(true);
  const [tab, setTab]               = useState("export");
  const dropRef = useRef(null);
  const fileRef = useRef(null);
  const [toast, setToast]           = useState(null);

  useEffect(()=>{
    Promise.all([
      api("students","GET",null,token),
      api("behavior","GET",null,token),
    ]).then(([s,b])=>{ setStudents(s); setBehavior(b); }).catch(()=>{}).finally(()=>setLoading(false));
  },[token]);

  /* ── EXPORT ── */
  const exportStudents = () => {
    const data = students.map(s=>({
      "รหัสนักเรียน":s.student_number, "ชื่อ-นามสกุล":s.name, "ชั้นเรียน":s.class,
      "เพศ":s.gender==="Male"?"ชาย":"หญิง", "คะแนนความประพฤติ":s.behavior_score,
    }));
    ExcelUtils.exportCSV(data, `SchoolTrack_Students_${todayISO()}`);
    setToast({msg:"Export ข้อมูลนักเรียนสำเร็จ",type:"success"});
  };

  const exportBehavior = () => {
    const data = behavior.map(b=>({
      "ชื่อนักเรียน":b.student_name||"", "ชั้นเรียน":b.class||"",
      "เหตุผล":b.reason, "คะแนน":b.score,
      "วันที่":formatDate(b.date), "บันทึกโดย":b.recorded_by||"",
    }));
    ExcelUtils.exportCSV(data, `SchoolTrack_Behavior_${todayISO()}`);
    setToast({msg:"Export ประวัติความประพฤติสำเร็จ",type:"success"});
  };

  const downloadTemplate = () => {
    const data = [
      {"student_number":"6001","name":"สมชาย ใจดี","class":"M1/1","gender":"Male"},
      {"student_number":"6002","name":"สมหญิง ดีใจ","class":"M1/1","gender":"Female"},
    ];
    ExcelUtils.exportCSV(data, "SchoolTrack_ImportTemplate");
    setToast({msg:"ดาวน์โหลด Template แล้ว",type:"success"});
  };

  /* ── IMPORT ── */
  const handleFile = file => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      const rows = ExcelUtils.parseCSV(e.target.result);
      if (!rows.length) { setImportMsg({text:"ไฟล์ว่างหรือรูปแบบไม่ถูกต้อง",ok:false}); return; }
      setPreview({ rows: rows.slice(0,5), total: rows.length, all: rows });
      setImportMsg(null);
    };
    reader.readAsText(file, "UTF-8");
  };

  const confirmImport = async () => {
    if (!preview) return;
    setImporting(true);
    let ok=0, fail=0;
    for (const row of preview.all) {
      const snum = row["student_number"]||row["รหัสนักเรียน"]||"";
      const name = row["name"]||row["ชื่อ-นามสกุล"]||"";
      const cls  = row["class"]||row["ชั้นเรียน"]||CLASSES[0];
      const gen  = row["gender"]||row["เพศ"]||"Male";
      if (!snum||!name) { fail++; continue; }
      try {
        await api("students","POST",{student_number:snum,name,class:cls,gender:gen==="หญิง"?"Female":"Male"},token);
        ok++;
      } catch { fail++; }
    }
    setImporting(false);
    setPreview(null);
    setImportMsg({text:`นำเข้าสำเร็จ ${ok} คน${fail>0?` (ล้มเหลว ${fail} คน)`:""}`,ok:true});
    setToast({msg:`นำเข้า ${ok} นักเรียนสำเร็จ`,type:"success"});
    const s = await api("students","GET",null,token).catch(()=>[]);
    setStudents(s);
  };

  const onDrop = e => {
    e.preventDefault(); dropRef.current?.classList.remove("border-blue-400");
    handleFile(e.dataTransfer.files[0]);
  };

  const card  = `${dark?"bg-gray-800 border-gray-700":"bg-white border-slate-100"} rounded-2xl border shadow-sm`;
  const input = `${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"} w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500`;

  return (
    <div className="space-y-4">
      {toast&&<Toast msg={toast.msg} type={toast.type} onClose={()=>setToast(null)}/>}
      <div>
        <h1 className={`text-xl font-bold ${dark?"text-white":"text-slate-800"}`}>Import / Export Excel</h1>
        <p className={`text-sm ${dark?"text-gray-400":"text-slate-500"}`}>นำเข้าและส่งออกข้อมูลในรูปแบบ CSV / Excel</p>
      </div>

      {/* Tabs */}
      <div className={`flex gap-1 p-1 rounded-xl w-fit ${dark?"bg-gray-800":"bg-slate-100"}`}>
        {[{id:"export",label:"📤 Export"},{id:"import",label:"📥 Import"}].map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition
              ${tab===t.id?(dark?"bg-gray-600 text-white shadow":"bg-white text-slate-800 shadow-sm")
                :(dark?"text-gray-400":"text-slate-500")}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* EXPORT TAB */}
      {tab==="export" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            {title:"ข้อมูลนักเรียน",desc:`${students.length} คน`,fn:exportStudents,color:"from-blue-500 to-cyan-500",icon:"students"},
            {title:"ประวัติความประพฤติ",desc:`${behavior.length} รายการ`,fn:exportBehavior,color:"from-emerald-500 to-teal-500",icon:"behavior"},
          ].map((item,i)=>(
            <div key={i} className={`${card} p-5 flex items-center gap-4`}>
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center flex-shrink-0 shadow-md`}>
                <Icon name={item.icon} size={22} className="text-white"/>
              </div>
              <div className="flex-1">
                <p className={`font-bold ${dark?"text-white":"text-slate-800"}`}>{item.title}</p>
                <p className={`text-xs ${dark?"text-gray-400":"text-slate-400"}`}>{item.desc}</p>
              </div>
              <button onClick={item.fn} disabled={loading}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-semibold"
                style={{background:"linear-gradient(135deg,#3b82f6,#1d4ed8)"}}>
                <Icon name="download" size={15}/> Export
              </button>
            </div>
          ))}
          <div className={`${card} p-5 sm:col-span-2`}>
            <h3 className={`font-bold mb-2 ${dark?"text-white":"text-slate-800"}`}>📋 Template สำหรับนำเข้า</h3>
            <p className={`text-sm mb-3 ${dark?"text-gray-400":"text-slate-500"}`}>ดาวน์โหลดไฟล์ตัวอย่างก่อนนำเข้าข้อมูล — มีรูปแบบที่ถูกต้อง</p>
            <div className={`text-xs rounded-xl p-3 mb-3 font-mono ${dark?"bg-gray-700 text-gray-300":"bg-slate-50 text-slate-600"}`}>
              student_number, name, class, gender<br/>
              6001, สมชาย ใจดี, M1/1, Male<br/>
              6002, สมหญิง ดีใจ, M1/1, Female
            </div>
            <button onClick={downloadTemplate} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border
              ${dark?"border-gray-600 text-gray-300 hover:bg-gray-700":"border-slate-200 text-slate-600 hover:bg-slate-50"} transition`}>
              <Icon name="download" size={15}/> ดาวน์โหลด Template (.csv)
            </button>
          </div>
        </div>
      )}

      {/* IMPORT TAB */}
      {tab==="import" && (
        <div className="space-y-4">
          <div className={card}>
            <div className="p-5">
              <h3 className={`font-bold mb-3 ${dark?"text-white":"text-slate-800"}`}>📥 นำเข้าข้อมูลนักเรียน</h3>

              {/* Drop zone */}
              <div ref={dropRef}
                className={`border-2 border-dashed rounded-2xl p-8 text-center transition cursor-pointer
                  ${dark?"border-gray-600 hover:border-blue-500":"border-slate-200 hover:border-blue-400"}`}
                onDragOver={e=>{e.preventDefault();dropRef.current?.classList.add("border-blue-400");}}
                onDragLeave={()=>dropRef.current?.classList.remove("border-blue-400")}
                onDrop={onDrop}
                onClick={()=>fileRef.current?.click()}>
                <input ref={fileRef} type="file" accept=".csv,.txt" className="hidden"
                  onChange={e=>handleFile(e.target.files[0])}/>
                <Icon name="upload" size={36} className={`mx-auto mb-3 ${dark?"text-gray-500":"text-slate-300"}`}/>
                <p className={`text-sm font-medium ${dark?"text-gray-300":"text-slate-600"}`}>ลากไฟล์ CSV มาวาง หรือคลิกเพื่อเลือก</p>
                <p className={`text-xs mt-1 ${dark?"text-gray-500":"text-slate-400"}`}>รองรับ .csv เท่านั้น (UTF-8)</p>
              </div>

              {/* Import message */}
              {importMsg && (
                <div className={`mt-3 p-3 rounded-xl text-sm font-medium flex items-center gap-2
                  ${importMsg.ok?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}`}>
                  <Icon name={importMsg.ok?"check":"alert"} size={16}/>{importMsg.text}
                </div>
              )}

              {/* Preview */}
              {preview && (
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className={`text-sm font-semibold ${dark?"text-white":"text-slate-800"}`}>
                      ตัวอย่างข้อมูล ({preview.total} แถว)
                    </p>
                    <div className="flex gap-2">
                      <button onClick={()=>setPreview(null)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium ${dark?"bg-gray-700 text-gray-300":"bg-slate-100 text-slate-600"}`}>
                        ยกเลิก
                      </button>
                      <button onClick={confirmImport} disabled={importing}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white"
                        style={{background:"linear-gradient(135deg,#10b981,#059669)"}}>
                        {importing?<Spinner size={12}/>:<Icon name="check" size={12}/>}
                        {importing?"กำลังนำเข้า…":"ยืนยันนำเข้า"}
                      </button>
                    </div>
                  </div>
                  <div className={`rounded-xl overflow-hidden border ${dark?"border-gray-700":"border-slate-200"}`}>
                    <table className="w-full text-xs">
                      <thead className={dark?"bg-gray-700":"bg-slate-50"}>
                        <tr>{Object.keys(preview.rows[0]||{}).map(h=>(
                          <th key={h} className={`px-3 py-2 text-left font-semibold ${dark?"text-gray-300":"text-slate-600"}`}>{h}</th>
                        ))}</tr>
                      </thead>
                      <tbody>
                        {preview.rows.map((r,i)=>(
                          <tr key={i} className={`border-t ${dark?"border-gray-700":"border-slate-100"}`}>
                            {Object.values(r).map((v,j)=>(
                              <td key={j} className={`px-3 py-2 ${dark?"text-gray-300":"text-slate-700"}`}>{String(v)}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {preview.total>5&&<p className={`px-3 py-2 text-xs ${dark?"text-gray-500":"text-slate-400"}`}>... และอีก {preview.total-5} แถว</p>}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Format guide */}
          <div className={`${card} p-5`}>
            <h3 className={`font-bold mb-3 ${dark?"text-white":"text-slate-800"}`}>📖 รูปแบบไฟล์ที่รองรับ</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {[
                {col:"student_number",desc:"รหัสนักเรียน (ต้องมี)",req:true},
                {col:"name",          desc:"ชื่อ-นามสกุล (ต้องมี)",req:true},
                {col:"class",         desc:"ชั้นเรียน เช่น M1/1",   req:false},
                {col:"gender",        desc:"Male หรือ Female",       req:false},
              ].map((f,i)=>(
                <div key={i} className={`flex items-start gap-2 p-2.5 rounded-xl ${dark?"bg-gray-700":"bg-slate-50"}`}>
                  <code className={`text-xs px-1.5 py-0.5 rounded font-mono ${dark?"bg-gray-600 text-blue-300":"bg-blue-100 text-blue-700"}`}>{f.col}</code>
                  <span className={dark?"text-gray-300":"text-slate-600"}>{f.desc}</span>
                  {f.req&&<span className="text-red-500 text-xs ml-auto">*จำเป็น</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════════
// PAGE: SCORE MANAGEMENT
// ════════════════════════════════════════════════════════════════════════════════
const ScoreManagementPage = ({ token, currentUser, dark }) => {
  const [students,  setStudents]  = useState([]);
  const [history,   setHistory]   = useState([]);
  const [selStudent,setSelStudent]= useState(null);
  const [form,      setForm]      = useState({student_id:"",reason:"",score:"",date:todayISO(),type:"add"});
  const [bulkClass, setBulkClass] = useState("");
  const [bulkChecked,setBulkChecked]=useState([]);
  const [bulkForm,  setBulkForm]  = useState({reason:"",score:"5",type:"add"});
  const [loading,   setLoading]   = useState(true);
  const [saving,    setSaving]    = useState(false);
  const [savingBulk,setSavingBulk]=useState(false);
  const [tab,       setTab]       = useState("single");
  const [histSearch,setHistSearch]=useState("");
  const [toast,     setToast]     = useState(null);
  const [profileStudent,setProfileStudent]=useState(null);
  // Single tab: filter before selecting
  const [singleFilterClass, setSingleFilterClass] = useState("");
  const [singleSearch, setSingleSearch]           = useState("");

  const load = useCallback(async()=>{
    try {
      const [s,b] = await Promise.all([
        api("students","GET",null,token),
        api("behavior","GET",null,token),
      ]);
      setStudents(s); setHistory(b);
    } catch {}
    finally { setLoading(false); }
  },[token]);

  useEffect(()=>{ load(); },[load]);

  // When student is selected, find it
  useEffect(()=>{
    if (form.student_id) {
      setSelStudent(students.find(s=>String(s.id)===String(form.student_id))||null);
    } else { setSelStudent(null); }
  },[form.student_id, students]);

  // Bulk — when class changes, check all by default
  useEffect(()=>{
    const ids = students.filter(s=>s.class===bulkClass).map(s=>s.id);
    setBulkChecked(ids);
  },[bulkClass, students]);

  const applyPreset = p => {
    setForm(f=>({...f, reason:p.label, score:String(p.score), type:p.type}));
  };

  const handleSubmit = async () => {
    if (!form.student_id||!form.reason||!form.score) {
      setToast({msg:"กรุณากรอกข้อมูลให้ครบ",type:"error"}); return;
    }
    setSaving(true);
    const scoreVal = form.type==="deduct"
      ? -Math.abs(parseFloat(form.score))
      : Math.abs(parseFloat(form.score));
    try {
      await api("behavior","POST",{...form, score:scoreVal, student_id:parseInt(form.student_id)},token);
      setToast({msg:`${form.type==="add"?"เพิ่ม":"ลด"} ${Math.abs(scoreVal)} คะแนน ให้ ${selStudent?.name} แล้ว`,type:"success"});
      setForm({student_id:"",reason:"",score:"",date:todayISO(),type:"add"});
      await load();
    } catch(e) { setToast({msg:e.message,type:"error"}); }
    setSaving(false);
  };

  const handleBulk = async () => {
    if (!bulkChecked.length||!bulkForm.reason||!bulkForm.score) {
      setToast({msg:"กรุณากรอกข้อมูลให้ครบ",type:"error"}); return;
    }
    setSavingBulk(true);
    const scoreVal = bulkForm.type==="deduct"
      ? -Math.abs(parseFloat(bulkForm.score))
      : Math.abs(parseFloat(bulkForm.score));
    let ok=0;
    for (const sid of bulkChecked) {
      try {
        await api("behavior","POST",{student_id:sid,reason:bulkForm.reason,score:scoreVal,date:todayISO()},token);
        ok++;
      } catch {}
    }
    setToast({msg:`บันทึก ${ok} คน สำเร็จ`,type:"success"});
    setBulkForm({reason:"",score:"5",type:"add"});
    await load();
    setSavingBulk(false);
  };

  const filteredHistory = history.filter(h =>
    !histSearch ||
    (h.student_name||"").toLowerCase().includes(histSearch.toLowerCase()) ||
    (h.reason||"").toLowerCase().includes(histSearch.toLowerCase())
  );

  const card  = `${dark?"bg-gray-800 border-gray-700":"bg-white border-slate-100"} rounded-2xl border shadow-sm`;
  const sel   = `${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"} w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500`;
  const input = `${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"} w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500`;

  return (
    <div className="space-y-4">
      {toast&&<Toast msg={toast.msg} type={toast.type} onClose={()=>setToast(null)}/>}
      {profileStudent&&<StudentProfileModal student={profileStudent} token={token} dark={dark} onClose={()=>setProfileStudent(null)}/>}

      <div>
        <h1 className={`text-xl font-bold ${dark?"text-white":"text-slate-800"}`}>จัดการคะแนนความประพฤติ</h1>
        <p className={`text-sm ${dark?"text-gray-400":"text-slate-500"}`}>เพิ่ม/ลดคะแนน พร้อมดูประวัติทั้งหมด</p>
      </div>

      {/* Tab selector */}
      <div className={`flex gap-1 p-1 rounded-xl w-fit ${dark?"bg-gray-800":"bg-slate-100"}`}>
        {[{id:"single",label:"รายบุคคล"},{id:"bulk",label:"รายกลุ่ม"},{id:"allHistory",label:"ประวัติทั้งหมด"}].map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition
              ${tab===t.id?(dark?"bg-gray-600 text-white shadow":"bg-white text-slate-800 shadow-sm")
                :(dark?"text-gray-400":"text-slate-500")}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* SINGLE */}
      {tab==="single" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`${card} p-5`}>
            <h3 className={`font-bold mb-4 ${dark?"text-white":"text-slate-800"}`}>บันทึกคะแนนรายบุคคล</h3>

            {/* Student select — class quick-grid + number search */}
            <div className="mb-3 space-y-2">
              <label className={`text-xs font-semibold block ${dark?"text-gray-400":"text-slate-600"}`}>กรองก่อนเลือกนักเรียน</label>
              {/* Class quick buttons */}
              <div className="flex flex-wrap gap-1">
                <button onClick={()=>{setSingleFilterClass("");setForm(f=>({...f,student_id:""}));}}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition
                    ${singleFilterClass===""?"bg-blue-500 text-white border-blue-500":(dark?"border-gray-600 text-gray-400 hover:border-blue-400":"border-slate-200 text-slate-500 hover:border-blue-400")}`}>
                  ทั้งหมด
                </button>
                {CLASSES.map(c=>(
                  <button key={c} onClick={()=>{setSingleFilterClass(c);setForm(f=>({...f,student_id:""}));}}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition
                      ${singleFilterClass===c?"bg-blue-500 text-white border-blue-500":(dark?"border-gray-600 text-gray-300 hover:border-blue-400":"border-slate-200 text-slate-500 hover:border-blue-400")}`}>
                    {c}
                  </button>
                ))}
              </div>
              {/* Search */}
              <div className="relative">
                <Icon name="search" size={14} className={`absolute left-2.5 top-1/2 -translate-y-1/2 ${dark?"text-gray-500":"text-slate-400"}`}/>
                <input value={singleSearch} onChange={e=>setSingleSearch(e.target.value)}
                  placeholder="ค้นหาชื่อ / เลขประจำตัว เช่น 6001…"
                  className={`w-full pl-8 pr-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}/>
              </div>
              {/* Student dropdown filtered */}
              <select value={form.student_id} onChange={e=>setForm(f=>({...f,student_id:e.target.value}))} className={sel}>
                <option value="">-- เลือกนักเรียน ({students.filter(s=>(!singleFilterClass||s.class===singleFilterClass)&&(!singleSearch||s.name.toLowerCase().includes(singleSearch.toLowerCase())||(s.student_number||"").includes(singleSearch))).length} คน) --</option>
                {students
                  .filter(s=>(!singleFilterClass||s.class===singleFilterClass)&&
                    (!singleSearch||s.name.toLowerCase().includes(singleSearch.toLowerCase())||
                    (s.student_number||"").includes(singleSearch)))
                  .map(s=>(
                  <option key={s.id} value={s.id}>
                    #{s.student_number} · {s.name} ({s.class}) — {s.behavior_score}pt
                  </option>
                ))}
              </select>
            </div>

            {/* Student preview card */}
            {selStudent && (
              <div className={`flex items-center gap-3 p-3 rounded-xl mb-3 border
                ${dark?"bg-gray-700 border-gray-600":"bg-blue-50 border-blue-100"}`}>
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${avatarGrad(selStudent.name)}
                  flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>
                  {selStudent.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`font-semibold text-sm ${dark?"text-white":"text-slate-800"}`}>{selStudent.name}</p>
                  <p className={`text-xs ${dark?"text-gray-400":"text-slate-500"}`}>#{selStudent.student_number} · {selStudent.class}</p>
                </div>
                <div className="text-right">
                  <ScoreBadge score={selStudent.behavior_score}/>
                  <button onClick={()=>setProfileStudent(selStudent)}
                    className={`block mt-1 text-xs ${dark?"text-blue-400":"text-blue-500"} hover:underline`}>
                    ดูประวัติ
                  </button>
                </div>
              </div>
            )}

            {/* Type */}
            <div className="grid grid-cols-2 gap-2 mb-3">
              {[{v:"add",label:"➕ เพิ่มคะแนน",color:"emerald"},{v:"deduct",label:"➖ ลดคะแนน",color:"red"}].map(t=>(
                <button key={t.v} onClick={()=>setForm(f=>({...f,type:t.v}))}
                  className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition
                    ${form.type===t.v
                      ? t.v==="add"?"border-emerald-500 bg-emerald-50 text-emerald-700":"border-red-500 bg-red-50 text-red-700"
                      : dark?"border-gray-700 text-gray-400":"border-slate-200 text-slate-500"}`}>
                  {t.label}
                </button>
              ))}
            </div>

            {/* Preset reasons */}
            <div className="mb-3">
              <label className={`text-xs font-semibold block mb-1.5 ${dark?"text-gray-400":"text-slate-600"}`}>เหตุผลด่วน</label>
              <div className="flex flex-wrap gap-1.5">
                {SCORE_PRESETS.filter(p=>p.type===form.type).map((p,i)=>(
                  <button key={i} onClick={()=>applyPreset(p)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition
                      ${form.reason===p.label
                        ? form.type==="add"?"bg-emerald-100 border-emerald-400 text-emerald-700":"bg-red-100 border-red-400 text-red-700"
                        : dark?"border-gray-600 text-gray-300 hover:border-gray-500":"border-slate-200 text-slate-500 hover:border-slate-400"}`}>
                    {p.label} ({p.type==="add"?"+":"-"}{p.score})
                  </button>
                ))}
              </div>
            </div>

            {/* Reason input */}
            <div className="mb-3">
              <label className={`text-xs font-semibold block mb-1.5 ${dark?"text-gray-400":"text-slate-600"}`}>เหตุผล / รายละเอียด</label>
              <input value={form.reason} onChange={e=>setForm(f=>({...f,reason:e.target.value}))}
                placeholder="ระบุเหตุผล…" className={input}/>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className={`text-xs font-semibold block mb-1.5 ${dark?"text-gray-400":"text-slate-600"}`}>คะแนน</label>
                <input type="number" min="1" max="100" value={form.score}
                  onChange={e=>setForm(f=>({...f,score:e.target.value}))} placeholder="0" className={input}/>
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1.5 ${dark?"text-gray-400":"text-slate-600"}`}>วันที่</label>
                <input type="date" value={form.date}
                  onChange={e=>setForm(f=>({...f,date:e.target.value}))} className={input}/>
              </div>
            </div>

            <button onClick={handleSubmit} disabled={saving}
              className={`w-full py-2.5 rounded-xl font-semibold text-sm text-white flex items-center justify-center gap-2 transition
                ${form.type==="add"?"bg-gradient-to-r from-emerald-500 to-emerald-600":"bg-gradient-to-r from-red-500 to-red-600"}
                disabled:opacity-50 active:scale-95`}>
              {saving?<Spinner size={16}/>:<Icon name={form.type==="add"?"plus":"minus"} size={16}/>}
              {saving?"กำลังบันทึก…":`${form.type==="add"?"เพิ่ม":"ลด"}คะแนน`}
            </button>
          </div>

          {/* Right: student score list */}
          <div className={`${card} flex flex-col`}>
            <div className={`px-5 py-4 border-b ${dark?"border-gray-700":"border-slate-100"}`}>
              <h3 className={`font-bold ${dark?"text-white":"text-slate-800"}`}>คะแนนนักเรียนทั้งหมด</h3>
            </div>
            <div className="flex-1 overflow-y-auto max-h-[480px]">
              {loading ? <div className="flex justify-center py-10"><Spinner size={24}/></div>
               : students.map(s=>(
                <div key={s.id}
                  className={`flex items-center gap-3 px-5 py-3 border-b cursor-pointer transition
                    ${dark?"border-gray-700 hover:bg-gray-700":"border-slate-50 hover:bg-slate-50"}`}
                  onClick={()=>setProfileStudent(s)}>
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${avatarGrad(s.name)}
                    flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}>
                    {s.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold truncate ${dark?"text-white":"text-slate-800"}`}>{s.name}</p>
                    <p className={`text-xs ${dark?"text-gray-500":"text-slate-400"}`}>{s.class}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <ScoreBadge score={s.behavior_score}/>
                    <ScoreBar score={s.behavior_score} dark={dark}/>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BULK */}
      {tab==="bulk" && (
        <div className={`${card} p-5`}>
          <h3 className={`font-bold mb-4 ${dark?"text-white":"text-slate-800"}`}>บันทึกคะแนนรายกลุ่ม</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <div>
              <label className={`text-xs font-semibold block mb-1.5 ${dark?"text-gray-400":"text-slate-600"}`}>ชั้นเรียน</label>
              <select value={bulkClass} onChange={e=>setBulkClass(e.target.value)} className={sel}>
                <option value="">-- เลือกชั้น --</option>
                {CLASSES.map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1.5 ${dark?"text-gray-400":"text-slate-600"}`}>ประเภท</label>
              <select value={bulkForm.type} onChange={e=>setBulkForm(f=>({...f,type:e.target.value}))} className={sel}>
                <option value="add">➕ เพิ่มคะแนน</option>
                <option value="deduct">➖ ลดคะแนน</option>
              </select>
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1.5 ${dark?"text-gray-400":"text-slate-600"}`}>คะแนน</label>
              <input type="number" min="1" value={bulkForm.score}
                onChange={e=>setBulkForm(f=>({...f,score:e.target.value}))} className={input}/>
            </div>
          </div>
          <div className="mb-4">
            <label className={`text-xs font-semibold block mb-1.5 ${dark?"text-gray-400":"text-slate-600"}`}>เหตุผล</label>
            <input value={bulkForm.reason} onChange={e=>setBulkForm(f=>({...f,reason:e.target.value}))}
              placeholder="เหตุผลสำหรับทั้งกลุ่ม…" className={input}/>
          </div>

          {bulkClass && (
            <>
              <div className="flex items-center justify-between mb-2">
                <p className={`text-xs font-semibold ${dark?"text-gray-400":"text-slate-600"}`}>
                  เลือกนักเรียน ({bulkChecked.length}/{students.filter(s=>s.class===bulkClass).length})
                </p>
                <div className="flex gap-2">
                  <button onClick={()=>setBulkChecked(students.filter(s=>s.class===bulkClass).map(s=>s.id))}
                    className={`text-xs px-2 py-1 rounded-lg ${dark?"bg-gray-700 text-blue-400":"bg-blue-50 text-blue-600"}`}>เลือกทั้งหมด</button>
                  <button onClick={()=>setBulkChecked([])}
                    className={`text-xs px-2 py-1 rounded-lg ${dark?"bg-gray-700 text-gray-400":"bg-slate-100 text-slate-500"}`}>ยกเลิกทั้งหมด</button>
                </div>
              </div>
              <div className={`max-h-64 overflow-y-auto rounded-xl border ${dark?"border-gray-700":"border-slate-200"} mb-4`}>
                {students.filter(s=>s.class===bulkClass).map(s=>(
                  <label key={s.id} className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer border-b last:border-0
                    ${dark?"border-gray-700 hover:bg-gray-700":"border-slate-100 hover:bg-slate-50"} transition`}>
                    <input type="checkbox" checked={bulkChecked.includes(s.id)}
                      onChange={e=>setBulkChecked(p=>e.target.checked?[...p,s.id]:p.filter(id=>id!==s.id))}
                      className="rounded accent-blue-500"/>
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${avatarGrad(s.name)}
                      flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>{s.name.charAt(0)}</div>
                    <span className={`text-sm flex-1 ${dark?"text-white":"text-slate-800"}`}>{s.name}</span>
                    <ScoreBadge score={s.behavior_score}/>
                  </label>
                ))}
              </div>
            </>
          )}

          <button onClick={handleBulk} disabled={savingBulk||!bulkChecked.length}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-white font-semibold text-sm disabled:opacity-50 active:scale-95"
            style={{background:"linear-gradient(135deg,#3b82f6,#1d4ed8)"}}>
            {savingBulk?<Spinner size={16}/>:<Icon name="save" size={16}/>}
            {savingBulk?`กำลังบันทึก…`:`บันทึก ${bulkChecked.length} คน`}
          </button>
        </div>
      )}

      {/* ALL HISTORY */}
      {tab==="allHistory" && (
        <div className={card}>
          <div className={`p-4 border-b ${dark?"border-gray-700":"border-slate-100"} flex items-center gap-3`}>
            <div className="relative flex-1">
              <Icon name="search" size={15} className={`absolute left-3 top-1/2 -translate-y-1/2 ${dark?"text-gray-500":"text-slate-400"}`}/>
              <input value={histSearch} onChange={e=>setHistSearch(e.target.value)}
                placeholder="ค้นหาชื่อ, เหตุผล…"
                className={`pl-9 pr-4 py-2 rounded-xl border text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500
                  ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}/>
            </div>
            <span className={`text-xs ${dark?"text-gray-400":"text-slate-500"}`}>{filteredHistory.length} รายการ</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className={`border-b ${dark?"border-gray-700 text-gray-400":"border-slate-100 text-slate-500"}`}>
                {["วันที่","นักเรียน","เหตุผล","คะแนน","บันทึกโดย","โปรไฟล์"].map(h=>(
                  <th key={h} className="text-left text-xs font-semibold px-4 py-3">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} className="py-10 text-center"><Spinner size={24} className="mx-auto text-blue-400"/></td></tr>
                ) : filteredHistory.slice(0,50).map((r,i)=>{
                  const stu = students.find(s=>s.id===r.student_id);
                  return (
                    <tr key={r.id||i} className={`border-b transition ${dark?"border-gray-700 hover:bg-gray-700/50":"border-slate-50 hover:bg-slate-50"}`}>
                      <td className={`px-4 py-3 text-xs whitespace-nowrap ${dark?"text-gray-400":"text-slate-500"}`}>{formatDate(r.date)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {stu&&<div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${avatarGrad(stu.name)} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>{stu.name.charAt(0)}</div>}
                          <div>
                            <p className={`text-xs font-semibold ${dark?"text-white":"text-slate-800"}`}>{r.student_name}</p>
                            <p className={`text-xs ${dark?"text-gray-500":"text-slate-400"}`}>{r.class}</p>
                          </div>
                        </div>
                      </td>
                      <td className={`px-4 py-3 text-xs max-w-[180px] truncate ${dark?"text-gray-300":"text-slate-600"}`}>{r.reason}</td>
                      <td className={`px-4 py-3 font-bold text-sm ${r.score>0?"text-emerald-600":"text-red-600"}`}>{r.score>0?"+":""}{r.score}</td>
                      <td className={`px-4 py-3 text-xs ${dark?"text-gray-400":"text-slate-500"}`}>{r.recorded_by}</td>
                      <td className="px-4 py-3">
                        {stu&&<button onClick={()=>setProfileStudent(stu)}
                          className={`text-xs px-2.5 py-1 rounded-lg font-medium
                            ${dark?"bg-gray-700 text-blue-400 hover:bg-gray-600":"bg-blue-50 text-blue-600 hover:bg-blue-100"} transition`}>
                          โปรไฟล์
                        </button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredHistory.length>50&&<p className={`px-4 py-3 text-xs ${dark?"text-gray-500":"text-slate-400"}`}>แสดง 50 รายการแรก จาก {filteredHistory.length}</p>}
          </div>
        </div>
      )}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════════
// PAGE: LOGIN
// ════════════════════════════════════════════════════════════════════════════════
const LoginPage = ({ onLogin }) => {
  const [email,    setEmail]    = useState("admin@school.edu");
  const [password, setPassword] = useState("admin123");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);

  const DEMO = [
    {email:"admin@school.edu", pw:"admin123",   role:"ผู้ดูแลระบบ",  color:"text-purple-600"},
    {email:"chai@school.edu",  pw:"teacher123", role:"ครูผู้สอน",     color:"text-green-600"},
    {email:"nong@school.edu",  pw:"council123", role:"สภานักเรียน",   color:"text-orange-600"},
  ];

  const handle = async () => {
    setLoading(true); setError("");
    try {
      const { token, user } = await api("login","POST",{email,password});
      onLogin(user, token);
    } catch(e) { setError(e.message); setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{background:"linear-gradient(135deg,#0f172a 0%,#1e3a5f 50%,#0f172a 100%)"}}>
      {/* Animated orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[
          {w:500,h:500,top:"-10%",left:"-10%",color:"#3b82f6",dur:8},
          {w:400,h:400,top:"60%", left:"70%", color:"#8b5cf6",dur:10},
          {w:300,h:300,top:"30%", left:"50%", color:"#06b6d4",dur:12},
        ].map((o,i)=>(
          <div key={i} className="absolute rounded-full opacity-10"
            style={{width:o.w,height:o.h,top:o.top,left:o.left,
              background:`radial-gradient(circle,${o.color},transparent)`,
              animation:`float${i} ${o.dur}s ease-in-out infinite alternate`,
              filter:"blur(40px)"}}/>
        ))}
      </div>

      <div className="w-full max-w-sm relative z-10">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 shadow-lg shadow-blue-500/30"
            style={{background:"linear-gradient(135deg,#3b82f6,#1d4ed8)"}}>
            <svg width="32" height="32" fill="none" stroke="white" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5"/>
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">SchoolTrack</h1>
          <p className="text-slate-400 text-sm mt-1">ระบบจัดการเวลาเรียนและความประพฤติ</p>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl shadow-black/30 p-7">
          <h2 className="text-lg font-bold text-slate-800 mb-5">เข้าสู่ระบบ</h2>
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-700 text-sm">
              <Icon name="alert" size={16}/> {error}
            </div>
          )}
          <div className="space-y-4">
            {[
              {label:"อีเมล",    type:"email",    val:email,    set:setEmail,    ph:"email@school.edu"},
              {label:"รหัสผ่าน",type:"password", val:password, set:setPassword, ph:"••••••••"},
            ].map(f=>(
              <div key={f.label}>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">{f.label}</label>
                <input type={f.type} value={f.val} onChange={e=>f.set(e.target.value)}
                  onKeyDown={e=>e.key==="Enter"&&handle()} placeholder={f.ph}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition bg-slate-50 focus:bg-white"/>
              </div>
            ))}
            <button onClick={handle} disabled={loading}
              className="w-full py-3 rounded-xl font-bold text-white text-sm flex items-center justify-center gap-2 transition-all active:scale-95 shadow-md shadow-blue-500/30"
              style={{background:loading?"#93c5fd":"linear-gradient(135deg,#3b82f6,#1d4ed8)"}}>
              {loading&&<Spinner size={16}/>}
              {loading?"กำลังเข้าสู่ระบบ…":"เข้าสู่ระบบ"}
            </button>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-500 mb-2 font-semibold">บัญชีทดสอบ:</p>
            <div className="space-y-1">
              {DEMO.map((d,i)=>(
                <button key={i} onClick={()=>{setEmail(d.email);setPassword(d.pw);}}
                  className="w-full text-left px-3 py-1.5 rounded-xl text-xs hover:bg-slate-50 transition flex justify-between items-center group">
                  <span className="text-slate-600 group-hover:text-slate-800 transition">{d.email}</span>
                  <span className={`font-bold ${d.color}`}>{d.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes float0{from{transform:translate(0,0) scale(1)}to{transform:translate(30px,20px) scale(1.1)}}
        @keyframes float1{from{transform:translate(0,0)}to{transform:translate(-20px,30px)}}
        @keyframes float2{from{transform:translate(0,0) scale(1)}to{transform:translate(20px,-20px) scale(1.15)}}
      `}</style>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════════
// PAGE: DASHBOARD
// ════════════════════════════════════════════════════════════════════════════════
const Dashboard = ({ token, dark, onOpenProfile }) => {
  const [stats,    setStats]    = useState(null);
  const [students, setStudents] = useState([]);
  const [behavior, setBehavior] = useState([]);
  const [loading,  setLoading]  = useState(true);

  const load = useCallback(async()=>{
    try {
      const [st,stu,beh] = await Promise.all([
        api("stats","GET",null,token),
        api("students","GET",null,token),
        api("behavior","GET",null,token),
      ]);
      setStats(st); setStudents(stu); setBehavior(beh);
    } catch {} finally { setLoading(false); }
  },[token]);

  useEffect(()=>{ load(); const t=setInterval(load,30000); return()=>clearInterval(t); },[load]);

  const today=todayISO();
  const weekData=(stats?.week_data||[]).map(w=>({day:new Date(w.date).getDay(),value:w.present,isToday:w.date===today}));
  const donutData=[
    {label:"มาเรียน",  value:stats?.present_today||0, color:"#10b981"},
    {label:"ขาดเรียน", value:stats?.absent_today||0,  color:"#ef4444"},
    {label:"ลา",       value:stats?.leave_today||0,   color:"#f59e0b"},
    {label:"หนีเรียน", value:stats?.skip_today||0,    color:"#475569"},
  ];
  const top = ([...students]).sort((a,b)=>b.behavior_score-a.behavior_score).slice(0,5);
  const neg = students.filter(s=>s.behavior_score<70);
  const card = `${dark?"bg-gray-800 border-gray-700":"bg-white border-slate-100"} rounded-2xl border shadow-sm`;

  if (loading) return <div className="flex justify-center py-20"><Spinner size={32} className="text-blue-400"/></div>;
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-xl font-bold ${dark?"text-white":"text-slate-800"}`}>แดชบอร์ด</h1>
          <p className={`text-sm ${dark?"text-gray-400":"text-slate-500"}`}>{todayDisplay()} — ขอให้มีวันที่ดี!</p>
        </div>
        <button onClick={load} className={`p-2 rounded-xl ${dark?"hover:bg-gray-700":"hover:bg-slate-100"} transition`}>
          <Icon name="refresh" size={16} className={dark?"text-gray-400":"text-slate-500"}/>
        </button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {label:"นักเรียนทั้งหมด",    value:stats?.total_students||0, icon:"students",  grad:"from-blue-500 to-blue-600"},
          {label:"มาเรียนวันนี้",       value:stats?.present_today||0,  icon:"check",     grad:"from-emerald-500 to-emerald-600"},
          {label:"คะแนนต่ำกว่าเกณฑ์",  value:stats?.low_score_count||0,icon:"alert",     grad:"from-red-500 to-red-600"},
          {label:"บันทึกความประพฤติ",   value:stats?.behavior_count||0, icon:"behavior",  grad:"from-amber-500 to-amber-600"},
        ].map((kpi,i)=>(
          <div key={i} className={`${card} p-4 flex items-center gap-3`}>
            <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${kpi.grad} flex items-center justify-center flex-shrink-0 shadow-md`}>
              <Icon name={kpi.icon} size={18} className="text-white"/>
            </div>
            <div>
              <p className={`text-xs ${dark?"text-gray-400":"text-slate-500"}`}>{kpi.label}</p>
              <p className={`text-xl font-bold ${dark?"text-white":"text-slate-800"}`}>{kpi.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className={`${card} lg:col-span-2 p-5`}>
          <h3 className={`font-bold mb-1 ${dark?"text-white":"text-slate-800"}`}>การมาเรียนรายสัปดาห์</h3>
          <p className={`text-xs mb-4 ${dark?"text-gray-400":"text-slate-500"}`}>จำนวนนักเรียนที่มาเรียนแต่ละวัน</p>
          <MiniBarChart data={weekData} dark={dark}/>
        </div>
        <div className={`${card} p-5`}>
          <h3 className={`font-bold mb-4 ${dark?"text-white":"text-slate-800"}`}>สถานะวันนี้</h3>
          <div className="flex items-center gap-4">
            <DonutChart data={donutData}/>
            <div className="flex-1 space-y-2">
              {donutData.map((d,i)=>(
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{background:d.color}}/>
                    <span className={`text-xs ${dark?"text-gray-400":"text-slate-600"}`}>{d.label}</span>
                  </div>
                  <span className={`text-xs font-bold ${dark?"text-white":"text-slate-800"}`}>{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={`${card} p-5`}>
          <h3 className={`font-bold mb-4 ${dark?"text-white":"text-slate-800"}`}>🏆 ความประพฤติดีเด่น</h3>
          <div className="space-y-3">
            {top.map((s,i)=>(
              <div key={s.id} className={`flex items-center gap-3 p-2 rounded-xl cursor-pointer transition
                ${dark?"hover:bg-gray-700":"hover:bg-slate-50"}`}
                onClick={()=>onOpenProfile(s)}>
                <span className={`w-5 text-xs font-bold ${i===0?"text-amber-500":i===1?"text-slate-400":i===2?"text-amber-700":dark?"text-gray-500":"text-slate-400"}`}>{i+1}</span>
                <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${avatarGrad(s.name)} flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}>{s.name.charAt(0)}</div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${dark?"text-white":"text-slate-700"}`}>{s.name}</p>
                  <p className={`text-xs ${dark?"text-gray-500":"text-slate-400"}`}>{s.class}</p>
                </div>
                <ScoreBadge score={s.behavior_score}/>
              </div>
            ))}
          </div>
        </div>
        <div className={`${card} p-5`}>
          <h3 className={`font-bold mb-4 ${dark?"text-white":"text-slate-800"}`}>⚠️ ต้องให้ความดูแลพิเศษ</h3>
          {neg.length===0
            ? <p className={`text-sm ${dark?"text-gray-400":"text-slate-500"}`}>นักเรียนทุกคนอยู่ในเกณฑ์ดี! 🎉</p>
            : neg.map(s=>(
              <div key={s.id} className={`flex items-center gap-3 p-2.5 rounded-xl mb-2 cursor-pointer transition
                ${dark?"bg-red-900/20 hover:bg-red-900/30":"bg-red-50 hover:bg-red-100"}`}
                onClick={()=>onOpenProfile(s)}>
                <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${avatarGrad(s.name)} flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}>{s.name.charAt(0)}</div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${dark?"text-red-300":"text-red-800"}`}>{s.name}</p>
                  <p className={`text-xs ${dark?"text-red-400":"text-red-500"}`}>{s.class}</p>
                </div>
                <ScoreBadge score={s.behavior_score}/>
              </div>
            ))
          }
        </div>
      </div>

      <div className={`${card} p-5`}>
        <h3 className={`font-bold mb-4 ${dark?"text-white":"text-slate-800"}`}>บันทึกความประพฤติล่าสุด</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className={dark?"text-gray-400":"text-slate-500"}>
              {["วันที่","นักเรียน","เหตุผล","คะแนน","บันทึกโดย"].map(h=>(
                <th key={h} className="text-left text-xs font-semibold pb-2 pr-4">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {behavior.slice(0,6).map(r=>(
                <tr key={r.id} className={`border-b ${dark?"border-gray-700":"border-slate-50"}`}>
                  <td className={`py-2 pr-4 text-xs ${dark?"text-gray-400":"text-slate-500"}`}>{formatDate(r.date)}</td>
                  <td className={`py-2 pr-4 font-medium text-xs ${dark?"text-white":"text-slate-700"}`}>{r.student_name}</td>
                  <td className={`py-2 pr-4 text-xs ${dark?"text-gray-300":"text-slate-600"}`}>{r.reason}</td>
                  <td className="py-2 pr-4">
                    <span className={`font-bold text-xs ${r.score>0?"text-emerald-600":"text-red-600"}`}>{r.score>0?"+":""}{r.score}</span>
                  </td>
                  <td className={`py-2 text-xs ${dark?"text-gray-400":"text-slate-500"}`}>{r.recorded_by}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════════
// PAGE: ATTENDANCE — with date picker, history view, class quick-pick, student search
// ════════════════════════════════════════════════════════════════════════════════
const AttendancePage = ({ token, currentUser, dark }) => {
  const [selectedClass, setSelectedClass] = useState(CLASSES[0]);
  const [period, setPeriod]               = useState("1");
  const [date, setDate]                   = useState(todayISO());
  const [viewMode, setViewMode]           = useState("today"); // today | history
  const [students, setStudents]           = useState([]);
  const [statuses, setStatuses]           = useState({});
  const [checkedPeriods, setCheckedPeriods] = useState([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [filterClass, setFilterClass]    = useState("");
  // history mode
  const [histClass,  setHistClass]  = useState(CLASSES[0]);
  const [histDate,   setHistDate]   = useState(todayISO());
  const [histPeriod, setHistPeriod] = useState("all");
  const [historyLog, setHistoryLog] = useState([]);
  const [histLoading, setHistLoading] = useState(false);

  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved]   = useState(false);
  const [toast, setToast]   = useState(null);
  const pollRef = useRef(null);

  // Load students
  useEffect(()=>{
    setLoadingStudents(true);
    api(`students?class=${encodeURIComponent(selectedClass)}`,"GET",null,token)
      .then(setStudents).catch(()=>setToast({msg:"โหลดนักเรียนไม่สำเร็จ",type:"error"}))
      .finally(()=>setLoadingStudents(false));
  },[selectedClass,token]);

  const refreshCheckedPeriods = useCallback(()=>{
    api(`checked-periods?date=${date}&class=${encodeURIComponent(selectedClass)}`,"GET",null,token)
      .then(arr=>setCheckedPeriods(arr.map(Number))).catch(()=>{});
  },[date,selectedClass,token]);

  useEffect(()=>{
    if(viewMode!=="today") return;
    refreshCheckedPeriods();
    clearInterval(pollRef.current);
    pollRef.current = setInterval(refreshCheckedPeriods,10000);
    return()=>clearInterval(pollRef.current);
  },[refreshCheckedPeriods, viewMode]);

  const loadedPeriodRef = useRef(null);
  useEffect(()=>{
    if(viewMode!=="today") return;
    if(!students.length) return;
    const key=`${selectedClass}|${period}|${date}`;
    if(loadedPeriodRef.current===key) return;
    loadedPeriodRef.current=key;
    const def={}; students.forEach(s=>{def[s.id]="Present";});
    if(checkedPeriods.includes(parseInt(period))){
      api(`attendance?date=${date}&period=${period}&class=${encodeURIComponent(selectedClass)}`,"GET",null,token)
        .then(records=>{const map={};records.forEach(r=>{map[r.student_id]=r.status;});students.forEach(s=>{def[s.id]=map[s.id]||"Present";});setStatuses({...def});})
        .catch(()=>setStatuses({...def}));
    } else { setStatuses({...def}); }
    setSaved(false);
  },[students,period,selectedClass,date,token,viewMode]);

  useEffect(()=>{ loadedPeriodRef.current=null; },[period,selectedClass,date]);

  // Load history
  const loadHistory = useCallback(async()=>{
    setHistLoading(true);
    try{
      let url=`attendance?date=${histDate}&class=${encodeURIComponent(histClass)}`;
      if(histPeriod!=="all") url+=`&period=${histPeriod}`;
      setHistoryLog(await api(url,"GET",null,token));
    }catch{} finally{setHistLoading(false);}
  },[histDate,histClass,histPeriod,token]);

  useEffect(()=>{ if(viewMode==="history") loadHistory(); },[viewMode,loadHistory]);

  const setStatus=(id,status)=>setStatuses(p=>({...p,[id]:status}));
  const handleSave=async()=>{
    setSaving(true);
    const records=students.map(s=>({student_id:s.id,date,period:parseInt(period),status:statuses[s.id]||"Present"}));
    try{
      await api("attendance","POST",{records},token);
      setSaved(true); setToast({msg:`✓ บันทึกคาบที่ ${period} เรียบร้อย`,type:"success"});
      setTimeout(()=>setSaved(false),4000); refreshCheckedPeriods();
    }catch(e){setToast({msg:`บันทึกไม่สำเร็จ: ${e.message}`,type:"error"});}
    setSaving(false);
  };

  const isAlreadyChecked=checkedPeriods.includes(parseInt(period));
  const summary=Object.values(statuses).reduce((acc,s)=>{acc[s]=(acc[s]||0)+1;return acc;},{});
  const card=`${dark?"bg-gray-800 border-gray-700":"bg-white border-slate-100"} rounded-2xl border shadow-sm`;

  // Filter students in record mode
  const filteredStudents = students.filter(s=>
    (!studentSearch || s.name.toLowerCase().includes(studentSearch.toLowerCase()) || (s.student_number||"").includes(studentSearch))
  );

  const histSummary=historyLog.reduce((acc,r)=>{acc[r.status]=(acc[r.status]||0)+1;return acc;},{});
  const statusLabel={Present:"มาเรียน",Absent:"ขาดเรียน",Leave:"ลา",Skip:"หนีเรียน"};
  const statusColor={Present:"text-emerald-700 bg-emerald-100",Absent:"text-red-700 bg-red-100",Leave:"text-amber-700 bg-amber-100",Skip:"text-slate-700 bg-slate-100"};

  const statBtn=(id,status)=>{
    const active=statuses[id]===status;
    const styles={
      Present:active?"bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-200":`${dark?"bg-gray-700 border-gray-600 text-gray-300":"bg-white border-slate-200 text-slate-500"} hover:border-emerald-400`,
      Absent: active?"bg-red-500 text-white border-red-500 shadow-md shadow-red-200":`${dark?"bg-gray-700 border-gray-600 text-gray-300":"bg-white border-slate-200 text-slate-500"} hover:border-red-400`,
      Leave:  active?"bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-200":`${dark?"bg-gray-700 border-gray-600 text-gray-300":"bg-white border-slate-200 text-slate-500"} hover:border-amber-400`,
      Skip:   active?"bg-slate-600 text-white border-slate-600 shadow-md":`${dark?"bg-gray-700 border-gray-600 text-gray-300":"bg-white border-slate-200 text-slate-500"} hover:border-slate-400`,
    };
    return(<button key={status} onClick={()=>setStatus(id,status)} className={`px-2 py-1 rounded-lg border text-xs font-medium transition-all active:scale-95 ${styles[status]}`}>
      {status==="Present"?"✓":status==="Absent"?"✗":status==="Leave"?"L":"S"}
    </button>);
  };

  return(
    <div className="space-y-4">
      {toast&&<Toast msg={toast.msg} type={toast.type} onClose={()=>setToast(null)}/>}
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-xl font-bold ${dark?"text-white":"text-slate-800"}`}>เช็กชื่อนักเรียน</h1>
          <p className={`text-sm ${dark?"text-gray-400":"text-slate-500"}`}>บันทึกและดูประวัติการมาเรียน</p>
        </div>
      </div>

      {/* Mode toggle */}
      <div className={`flex gap-1 p-1 rounded-xl w-fit ${dark?"bg-gray-800":"bg-slate-100"}`}>
        {[{id:"today",label:"📋 เช็กชื่อ"},{id:"history",label:"🕐 ดูย้อนหลัง"}].map(m=>(
          <button key={m.id} onClick={()=>setViewMode(m.id)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition
              ${viewMode===m.id?(dark?"bg-gray-600 text-white shadow":"bg-white text-slate-800 shadow-sm"):(dark?"text-gray-400":"text-slate-500")}`}>
            {m.label}
          </button>
        ))}
      </div>

      {/* ══ RECORD MODE ══ */}
      {viewMode==="today" && (<>
        <div className={`${card} p-4 space-y-4`}>
          {/* Row 1: class + date + today btn */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={`text-xs font-semibold block mb-1.5 ${dark?"text-gray-400":"text-slate-600"}`}>ชั้นเรียน</label>
              <select value={selectedClass} onChange={e=>{setSelectedClass(e.target.value);setSaved(false);}}
                className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}>
                {CLASSES.map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1.5 ${dark?"text-gray-400":"text-slate-600"}`}>วันที่บันทึก</label>
              <input type="date" value={date} onChange={e=>{setDate(e.target.value);setSaved(false);}}
                className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}/>
            </div>
            <div className="flex items-end">
              <button onClick={()=>setDate(todayISO())}
                className={`w-full px-3 py-2 rounded-xl border text-sm font-semibold transition
                  ${date===todayISO()?"bg-blue-500 text-white border-blue-500":dark?"bg-gray-700 border-gray-600 text-gray-300 hover:border-blue-400":"bg-white border-slate-200 text-slate-600 hover:border-blue-400"}`}>
                📅 วันนี้
              </button>
            </div>
          </div>

          {/* Period grid */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className={`text-xs font-semibold ${dark?"text-gray-400":"text-slate-600"}`}>เลือกคาบเรียน</label>
              <div className="flex items-center gap-3 text-[10px]">
                <span className="flex items-center gap-1 text-blue-600 font-medium"><span className="w-3 h-3 rounded bg-blue-500 inline-block"/> กำลังดู</span>
                <span className="flex items-center gap-1 text-emerald-600 font-medium"><span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-400 inline-block"/> เช็กแล้ว</span>
                <span className={`flex items-center gap-1 ${dark?"text-gray-400":"text-slate-400"}`}><span className={`w-3 h-3 rounded border inline-block ${dark?"border-gray-600 bg-gray-700":"border-slate-200 bg-white"}`}/> ยังไม่เช็ก</span>
              </div>
            </div>
            <div className="grid grid-cols-8 gap-2">
              {[1,2,3,4,5,6,7,8].map(p=>{
                const isChecked=checkedPeriods.includes(p),isSelected=parseInt(period)===p;
                return(<button key={p} onClick={()=>setPeriod(String(p))}
                  className={`relative flex flex-col items-center justify-center py-2.5 rounded-xl border text-xs font-bold transition-all active:scale-95 select-none
                    ${isSelected?"bg-blue-500 text-white border-blue-500 shadow-md shadow-blue-200 scale-105"
                      :isChecked?(dark?"bg-emerald-900/30 border-emerald-500 text-emerald-300":"bg-emerald-50 border-emerald-400 text-emerald-700")
                      :(dark?"bg-gray-700 border-gray-600 text-gray-300 hover:border-blue-400":"bg-white border-slate-200 text-slate-600 hover:border-blue-400")}`}>
                  คาบ {p}
                  {isChecked&&(<span className={`absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full flex items-center justify-center shadow ${isSelected?"bg-white":"bg-emerald-500"}`}>
                    <svg width="9" height="9" viewBox="0 0 10 10" fill="none"><polyline points="1.5,5.5 4,8 8.5,2" stroke={isSelected?"#10b981":"white"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </span>)}
                </button>);
              })}
            </div>
            {isAlreadyChecked&&(<div className={`mt-3 flex items-center gap-2.5 p-3 rounded-xl border ${dark?"bg-emerald-900/20 border-emerald-700":"bg-emerald-50 border-emerald-200"}`}>
              <div className="w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0"><Icon name="check" size={14} className="text-white"/></div>
              <div>
                <p className={`text-sm font-semibold ${dark?"text-emerald-300":"text-emerald-800"}`}>คาบที่ {period} — บันทึกแล้ว</p>
                <p className={`text-xs ${dark?"text-emerald-400":"text-emerald-600"}`}>สามารถแก้ไขและบันทึกซ้ำได้</p>
              </div>
            </div>)}
          </div>

          {/* Summary + search */}
          <div className={`pt-3 border-t space-y-3 ${dark?"border-gray-700":"border-slate-100"}`}>
            <div className="flex flex-wrap gap-2">
              {[["Present","emerald","มาเรียน"],["Absent","red","ขาดเรียน"],["Leave","amber","ลา"],["Skip","slate","หนีเรียน"]].map(([s,c,label])=>(
                <span key={s} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-${c}-100 text-${c}-700`}>
                  <span className={`w-1.5 h-1.5 rounded-full bg-${c}-500 inline-block`}/>{label}: {summary[s]||0}
                </span>
              ))}
            </div>
            {/* Search in student list */}
            <div className="relative">
              <Icon name="search" size={15} className={`absolute left-3 top-1/2 -translate-y-1/2 ${dark?"text-gray-500":"text-slate-400"}`}/>
              <input value={studentSearch} onChange={e=>setStudentSearch(e.target.value)}
                placeholder="ค้นหาชื่อหรือเลขประจำตัว…"
                className={`w-full pl-9 pr-4 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500
                  ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}/>
            </div>
          </div>
        </div>

        {/* Student list */}
        <div className={card}>
          <div className={`hidden sm:grid grid-cols-12 gap-2 px-4 py-3 border-b text-xs font-semibold ${dark?"border-gray-700 text-gray-400":"border-slate-100 text-slate-500"}`}>
            <div className="col-span-1">#</div><div className="col-span-5">ชื่อนักเรียน</div>
            <div className="col-span-6 grid grid-cols-4 gap-1 text-center">
              <span className="text-emerald-600">มาเรียน</span><span className="text-red-600">ขาดเรียน</span><span className="text-amber-600">ลา</span><span className="text-slate-600">หนีเรียน</span>
            </div>
          </div>
          <div className="divide-y divide-slate-50">
            {loadingStudents?(<div className="flex items-center justify-center py-12 gap-2 text-slate-400"><Spinner size={20}/><span className="text-sm">กำลังโหลด…</span></div>)
             :filteredStudents.length===0?(<p className={`p-6 text-center text-sm ${dark?"text-gray-400":"text-slate-500"}`}>{studentSearch?"ไม่พบนักเรียนที่ค้นหา":"ไม่พบนักเรียน"}</p>)
             :filteredStudents.map((s,idx)=>(
              <div key={s.id} className={`grid grid-cols-12 gap-2 px-4 py-3 items-center ${dark?"hover:bg-gray-700/50":"hover:bg-slate-50"} transition`}>
                <div className={`col-span-1 text-xs font-bold ${dark?"text-gray-500":"text-slate-400"}`}>{idx+1}</div>
                <div className="col-span-5 flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${avatarGrad(s.name)} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>{s.name.charAt(0)}</div>
                  <div>
                    <p className={`text-sm font-semibold ${dark?"text-white":"text-slate-800"}`}>{s.name}</p>
                    <p className={`text-xs ${dark?"text-gray-500":"text-slate-400"}`}>#{s.student_number}</p>
                  </div>
                </div>
                <div className="col-span-6 grid grid-cols-4 gap-1">
                  {["Present","Absent","Leave","Skip"].map(st=>statBtn(s.id,st))}
                </div>
              </div>
            ))}
          </div>
          <div className={`p-4 border-t ${dark?"border-gray-700":"border-slate-100"}`}>
            <button onClick={handleSave} disabled={saving||students.length===0}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-sm text-white transition-all active:scale-95 disabled:opacity-50"
              style={{background:saved?"#10b981":"linear-gradient(135deg,#3b82f6,#1d4ed8)"}}>
              {saving?<><Spinner size={16}/> กำลังบันทึก…</>:saved?<><Icon name="check" size={16}/> บันทึกแล้ว!</>:<><Icon name="save" size={16}/> บันทึกการเช็กชื่อ</>}
            </button>
            {saved&&<p className="mt-2 text-xs text-emerald-600">✓ คะแนนความประพฤติถูกอัปเดตอัตโนมัติ</p>}
          </div>
        </div>
      </>)}

      {/* ══ HISTORY MODE ══ */}
      {viewMode==="history" && (
        <div className="space-y-4">
          <div className={`${card} p-4`}>
            <h3 className={`font-bold mb-3 ${dark?"text-white":"text-slate-800"}`}>🕐 ดูประวัติการเช็กชื่อย้อนหลัง</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
              <div>
                <label className={`text-xs font-semibold block mb-1.5 ${dark?"text-gray-400":"text-slate-600"}`}>ชั้นเรียน</label>
                <select value={histClass} onChange={e=>setHistClass(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}>
                  {CLASSES.map(c=><option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1.5 ${dark?"text-gray-400":"text-slate-600"}`}>วันที่</label>
                <input type="date" value={histDate} onChange={e=>setHistDate(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}/>
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1.5 ${dark?"text-gray-400":"text-slate-600"}`}>คาบเรียน</label>
                <select value={histPeriod} onChange={e=>setHistPeriod(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}>
                  <option value="all">ทุกคาบ</option>
                  {[1,2,3,4,5,6,7,8].map(p=><option key={p} value={p}>คาบ {p}</option>)}
                </select>
              </div>
            </div>
            {/* Navigation */}
            <div className="flex gap-2 flex-wrap">
              <button onClick={loadHistory}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-semibold"
                style={{background:"linear-gradient(135deg,#3b82f6,#1d4ed8)"}}>
                <Icon name="search" size={14}/> ค้นหา
              </button>
              <button onClick={()=>{const d=new Date(histDate);d.setDate(d.getDate()-1);setHistDate(d.toISOString().split("T")[0]);}}
                className={`px-3 py-2 rounded-xl border text-sm font-medium transition ${dark?"bg-gray-700 border-gray-600 text-gray-300":"bg-white border-slate-200 text-slate-600"} hover:border-blue-400`}>
                ◀ วันก่อน
              </button>
              <button onClick={()=>setHistDate(todayISO())}
                className={`px-3 py-2 rounded-xl border text-sm font-medium transition ${dark?"bg-gray-700 border-gray-600 text-gray-300":"bg-white border-slate-200 text-slate-600"} hover:border-blue-400`}>
                วันนี้
              </button>
              <button onClick={()=>{const d=new Date(histDate);d.setDate(d.getDate()+1);setHistDate(d.toISOString().split("T")[0]);}}
                className={`px-3 py-2 rounded-xl border text-sm font-medium transition ${dark?"bg-gray-700 border-gray-600 text-gray-300":"bg-white border-slate-200 text-slate-600"} hover:border-blue-400`}>
                วันถัดไป ▶
              </button>
            </div>
          </div>

          {/* Summary bar */}
          {historyLog.length>0&&(
            <div className={`${card} p-4`}>
              <div className="flex items-center justify-between mb-2">
                <p className={`font-bold text-sm ${dark?"text-white":"text-slate-800"}`}>
                  {histClass} · {formatDate(histDate)}{histPeriod!=="all"?` · คาบ ${histPeriod}`:""}
                </p>
                <span className={`text-xs ${dark?"text-gray-400":"text-slate-500"}`}>{historyLog.length} รายการ</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[["Present","emerald","มาเรียน"],["Absent","red","ขาดเรียน"],["Leave","amber","ลา"],["Skip","slate","หนีเรียน"]].map(([s,c,label])=>(
                  <span key={s} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-semibold bg-${c}-100 text-${c}-700`}>
                    <span className={`w-2 h-2 rounded-full bg-${c}-500 inline-block`}/>{label}: {histSummary[s]||0}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Table */}
          <div className={card}>
            {histLoading?(<div className="flex justify-center py-10"><Spinner size={28} className="text-blue-400"/></div>)
             :historyLog.length===0?(<div className={`text-center py-12 ${dark?"text-gray-500":"text-slate-400"}`}>
                <Icon name="history" size={40} className="mx-auto mb-3 opacity-30"/>
                <p className="text-sm font-medium">ไม่พบข้อมูล กด "ค้นหา" เพื่อโหลด</p>
              </div>)
             :(<>
                <div className={`hidden sm:grid grid-cols-12 gap-2 px-4 py-3 border-b text-xs font-semibold ${dark?"border-gray-700 text-gray-400":"border-slate-100 text-slate-500"}`}>
                  <div className="col-span-1">คาบ</div>
                  <div className="col-span-2">รหัส</div>
                  <div className="col-span-4">ชื่อ</div>
                  <div className="col-span-2">ชั้น</div>
                  <div className="col-span-3">สถานะ</div>
                </div>
                <div className="divide-y divide-slate-50 max-h-[520px] overflow-y-auto">
                  {historyLog.map((r,i)=>(
                    <div key={i} className={`grid grid-cols-12 gap-2 px-4 py-2.5 items-center ${dark?"hover:bg-gray-700/50 border-gray-700":"hover:bg-slate-50"} transition`}>
                      <div className={`col-span-1 text-xs font-bold ${dark?"text-blue-400":"text-blue-600"}`}>{r.period}</div>
                      <div className={`col-span-2 text-xs font-mono ${dark?"text-gray-400":"text-slate-500"}`}>{r.student_number}</div>
                      <div className="col-span-4 flex items-center gap-2">
                        <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${avatarGrad(r.student_name||"")} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>{(r.student_name||"?").charAt(0)}</div>
                        <span className={`text-sm font-medium truncate ${dark?"text-white":"text-slate-800"}`}>{r.student_name}</span>
                      </div>
                      <div className={`col-span-2 text-xs ${dark?"text-gray-400":"text-slate-500"}`}>{r.class}</div>
                      <div className="col-span-3">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold ${statusColor[r.status]||"text-slate-700 bg-slate-100"}`}>
                          {statusLabel[r.status]||r.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>)
            }
          </div>
        </div>
      )}
    </div>
  );
};
const BehaviorPage = ({ token, currentUser, dark, onOpenProfile }) => {
  const [students,   setStudents]  = useState([]);
  const [records,    setRecords]   = useState([]);
  const [search,     setSearch]    = useState("");
  const [selectedId, setSelectedId]= useState(null);
  const [showForm,   setShowForm]  = useState(false);
  const [form,       setForm]      = useState({student_id:"",reason:"",score:"",date:todayISO()});
  const [formMsg,    setFormMsg]   = useState("");
  const [loading,    setLoading]   = useState(true);
  const [toast,      setToast]     = useState(null);

  const load = useCallback(async()=>{
    try { const [s,b]=await Promise.all([api("students","GET",null,token),api("behavior","GET",null,token)]); setStudents(s); setRecords(b); }
    catch {} finally { setLoading(false); }
  },[token]);
  useEffect(()=>{ load(); const t=setInterval(load,20000); return()=>clearInterval(t); },[load]);

  const handleSubmit = async () => {
    if (!form.student_id||!form.reason||!form.score){setFormMsg("กรุณากรอกข้อมูลให้ครบ");return;}
    try {
      await api("behavior","POST",{...form,score:parseFloat(form.score)},token);
      setFormMsg("✓ เพิ่มบันทึกเรียบร้อย"); setToast({msg:"เพิ่มบันทึกความประพฤติแล้ว",type:"success"});
      setTimeout(()=>{setFormMsg("");setShowForm(false);load();},1500);
    } catch(e) { setFormMsg(e.message); }
  };

  const canAdd = ["Admin","Teacher","Homeroom Teacher","Student Council"].includes(currentUser.role);
  const filtered = students.filter(s=>s.name.toLowerCase().includes(search.toLowerCase())||(s.student_number||"").includes(search)||s.class.toLowerCase().includes(search.toLowerCase()));
  const card = `${dark?"bg-gray-800 border-gray-700":"bg-white border-slate-100"} rounded-2xl border shadow-sm`;

  const StudentDetail = ({studentId}) => {
    const s=students.find(st=>st.id==studentId); if(!s) return null;
    const rec=records.filter(r=>r.student_id==studentId).sort((a,b)=>new Date(b.date)-new Date(a.date));
    return (
      <div className={card}>
        <div className={`p-4 border-b ${dark?"border-gray-700":"border-slate-100"} flex items-start justify-between`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${avatarGrad(s.name)} flex items-center justify-center text-white font-bold flex-shrink-0`}>{s.name.charAt(0)}</div>
            <div>
              <h3 className={`font-bold ${dark?"text-white":"text-slate-800"}`}>{s.name}</h3>
              <p className={`text-xs ${dark?"text-gray-400":"text-slate-500"}`}>#{s.student_number} · {s.class}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ScoreBadge score={s.behavior_score}/>
            <button onClick={()=>onOpenProfile(s)} className={`text-xs px-2 py-1 rounded-lg ${dark?"bg-gray-700 text-blue-400":"bg-blue-50 text-blue-600"}`}>โปรไฟล์</button>
            <button onClick={()=>setSelectedId(null)} className={dark?"text-gray-400":"text-slate-400"}><Icon name="close" size={18}/></button>
          </div>
        </div>
        {rec.length===0
          ? <p className={`p-6 text-sm text-center ${dark?"text-gray-400":"text-slate-500"}`}>ยังไม่มีบันทึก</p>
          : <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className={`border-b ${dark?"border-gray-700 text-gray-400":"border-slate-100 text-slate-500"}`}>
                  {["วันที่","เหตุผล","คะแนน","บันทึกโดย"].map(h=><th key={h} className="text-left text-xs font-semibold px-4 py-2.5">{h}</th>)}
                </tr></thead>
                <tbody>
                  {rec.map(r=>(
                    <tr key={r.id} className={`border-b ${dark?"border-gray-700":"border-slate-50"}`}>
                      <td className={`px-4 py-2.5 text-xs ${dark?"text-gray-400":"text-slate-500"}`}>{formatDate(r.date)}</td>
                      <td className={`px-4 py-2.5 text-xs ${dark?"text-white":"text-slate-700"}`}>{r.reason}</td>
                      <td className={`px-4 py-2.5 font-bold text-xs ${r.score>0?"text-emerald-600":"text-red-600"}`}>{r.score>0?"+":""}{r.score}</td>
                      <td className={`px-4 py-2.5 text-xs ${dark?"text-gray-400":"text-slate-500"}`}>{r.recorded_by}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr className={dark?"bg-gray-700/50":"bg-slate-50"}>
                  <td colSpan="2" className={`px-4 py-2.5 text-xs font-bold ${dark?"text-gray-300":"text-slate-600"}`}>คะแนนรวม</td>
                  <td className={`px-4 py-2.5 font-bold text-sm ${s.behavior_score>=70?"text-emerald-600":"text-red-600"}`}>{s.behavior_score}</td>
                  <td/>
                </tr></tfoot>
              </table>
            </div>
        }
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {toast&&<Toast msg={toast.msg} type={toast.type} onClose={()=>setToast(null)}/>}
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-xl font-bold ${dark?"text-white":"text-slate-800"}`}>บันทึกความประพฤติ</h1>
          <p className={`text-sm ${dark?"text-gray-400":"text-slate-500"}`}>ติดตามพฤติกรรมนักเรียน</p>
        </div>
        {canAdd&&(
          <button onClick={()=>setShowForm(!showForm)} className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-semibold" style={{background:"linear-gradient(135deg,#3b82f6,#1d4ed8)"}}>
            <Icon name="plus" size={16}/> เพิ่มบันทึก
          </button>
        )}
      </div>
      {showForm&&(
        <div className={`${card} p-4`}>
          <h3 className={`font-bold mb-3 ${dark?"text-white":"text-slate-800"}`}>เพิ่มบันทึกความประพฤติ</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {label:"นักเรียน",key:"student_id",select:true,opts:students.map(s=>({v:s.id,l:`${s.name} (${s.class})`})),placeholder:"เลือกนักเรียน…"},
              {label:"เหตุผล",  key:"reason",   select:true,opts:["หนีเรียน","มาสาย","ขาดเรียน","ฝ่าฝืนระเบียบ","ช่วยงานโรงเรียน","ผลการเรียนดีเด่น","ตัวแทนโรงเรียน","ความประพฤติดี","ลาป่วย/กิจ"].map(r=>({v:r,l:r})),placeholder:"เลือกเหตุผล…"},
            ].map(f=>(
              <div key={f.key}>
                <label className={`text-xs font-semibold block mb-1 ${dark?"text-gray-400":"text-slate-600"}`}>{f.label}</label>
                <select value={form[f.key]} onChange={e=>setForm(p=>({...p,[f.key]:e.target.value}))}
                  className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}>
                  <option value="">{f.placeholder}</option>
                  {f.opts.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}
                </select>
              </div>
            ))}
            <div>
              <label className={`text-xs font-semibold block mb-1 ${dark?"text-gray-400":"text-slate-600"}`}>คะแนน (+/-)</label>
              <input type="number" value={form.score} onChange={e=>setForm(p=>({...p,score:e.target.value}))} placeholder="-10 หรือ +5"
                className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}/>
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${dark?"text-gray-400":"text-slate-600"}`}>วันที่</label>
              <input type="date" value={form.date} onChange={e=>setForm(p=>({...p,date:e.target.value}))}
                className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}/>
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={handleSubmit} className="px-4 py-2 rounded-xl text-white text-sm font-semibold" style={{background:"linear-gradient(135deg,#3b82f6,#1d4ed8)"}}>บันทึก</button>
            <button onClick={()=>setShowForm(false)} className={`px-4 py-2 rounded-xl text-sm font-semibold ${dark?"bg-gray-700 text-gray-300":"bg-slate-100 text-slate-600"}`}>ยกเลิก</button>
          </div>
          {formMsg&&<p className={`mt-2 text-xs ${formMsg.startsWith("✓")?"text-emerald-600":"text-red-600"}`}>{formMsg}</p>}
        </div>
      )}
      <div className={`${card} p-4`}>
        <div className="relative">
          <Icon name="search" size={16} className={`absolute left-3 top-1/2 -translate-y-1/2 ${dark?"text-gray-500":"text-slate-400"}`}/>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ค้นหานักเรียน…"
            className={`w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}/>
        </div>
      </div>
      {selectedId&&<StudentDetail studentId={selectedId}/>}
      <div className={card}>
        {loading?<div className="flex justify-center py-12"><Spinner size={24}/></div>
         :<div className="divide-y divide-slate-50">
           {filtered.map(s=>{
             const cnt=records.filter(r=>r.student_id==s.id).length;
             return (
               <div key={s.id} className={`flex items-center gap-3 px-4 py-3 cursor-pointer ${dark?"hover:bg-gray-700":"hover:bg-slate-50"} transition`}
                 onClick={()=>setSelectedId(selectedId==s.id?null:s.id)}>
                 <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${avatarGrad(s.name)} flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}>{s.name.charAt(0)}</div>
                 <div className="flex-1 min-w-0">
                   <p className={`text-sm font-semibold truncate ${dark?"text-white":"text-slate-800"}`}>{s.name}</p>
                   <p className={`text-xs ${dark?"text-gray-500":"text-slate-400"}`}>#{s.student_number} · {s.class} · {cnt} บันทึก</p>
                 </div>
                 <ScoreBadge score={s.behavior_score}/>
               </div>
             );
           })}
         </div>
        }
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════════
// PAGE: STUDENTS
// ════════════════════════════════════════════════════════════════════════════════
const StudentsPage = ({ token, currentUser, dark, onOpenProfile }) => {
  const [students,    setStudents]    = useState([]);
  const [search,      setSearch]      = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [showForm,    setShowForm]    = useState(false);
  const [editing,     setEditing]     = useState(null);
  const [page,        setPage]        = useState(1);
  const [form,        setForm]        = useState({student_number:"",name:"",class:CLASSES[0],gender:"Male"});
  const [msg,         setMsg]         = useState("");
  const [loading,     setLoading]     = useState(true);
  const [toast,       setToast]       = useState(null);
  const PER_PAGE=10, isAdmin=currentUser.role==="Admin";

  const load=useCallback(async()=>{ try{setStudents(await api("students","GET",null,token));}catch{}finally{setLoading(false);} },[token]);
  useEffect(()=>{load();},[load]);

  const filtered=students.filter(s=>(s.name.toLowerCase().includes(search.toLowerCase())||(s.student_number||"").includes(search))&&(filterClass===""||s.class===filterClass));
  const paginated=filtered.slice((page-1)*PER_PAGE,page*PER_PAGE);

  const openAdd=()=>{setForm({student_number:"",name:"",class:CLASSES[0],gender:"Male"});setEditing(null);setShowForm(true);};
  const openEdit=s=>{setForm({student_number:s.student_number,name:s.name,class:s.class,gender:s.gender});setEditing(s.id);setShowForm(true);};

  const handleSubmit=async()=>{
    if(!form.student_number||!form.name){setMsg("กรุณากรอกข้อมูลให้ครบ");return;}
    try {
      if(editing){await api(`students/${editing}`,"PUT",form,token);setMsg("✓ แก้ไขแล้ว");}
      else{await api("students","POST",form,token);setMsg("✓ เพิ่มนักเรียนแล้ว");}
      setToast({msg:editing?"แก้ไขสำเร็จ":"เพิ่มนักเรียนสำเร็จ",type:"success"});
      setTimeout(()=>{setMsg("");setShowForm(false);load();},1500);
    } catch(e){setMsg(e.message);}
  };
  const handleDelete=async id=>{
    if(!window.confirm("ยืนยันการลบ?"))return;
    try{await api(`students/${id}`,"DELETE",null,token);load();setToast({msg:"ลบนักเรียนแล้ว",type:"success"});}
    catch(e){setToast({msg:e.message,type:"error"});}
  };
  const card=`${dark?"bg-gray-800 border-gray-700":"bg-white border-slate-100"} rounded-2xl border shadow-sm`;

  return (
    <div className="space-y-4">
      {toast&&<Toast msg={toast.msg} type={toast.type} onClose={()=>setToast(null)}/>}
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-xl font-bold ${dark?"text-white":"text-slate-800"}`}>ข้อมูลนักเรียน</h1>
          <p className={`text-sm ${dark?"text-gray-400":"text-slate-500"}`}>{students.length} คน</p>
        </div>
        {isAdmin&&(
          <button onClick={openAdd} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-white text-sm font-semibold" style={{background:"linear-gradient(135deg,#3b82f6,#1d4ed8)"}}>
            <Icon name="plus" size={15}/> เพิ่มนักเรียน
          </button>
        )}
      </div>
      {showForm&&(
        <div className={`${card} p-4`}>
          <h3 className={`font-bold mb-3 ${dark?"text-white":"text-slate-800"}`}>{editing?"แก้ไข":"เพิ่มนักเรียนใหม่"}</h3>
          <div className="grid grid-cols-2 gap-3">
            {[{label:"รหัสนักเรียน",key:"student_number",ph:"6001"},{label:"ชื่อ-นามสกุล",key:"name",ph:"สมชาย ใจดี"}].map(f=>(
              <div key={f.key} className={f.key==="name"?"col-span-2 sm:col-span-1":""}>
                <label className={`text-xs font-semibold block mb-1 ${dark?"text-gray-400":"text-slate-600"}`}>{f.label}</label>
                <input value={form[f.key]} onChange={e=>setForm(p=>({...p,[f.key]:e.target.value}))} placeholder={f.ph}
                  className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}/>
              </div>
            ))}
            {[{label:"ชั้นเรียน",key:"class",opts:CLASSES.map(c=>({v:c,l:c}))},{label:"เพศ",key:"gender",opts:[{v:"Male",l:"ชาย"},{v:"Female",l:"หญิง"}]}].map(f=>(
              <div key={f.key}>
                <label className={`text-xs font-semibold block mb-1 ${dark?"text-gray-400":"text-slate-600"}`}>{f.label}</label>
                <select value={form[f.key]} onChange={e=>setForm(p=>({...p,[f.key]:e.target.value}))}
                  className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}>
                  {f.opts.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}
                </select>
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={handleSubmit} className="px-4 py-2 rounded-xl text-white text-sm font-semibold" style={{background:"linear-gradient(135deg,#3b82f6,#1d4ed8)"}}>{editing?"บันทึก":"เพิ่ม"}</button>
            <button onClick={()=>setShowForm(false)} className={`px-4 py-2 rounded-xl text-sm font-semibold ${dark?"bg-gray-700 text-gray-300":"bg-slate-100 text-slate-600"}`}>ยกเลิก</button>
          </div>
          {msg&&<p className={`mt-2 text-xs ${msg.startsWith("✓")?"text-emerald-600":"text-red-600"}`}>{msg}</p>}
        </div>
      )}
      <div className={`${card} p-4 flex gap-2 flex-wrap`}>
        <div className="relative flex-1 min-w-[180px]">
          <Icon name="search" size={16} className={`absolute left-3 top-1/2 -translate-y-1/2 ${dark?"text-gray-500":"text-slate-400"}`}/>
          <input value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder="ค้นหา…"
            className={`w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}/>
        </div>
        <select value={filterClass} onChange={e=>{setFilterClass(e.target.value);setPage(1);}}
          className={`px-3 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${dark?"bg-gray-700 border-gray-600 text-white":"bg-white border-slate-200"}`}>
          <option value="">ทุกชั้น</option>{CLASSES.map(c=><option key={c}>{c}</option>)}
        </select>
      </div>
      <div className={card}>
        <div className={`hidden sm:grid grid-cols-12 gap-2 px-4 py-3 border-b text-xs font-semibold ${dark?"border-gray-700 text-gray-400":"border-slate-100 text-slate-500"}`}>
          <div className="col-span-1">#</div><div className="col-span-4">ชื่อ</div><div className="col-span-3">ชั้น</div><div className="col-span-2">เพศ</div><div className="col-span-1 text-right">คะแนน</div>{isAdmin&&<div className="col-span-1 text-right">จัดการ</div>}
        </div>
        {loading?<div className="flex justify-center py-12"><Spinner size={24}/></div>
         :<div className="divide-y divide-slate-50">
           {paginated.map((s,i)=>(
             <div key={s.id} className={`grid grid-cols-12 gap-2 px-4 py-3 items-center ${dark?"hover:bg-gray-700":"hover:bg-slate-50"} transition cursor-pointer`}
               onClick={()=>onOpenProfile(s)}>
               <div className={`col-span-1 text-xs ${dark?"text-gray-500":"text-slate-400"}`}>{(page-1)*PER_PAGE+i+1}</div>
               <div className="col-span-4 flex items-center gap-2">
                 <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${avatarGrad(s.name)} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>{s.name.charAt(0)}</div>
                 <div>
                   <p className={`text-sm font-semibold ${dark?"text-white":"text-slate-800"}`}>{s.name}</p>
                   <p className={`text-xs ${dark?"text-gray-500":"text-slate-400"}`}>#{s.student_number}</p>
                 </div>
               </div>
               <div className={`col-span-3 text-xs ${dark?"text-gray-300":"text-slate-600"}`}>{s.class}</div>
               <div className="col-span-2"><span className={`text-xs px-2 py-0.5 rounded-full ${s.gender==="Male"?"bg-blue-100 text-blue-700":"bg-pink-100 text-pink-700"}`}>{s.gender==="Male"?"ชาย":"หญิง"}</span></div>
               <div className="col-span-1 flex justify-end"><ScoreBadge score={s.behavior_score}/></div>
               {isAdmin&&(
                 <div className="col-span-1 flex justify-end gap-1" onClick={e=>e.stopPropagation()}>
                   <button onClick={()=>openEdit(s)} className={`p-1.5 rounded-lg ${dark?"hover:bg-gray-600":"hover:bg-slate-100"} transition`}><Icon name="edit" size={14} className={dark?"text-gray-400":"text-slate-500"}/></button>
                   <button onClick={()=>handleDelete(s.id)} className="p-1.5 rounded-lg hover:bg-red-50 transition"><Icon name="trash" size={14} className="text-red-400"/></button>
                 </div>
               )}
             </div>
           ))}
         </div>
        }
        {filtered.length>PER_PAGE&&(
          <div className={`flex items-center justify-between px-4 py-3 border-t ${dark?"border-gray-700":"border-slate-100"}`}>
            <span className={`text-xs ${dark?"text-gray-400":"text-slate-500"}`}>แสดง {(page-1)*PER_PAGE+1}–{Math.min(page*PER_PAGE,filtered.length)} จาก {filtered.length}</span>
            <div className="flex gap-1">
              {[...Array(Math.ceil(filtered.length/PER_PAGE))].map((_,i)=>(
                <button key={i} onClick={()=>setPage(i+1)}
                  className={`w-7 h-7 rounded-lg text-xs font-medium transition ${page===i+1?"bg-blue-500 text-white":dark?"bg-gray-700 text-gray-400":"bg-slate-100 text-slate-600"}`}>{i+1}</button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════════
// PAGE: REPORTS
// ════════════════════════════════════════════════════════════════════════════════
const ReportsPage = ({ token, dark }) => {
  const [students,setStudents]=useState([]);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{api("students","GET",null,token).then(setStudents).catch(()=>{}).finally(()=>setLoading(false));},[token]);
  const byClass=CLASSES.map(c=>({class:c,count:students.filter(s=>s.class===c).length,avg:students.filter(s=>s.class===c).reduce((a,b)=>a+b.behavior_score,0)/(students.filter(s=>s.class===c).length||1)}));
  const maxCount=Math.max(...byClass.map(c=>c.count),1);
  const card=`${dark?"bg-gray-800 border-gray-700":"bg-white border-slate-100"} rounded-2xl border shadow-sm p-4`;
  return (
    <div className="space-y-4">
      <div><h1 className={`text-xl font-bold ${dark?"text-white":"text-slate-800"}`}>รายงานและสถิติ</h1></div>
      {loading?<div className="flex justify-center py-12"><Spinner size={32}/></div>:<>
        <div className={card}>
          <h3 className={`font-bold mb-4 ${dark?"text-white":"text-slate-800"}`}>จำนวนนักเรียนแต่ละชั้น</h3>
          <div className="space-y-3">
            {byClass.map(c=>(
              <div key={c.class}>
                <div className="flex justify-between mb-1">
                  <span className={`text-sm ${dark?"text-gray-300":"text-slate-600"}`}>{c.class}</span>
                  <span className={`text-xs font-bold ${dark?"text-white":"text-slate-800"}`}>{c.count} คน</span>
                </div>
                <div className={`h-2 rounded-full ${dark?"bg-gray-700":"bg-slate-100"}`}>
                  <div className="h-2 rounded-full" style={{width:`${(c.count/maxCount)*100}%`,background:"linear-gradient(to right,#3b82f6,#60a5fa)"}}/>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className={card}>
            <h3 className={`font-bold mb-4 ${dark?"text-white":"text-slate-800"}`}>คะแนนเฉลี่ยแต่ละชั้น</h3>
            {byClass.map(c=>(
              <div key={c.class} className={`flex items-center justify-between py-1.5 border-b last:border-0 ${dark?"border-gray-700":"border-slate-100"}`}>
                <span className={`text-sm ${dark?"text-gray-300":"text-slate-600"}`}>{c.class}</span>
                <ScoreBadge score={Math.round(c.avg)}/>
              </div>
            ))}
          </div>
          <div className={card}>
            <h3 className={`font-bold mb-4 ${dark?"text-white":"text-slate-800"}`}>สรุปคะแนนความประพฤติ</h3>
            {[
              {label:"คะแนนเต็ม (100)", count:students.filter(s=>s.behavior_score===100).length, color:"text-emerald-600"},
              {label:"ดี (90–99)",       count:students.filter(s=>s.behavior_score>=90&&s.behavior_score<100).length, color:"text-blue-600"},
              {label:"พอใช้ (70–89)",   count:students.filter(s=>s.behavior_score>=70&&s.behavior_score<90).length, color:"text-amber-600"},
              {label:"ต่ำกว่าเกณฑ์",   count:students.filter(s=>s.behavior_score<70).length, color:"text-red-600"},
            ].map(r=>(
              <div key={r.label} className={`flex items-center justify-between py-1.5 border-b last:border-0 ${dark?"border-gray-700":"border-slate-100"}`}>
                <span className={`text-sm ${dark?"text-gray-300":"text-slate-600"}`}>{r.label}</span>
                <span className={`font-bold text-sm ${r.color}`}>{r.count}</span>
              </div>
            ))}
          </div>
        </div>
      </>}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════════
// PAGE: USERS
// ════════════════════════════════════════════════════════════════════════════════
const UsersPage = ({ token, dark }) => {
  const [users,setUsers]=useState([]);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{api("users","GET",null,token).then(setUsers).catch(()=>{}).finally(()=>setLoading(false));},[token]);
  const roleColors={Admin:{color:"bg-purple-100 text-purple-700",label:"ผู้ดูแลระบบ"},Teacher:{color:"bg-blue-100 text-blue-700",label:"ครูผู้สอน"},"Homeroom Teacher":{color:"bg-green-100 text-green-700",label:"ครูประจำชั้น"},"Student Council":{color:"bg-orange-100 text-orange-700",label:"สภานักเรียน"}};
  const card=`${dark?"bg-gray-800 border-gray-700":"bg-white border-slate-100"} rounded-2xl border shadow-sm`;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h1 className={`text-xl font-bold ${dark?"text-white":"text-slate-800"}`}>จัดการผู้ใช้งาน</h1></div>
        <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-white text-sm font-semibold" style={{background:"linear-gradient(135deg,#3b82f6,#1d4ed8)"}}>
          <Icon name="plus" size={15}/> เพิ่มผู้ใช้
        </button>
      </div>
      {loading?<div className="flex justify-center py-12"><Spinner size={32}/></div>
       :<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {users.map(u=>(
            <div key={u.id} className={`${card} p-4 flex items-start gap-3`}>
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${avatarGrad(u.name)} flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>{u.name.charAt(0)}</div>
              <div className="flex-1 min-w-0">
                <p className={`font-semibold text-sm ${dark?"text-white":"text-slate-800"}`}>{u.name}</p>
                <p className={`text-xs ${dark?"text-gray-400":"text-slate-500"} truncate`}>{u.email}</p>
                <span className={`inline-block mt-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${roleColors[u.role]?.color}`}>{roleColors[u.role]?.label}</span>
              </div>
            </div>
          ))}
        </div>
      }
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════════
// MAIN APP SHELL
// ════════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [user,        setUser]        = useState(null);
  const [token,       setToken]       = useState(null);
  const [page,        setPage]        = useState("dashboard");
  const [dark,        setDark]        = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileStudent,setProfileStudent] = useState(null); // global profile popup

  const handleLogin  = (u,t) => { setUser(u); setToken(t); };
  const handleLogout = async () => {
    try{ await api("logout","POST",null,token); }catch{}
    setUser(null); setToken(null); setPage("dashboard");
  };

  if (!user) return <LoginPage onLogin={handleLogin}/>;

  const TEACHER_PAGES = new Set(["dashboard","attendance","behavior","scores"]);
  const navItems = [
    {id:"dashboard", label:"แดชบอร์ด",          icon:"dashboard"},
    {id:"attendance",label:"เช็กชื่อนักเรียน",   icon:"attendance"},
    {id:"behavior",  label:"คะแนนความประพฤติ",   icon:"behavior"},
    {id:"scores",    label:"จัดการคะแนน",          icon:"score"},
    {id:"students",  label:"ข้อมูลนักเรียน",      icon:"students"},
    {id:"excel",     label:"Import / Export",      icon:"excel"},
    {id:"reports",   label:"รายงาน",              icon:"reports"},
    ...(user.role==="Admin"?[{id:"users",label:"จัดการผู้ใช้",icon:"users"}]:[]),
  ].filter(item => user.role==="Admin" || user.role==="Teacher" ? (user.role==="Teacher" ? TEACHER_PAGES.has(item.id) : true) : true);
  const pageTitleTH = {
    dashboard:"แดชบอร์ด",attendance:"เช็กชื่อนักเรียน",behavior:"คะแนนความประพฤติ",
    scores:"จัดการคะแนน",students:"ข้อมูลนักเรียน",excel:"Import / Export",
    reports:"รายงาน",users:"จัดการผู้ใช้",
  };
  const roleColorTH = {
    Admin:{color:"bg-purple-100 text-purple-700",label:"ผู้ดูแลระบบ"},
    Teacher:{color:"bg-blue-100 text-blue-700",label:"ครูผู้สอน"},
    "Homeroom Teacher":{color:"bg-green-100 text-green-700",label:"ครูประจำชั้น"},
    "Student Council":{color:"bg-orange-100 text-orange-700",label:"สภานักเรียน"},
  };
  const bg      = dark?"bg-gray-900":"bg-slate-50";
  const sidebar = dark?"bg-gray-800 border-gray-700":"bg-white border-slate-200";
  const hdr     = dark?"bg-gray-800/95 border-gray-700":"bg-white/90 border-slate-100";

  // Beautiful mesh background for light mode
  const meshBg = dark ? {} : {
    backgroundImage: `
      radial-gradient(ellipse at 20% 50%, rgba(59,130,246,0.06) 0%, transparent 60%),
      radial-gradient(ellipse at 80% 20%, rgba(139,92,246,0.05) 0%, transparent 50%),
      radial-gradient(ellipse at 60% 80%, rgba(16,185,129,0.04) 0%, transparent 50%)
    `,
  };

  return (
    <div className={`min-h-screen ${bg} flex`} style={meshBg}>
      {/* Global profile modal */}
      {profileStudent&&<StudentProfileModal student={profileStudent} token={token} dark={dark} onClose={()=>setProfileStudent(null)}/>}

      {sidebarOpen&&<div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={()=>setSidebarOpen(false)}/>}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 w-60 border-r ${sidebar} z-30 flex flex-col
        transition-transform duration-300 ${sidebarOpen?"translate-x-0":"-translate-x-full lg:translate-x-0"}`}>
        <div className={`p-4 border-b ${dark?"border-gray-700":"border-slate-100"}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center shadow-md" style={{background:"linear-gradient(135deg,#3b82f6,#1d4ed8)"}}>
              <svg width="16" height="16" fill="none" stroke="white" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5"/>
              </svg>
            </div>
            <div>
              <p className={`text-sm font-bold ${dark?"text-white":"text-slate-800"}`}>SchoolTrack</p>
              <p className={`text-[10px] ${dark?"text-gray-500":"text-slate-400"}`}>ระบบจัดการโรงเรียน</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {navItems.map(item=>{
            const active=page===item.id;
            return (
              <button key={item.id} onClick={()=>{setPage(item.id);setSidebarOpen(false);}}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all
                  ${active
                    ?"bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md shadow-blue-200"
                    :dark?"text-gray-400 hover:bg-gray-700 hover:text-white":"text-slate-600 hover:bg-slate-100 hover:text-slate-800"}`}>
                <Icon name={item.icon} size={17}/>{item.label}
              </button>
            );
          })}
        </nav>

        <div className={`p-3 border-t ${dark?"border-gray-700":"border-slate-100"}`}>
          <div className={`flex items-center gap-2.5 p-2.5 rounded-xl ${dark?"bg-gray-700":"bg-slate-50"} mb-2`}>
            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${avatarGrad(user.name)} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
              {user.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-xs font-bold truncate ${dark?"text-white":"text-slate-800"}`}>{user.name}</p>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${roleColorTH[user.role]?.color}`}>{roleColorTH[user.role]?.label}</span>
            </div>
          </div>
          <button onClick={handleLogout} className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition ${dark?"text-gray-400 hover:bg-gray-700 hover:text-white":"text-slate-500 hover:bg-slate-100"}`}>
            <Icon name="logout" size={15}/> ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className={`sticky top-0 z-10 flex items-center gap-3 px-4 py-3 border-b ${hdr} shadow-sm backdrop-blur-md`}>
          <button onClick={()=>setSidebarOpen(true)} className={`lg:hidden p-1.5 rounded-lg ${dark?"hover:bg-gray-700":"hover:bg-slate-100"}`}>
            <Icon name="menu" size={20} className={dark?"text-gray-300":"text-slate-600"}/>
          </button>
          <div className="flex-1">
            <h2 className={`text-sm font-bold ${dark?"text-white":"text-slate-800"}`}>{pageTitleTH[page]||page}</h2>
            <p className={`text-xs ${dark?"text-gray-500":"text-slate-400"}`}>{todayDisplay()}</p>
          </div>
          <button onClick={()=>setDark(!dark)} className={`p-2 rounded-xl ${dark?"hover:bg-gray-700":"hover:bg-slate-100"} transition`}>
            <Icon name={dark?"sun":"moon"} size={18} className={dark?"text-gray-400":"text-slate-500"}/>
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4">
          {page==="dashboard"  && <Dashboard      token={token} dark={dark} onOpenProfile={setProfileStudent}/>}
          {page==="attendance" && <AttendancePage  token={token} currentUser={user} dark={dark}/>}
          {page==="behavior"   && <BehaviorPage    token={token} currentUser={user} dark={dark} onOpenProfile={setProfileStudent}/>}
          {page==="scores"     && <ScoreManagementPage token={token} currentUser={user} dark={dark}/>}
          {page==="students"   && <StudentsPage    token={token} currentUser={user} dark={dark} onOpenProfile={setProfileStudent}/>}
          {page==="excel"      && <ExcelPage       token={token} dark={dark}/>}
          {page==="reports"    && <ReportsPage     token={token} dark={dark}/>}
          {page==="users" && user.role==="Admin" && <UsersPage token={token} dark={dark}/>}
        </main>
      </div>
    </div>
  );
}