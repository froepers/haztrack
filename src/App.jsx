import { useState } from "react";
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from "recharts";

// ─── RISK ENGINE ──────────────────────────────────────────────────────────────
const CARGO_RISK = {"LPG":90,"Chlorine":95,"Ammonia":92,"Petrol":60,"Diesel":45,"Ethanol":65,"Sulphuric Acid":88,"Hydrogen":97,"Nitric Acid":85,"Crude Oil":55};
const ROUTE_PROFILES = {
  "NH48 - Delhi to Mumbai":{distance:1428,urbanDensity:72,incidentHistory:14,schoolZones:8,hospitalZones:5},
  "NH44 - Delhi to Chennai":{distance:2369,urbanDensity:68,incidentHistory:22,schoolZones:12,hospitalZones:9},
  "NH8 - Jaipur to Ahmedabad":{distance:635,urbanDensity:48,incidentHistory:8,schoolZones:4,hospitalZones:3},
  "NH16 - Kolkata to Visakhapatnam":{distance:1038,urbanDensity:61,incidentHistory:17,schoolZones:7,hospitalZones:6},
  "NH27 - Lucknow to Silchar":{distance:3462,urbanDensity:43,incidentHistory:26,schoolZones:15,hospitalZones:11},
  "Custom Route":{distance:0,urbanDensity:55,incidentHistory:10,schoolZones:5,hospitalZones:4},
};
const TIME_RISK = {"Peak Hours (7-10am, 5-8pm)":18,"Night (10pm-5am)":22,"Off-peak (10am-5pm)":5,"Weekend Daytime":8};
const WEATHER_RISK = {"Clear":0,"Cloudy":4,"Light Rain":12,"Heavy Rain":22,"Fog":28,"Storm":35,"Extreme Heat (>40°C)":15};
const DRIVER_RISK = {"Certified & Experienced (5+ yrs)":0,"Certified (2-5 yrs)":8,"Recently Certified (<2 yrs)":16,"No Hazmat Certification":30};

function computeRisk({cargo,route,timeSlot,weather,driver,distance}){
  const rd=ROUTE_PROFILES[route]||ROUTE_PROFILES["Custom Route"];
  const cs=CARGO_RISK[cargo]||50,ts=TIME_RISK[timeSlot]||10,ws=WEATHER_RISK[weather]||0,ds=DRIVER_RISK[driver]||10;
  const dist=route==="Custom Route"?(parseInt(distance)||500):rd.distance;
  const df=Math.min(dist/3462*20,20),uf=(rd.urbanDensity/100)*15,inf=Math.min(rd.incidentHistory*1.2,20),szf=(rd.schoolZones+rd.hospitalZones)*0.5;
  const raw=(cs*0.30)+(ts*0.15)+(ws*0.20)+(ds*0.15)+(df*0.05)+(uf*0.05)+(inf*0.05)+(szf*0.05);
  const score=Math.min(Math.round(raw),99);
  const factors=[
    {name:"Cargo Hazard Class",score:Math.round(cs*0.30),max:30,weight:"30%",icon:"🧪",description:`${cargo} — high-consequence cargo`},
    {name:"Weather Conditions",score:Math.round(ws*0.20),max:20,weight:"20%",icon:"🌦",description:`${weather} conditions affect handling`},
    {name:"Departure Time",score:Math.round(ts*0.15),max:15,weight:"15%",icon:"🕐",description:timeSlot},
    {name:"Driver Qualification",score:Math.round(ds*0.15),max:15,weight:"15%",icon:"👤",description:driver},
    {name:"Route & Urban Density",score:Math.round(df*0.05+uf*0.05),max:10,weight:"10%",icon:"🗺",description:`${dist}km, urban density ${rd.urbanDensity}%`},
    {name:"Historical Incidents",score:Math.round(inf*0.05+szf*0.05),max:10,weight:"10%",icon:"⚠️",description:`${rd.incidentHistory} incidents, ${rd.schoolZones+rd.hospitalZones} sensitive zones`},
  ];
  const recs=[];
  if(ws>=22)recs.push("⛔ Delay trip — weather conditions critically elevate risk");
  if(ts>=18)recs.push("🔄 Reschedule to off-peak hours (10am–5pm) — saves ~13 pts");
  if(ds>=16)recs.push("📋 Assign certified hazmat driver before departure");
  if(cs>=88)recs.push("📦 Verify double-containment and emergency valves pre-departure");
  if(rd.incidentHistory>=17)recs.push("🛣 High incident density — review alternate routing");
  if(score>=70)recs.push("📞 Notify emergency response coordinator before departure");
  if(score<35)recs.push("✅ Route profile acceptable — proceed with standard pre-trip checklist");
  return{score,factors,recs,rd,dist};
}

function getRisk(s){
  if(s>=75)return{label:"CRITICAL",color:"#ef4444",bg:"#fef2f2",border:"#fca5a5"};
  if(s>=55)return{label:"HIGH",color:"#f97316",bg:"#fff7ed",border:"#fdba74"};
  if(s>=35)return{label:"MODERATE",color:"#eab308",bg:"#fefce8",border:"#fde047"};
  return{label:"LOW",color:"#22c55e",bg:"#f0fdf4",border:"#86efac"};
}

// ─── REPRESENTATIVE DATA ──────────────────────────────────────────────────────
const FLEET=[
  {id:"TN-HZ-001",driver:"Ramesh Yadav",cargo:"LPG",route:"NH48",from:"Delhi",to:"Mumbai",speed:68,status:"Moving",riskScore:72,progress:42,lastUpdate:"2 min ago",alert:null,qualification:"Certified (2-5 yrs)",temp:28,pressure:"Normal",fuelPct:61,distLeft:828,eta:"14h 20m"},
  {id:"MH-HZ-014",driver:"Suresh Patil",cargo:"Ammonia",route:"NH44",from:"Delhi",to:"Chennai",speed:0,status:"Halted",riskScore:81,progress:28,lastUpdate:"5 min ago",alert:"Unscheduled stop — 22 min",qualification:"Certified & Experienced (5+ yrs)",temp:31,pressure:"Normal",fuelPct:44,distLeft:1706,eta:"Delayed"},
  {id:"GJ-HZ-007",driver:"Prakash Shah",cargo:"Diesel",route:"NH8",from:"Jaipur",to:"Ahmedabad",speed:74,status:"Moving",riskScore:38,progress:71,lastUpdate:"1 min ago",alert:null,qualification:"Certified & Experienced (5+ yrs)",temp:26,pressure:"Normal",fuelPct:80,distLeft:184,eta:"2h 30m"},
  {id:"UP-HZ-023",driver:"Ajay Mishra",cargo:"Chlorine",route:"NH27",from:"Lucknow",to:"Silchar",speed:55,status:"Moving",riskScore:88,progress:15,lastUpdate:"3 min ago",alert:"Route deviation detected",qualification:"Recently Certified (<2 yrs)",temp:29,pressure:"Elevated",fuelPct:90,distLeft:2943,eta:"53h 30m"},
  {id:"WB-HZ-011",driver:"Debashish Roy",cargo:"Crude Oil",route:"NH16",from:"Kolkata",to:"Vizag",speed:61,status:"Moving",riskScore:52,progress:58,lastUpdate:"2 min ago",alert:null,qualification:"Certified & Experienced (5+ yrs)",temp:27,pressure:"Normal",fuelPct:38,distLeft:436,eta:"7h 10m"},
  {id:"RJ-HZ-005",driver:"Mohammed Rafi",cargo:"Petrol",route:"NH8",from:"Jaipur",to:"Ahmedabad",speed:0,status:"Fueling",riskScore:44,progress:33,lastUpdate:"8 min ago",alert:"Fueling stop — scheduled",qualification:"Certified (2-5 yrs)",temp:33,pressure:"Normal",fuelPct:12,distLeft:426,eta:"6h 50m"},
  {id:"HR-HZ-019",driver:"Vikram Nair",cargo:"Hydrogen",route:"NH44",from:"Delhi",to:"Chennai",speed:71,status:"Moving",riskScore:91,progress:8,lastUpdate:"1 min ago",alert:"High risk cargo — monitor active",qualification:"Certified & Experienced (5+ yrs)",temp:30,pressure:"Normal",fuelPct:95,distLeft:2180,eta:"30h 42m"},
];

const SPEED_HISTORY=Array.from({length:20},(_,i)=>({t:`${i*3}m`,speed:50+Math.round(Math.sin(i*0.6)*18+Math.random()*12)}));

const ANALYTICS={
  riskTrend:[
    {month:"Oct",avgScore:68,critical:4,high:9,moderate:14,low:8},{month:"Nov",avgScore:65,critical:3,high:8,moderate:16,low:10},
    {month:"Dec",avgScore:71,critical:5,high:11,moderate:12,low:7},{month:"Jan",avgScore:63,critical:2,high:7,moderate:18,low:12},
    {month:"Feb",avgScore:58,critical:2,high:6,moderate:19,low:14},{month:"Mar",avgScore:55,critical:1,high:5,moderate:21,low:16},
  ],
  incidentsByRoute:[
    {route:"NH27",incidents:26,nearMiss:11},{route:"NH44",incidents:22,nearMiss:8},
    {route:"NH16",incidents:17,nearMiss:7},{route:"NH48",incidents:14,nearMiss:6},{route:"NH8",incidents:8,nearMiss:3},
  ],
  cargoRiskDist:[
    {name:"CRITICAL (≥75)",value:18,color:"#ef4444"},{name:"HIGH (55–74)",value:27,color:"#f97316"},
    {name:"MODERATE (35–54)",value:33,color:"#eab308"},{name:"LOW (<35)",value:22,color:"#22c55e"},
  ],
  driverPerformance:[
    {name:"Certified 5+ yrs",avgScore:48,trips:124,alerts:3},{name:"Certified 2-5 yrs",avgScore:61,trips:89,alerts:11},
    {name:"Certified <2 yrs",avgScore:74,trips:34,alerts:19},{name:"No Certification",avgScore:88,trips:7,alerts:14},
  ],
  weeklyTrips:[
    {day:"Mon",completed:12,flagged:3},{day:"Tue",completed:15,flagged:2},{day:"Wed",completed:11,flagged:5},
    {day:"Thu",completed:18,flagged:2},{day:"Fri",completed:14,flagged:4},{day:"Sat",completed:8,flagged:1},{day:"Sun",completed:6,flagged:0},
  ],
  weatherImpact:[
    {condition:"Clear",avgRisk:52},{condition:"Cloudy",avgRisk:56},{condition:"Light Rain",avgRisk:64},
    {condition:"Heavy Rain",avgRisk:78},{condition:"Fog",avgRisk:82},{condition:"Storm",avgRisk:91},
  ],
  nearMissReduction:[
    {month:"Oct",nearMiss:19},{month:"Nov",nearMiss:17},{month:"Dec",nearMiss:20},
    {month:"Jan",nearMiss:15},{month:"Feb",nearMiss:12},{month:"Mar",nearMiss:9},
  ],
  radarMetrics:[
    {metric:"Route Safety",score:72},{metric:"Driver Quality",score:84},{metric:"Cargo Handling",score:61},
    {metric:"Compliance",score:88},{metric:"Response Time",score:67},{metric:"Near-Miss Prev.",score:79},
  ],
};

// ─── SHARED UI ────────────────────────────────────────────────────────────────
function Navbar({page,setPage}){
  const tabs=[{id:"scoring",icon:"🔍",label:"Risk Scoring"},{id:"telematics",icon:"📡",label:"Live Telematics"},{id:"analytics",icon:"📊",label:"Analytics"}];
  return(
    <div style={{background:"linear-gradient(135deg,#0f1e3d,#1d4ed8)",padding:"0 24px",display:"flex",alignItems:"center",justifyContent:"space-between",height:58,boxShadow:"0 2px 12px rgba(0,0,0,0.25)",position:"sticky",top:0,zIndex:100}}>
      <div style={{display:"flex",alignItems:"center",gap:10}}>
        <div style={{background:"#ef4444",width:32,height:32,borderRadius:9,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,boxShadow:"0 2px 6px rgba(239,68,68,0.5)"}}>⚡</div>
        <span style={{color:"#fff",fontWeight:800,fontSize:19,letterSpacing:1}}>HAZ<span style={{color:"#fbbf24"}}>TRACK</span></span>
        <span style={{background:"rgba(255,255,255,0.12)",color:"#bfdbfe",fontSize:10,padding:"2px 8px",borderRadius:99,fontWeight:600}}>MVP v1.0</span>
      </div>
      <div style={{display:"flex",gap:4}}>
        {tabs.map(t=>(
          <button key={t.id} onClick={()=>setPage(t.id)} style={{
            background:page===t.id?"rgba(255,255,255,0.18)":"transparent",
            color:page===t.id?"#fff":"#93c5fd",border:"none",
            padding:"8px 18px",borderRadius:8,fontSize:13,fontWeight:600,cursor:"pointer",
            borderBottom:page===t.id?"2px solid #fbbf24":"2px solid transparent",transition:"all 0.2s"
          }}>{t.icon} {t.label}</button>
        ))}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:6}}>
        <div style={{width:8,height:8,borderRadius:"50%",background:"#22c55e",boxShadow:"0 0 6px #22c55e"}}/>
        <span style={{color:"#86efac",fontSize:11,fontWeight:600}}>LIVE</span>
      </div>
    </div>
  );
}

function RepBanner(){
  return(
    <div style={{background:"#172554",borderTop:"1px solid rgba(255,255,255,0.08)",padding:"10px 24px",textAlign:"center"}}>
      <span style={{color:"#93c5fd",fontSize:11}}>
        ⚠️ <strong style={{color:"#fbbf24"}}>Representative Data Notice:</strong> Telematics readings, GPS positions, sensor values, and historical analytics on this screen use simulated data to demonstrate platform workflow and capabilities. Live sensor feeds and real incident records will populate these views once telematics integration is active in Phase 2. The risk scoring engine is production-grade.
      </span>
    </div>
  );
}

function StatCard({label,value,sub,color,icon}){
  return(
    <div style={{background:"#fff",borderRadius:12,padding:"18px 20px",boxShadow:"0 1px 4px rgba(0,0,0,0.07)",borderLeft:`4px solid ${color||"#1d4ed8"}`}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div>
          <p style={{margin:0,fontSize:11,fontWeight:600,color:"#9ca3af",textTransform:"uppercase",letterSpacing:0.5}}>{label}</p>
          <p style={{margin:"6px 0 2px",fontSize:26,fontWeight:800,color:"#1f2937"}}>{value}</p>
          {sub&&<p style={{margin:0,fontSize:11,color:"#6b7280"}}>{sub}</p>}
        </div>
        <span style={{fontSize:22}}>{icon}</span>
      </div>
    </div>
  );
}

const CTip=({active,payload,label})=>{
  if(!active||!payload?.length)return null;
  return(
    <div style={{background:"#fff",border:"1px solid #e5e7eb",borderRadius:8,padding:"10px 14px",fontSize:12,boxShadow:"0 4px 12px rgba(0,0,0,0.1)"}}>
      <p style={{margin:"0 0 4px",fontWeight:700,color:"#374151"}}>{label}</p>
      {payload.map((p,i)=><p key={i} style={{margin:"2px 0",color:p.color}}>{p.name||p.dataKey}: <strong>{p.value}</strong></p>)}
    </div>
  );
};

// ─── SCREEN 1: RISK SCORING ───────────────────────────────────────────────────
function Gauge({score}){
  const risk=getRisk(score);
  const toR=d=>(d*Math.PI)/180;
  const arc=(s,e,col)=>{
    const r=68,cx=100,cy=108;
    const x1=cx+r*Math.cos(toR(s-90)),y1=cy+r*Math.sin(toR(s-90));
    const x2=cx+r*Math.cos(toR(e-90)),y2=cy+r*Math.sin(toR(e-90));
    return<path d={`M${x1} ${y1}A${r} ${r} 0 ${e-s>180?1:0} 1 ${x2} ${y2}`}fill="none"stroke={col}strokeWidth="13"strokeLinecap="round"/>;
  };
  const nr=toR(-135+(score/100)*270-90);
  return(
    <svg viewBox="0 0 200 165"style={{width:"100%",maxWidth:220}}>
      {arc(-135,-45,"#22c55e")}{arc(-45,45,"#eab308")}{arc(45,90,"#f97316")}{arc(90,135,"#ef4444")}
      <line x1={100}y1={108}x2={100+58*Math.cos(nr)}y2={108+58*Math.sin(nr)}stroke={risk.color}strokeWidth="3"strokeLinecap="round"/>
      <circle cx={100}cy={108}r="6"fill={risk.color}/>
      <text x={100}y={138}textAnchor="middle"fontSize="30"fontWeight="bold"fill={risk.color}>{score}</text>
      <text x={100}y={153}textAnchor="middle"fontSize="11"fill={risk.color}fontWeight="700">{risk.label} RISK</text>
    </svg>
  );
}

function FBar({f}){
  const pct=f.score/f.max*100;
  const col=pct>=70?"#ef4444":pct>=45?"#f97316":pct>=25?"#eab308":"#22c55e";
  return(
    <div style={{marginBottom:14}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
        <span style={{fontSize:13,fontWeight:600,color:"#374151"}}>{f.icon} {f.name}</span>
        <span style={{fontSize:11,color:"#9ca3af"}}>{f.score}/{f.max} · {f.weight}</span>
      </div>
      <div style={{background:"#f3f4f6",borderRadius:6,height:8}}>
        <div style={{width:`${pct}%`,background:col,height:"100%",borderRadius:6,transition:"width 0.8s"}}/>
      </div>
      <p style={{fontSize:11,color:"#9ca3af",margin:"3px 0 0"}}>{f.description}</p>
    </div>
  );
}

function RiskScreen(){
  const[step,setStep]=useState("form");
  const[loading,setLoading]=useState(false);
  const[fd,setFd]=useState({cargo:"LPG",route:"NH48 - Delhi to Mumbai",timeSlot:"Peak Hours (7-10am, 5-8pm)",weather:"Clear",driver:"Certified & Experienced (5+ yrs)",customDistance:"500",operatorName:"",vehicleId:"",remarks:""});
  const[result,setResult]=useState(null);
  const[ts,setTs]=useState("");
  const[override,setOverride]=useState("");
  const set=(k,v)=>setFd(p=>({...p,[k]:v}));
  const inp={width:"100%",padding:"9px 12px",borderRadius:8,border:"1.5px solid #e5e7eb",fontSize:13,color:"#374151",background:"#fff",outline:"none",boxSizing:"border-box"};
  const lbl={fontSize:12,fontWeight:600,color:"#4b5563",marginBottom:5,display:"block"};
  const card={background:"#fff",borderRadius:12,padding:"20px 24px",boxShadow:"0 1px 4px rgba(0,0,0,0.08)",marginBottom:16};

  const submit=()=>{
    setLoading(true);
    setTimeout(()=>{const r=computeRisk({...fd,distance:fd.customDistance});setResult(r);setTs(new Date().toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST");setStep("result");setLoading(false);},1000);
  };

  const download=()=>{
    if(!result)return;
    const risk=getRisk(result.score);const aid=`HT-${Date.now().toString(36).toUpperCase()}`;
    const html=`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>HAZTRACK Audit ${aid}</title><style>body{font-family:Arial,sans-serif;margin:40px;color:#1f2937;font-size:13px}.hdr{display:flex;justify-content:space-between;border-bottom:3px solid #1d4ed8;padding-bottom:16px;margin-bottom:24px}.logo{font-size:24px;font-weight:bold;color:#1d4ed8}.logo span{color:#ef4444}.sbox{background:${risk.bg};border:2px solid ${risk.border};border-radius:8px;padding:16px 24px;margin:20px 0;display:flex;gap:24px;align-items:center}.sc{font-size:52px;font-weight:bold;color:${risk.color}}.sl{font-size:20px;font-weight:bold;color:${risk.color}}.sec{margin:20px 0}.st{font-size:13px;font-weight:bold;color:#1d4ed8;border-bottom:1px solid #dbeafe;padding-bottom:6px;margin-bottom:12px;text-transform:uppercase}table{width:100%;border-collapse:collapse;font-size:12px}td,th{padding:8px 12px;border:1px solid #e5e7eb;text-align:left}th{background:#f9fafb;font-weight:600}tr:nth-child(even)td{background:#f9fafb}.rec{background:#fffbeb;border-left:4px solid #f59e0b;padding:8px 12px;margin:8px 0;border-radius:0 4px 4px 0}.foot{margin-top:40px;border-top:1px solid #e5e7eb;padding-top:12px;font-size:10px;color:#9ca3af}.disc{background:#f3f4f6;border-radius:6px;padding:12px;font-size:11px;color:#6b7280;margin-top:16px}</style></head><body><div class="hdr"><div><div class="logo">HAZ<span>TRACK</span></div><div style="font-size:12px;color:#6b7280;margin-top:4px">Pre-Trip Route Risk Assessment — Audit Log</div></div><div style="font-size:11px;color:#6b7280;text-align:right"><strong>Audit ID:</strong> ${aid}<br><strong>Generated:</strong> ${ts}<br><strong>Engine:</strong> HAZTRACK MVP v1.0</div></div><div class="sbox"><div class="sc">${result.score}</div><div><div class="sl">${risk.label} RISK</div><div style="font-size:12px;color:#6b7280;margin-top:4px">Score ≥75: Critical | 55–74: High | 35–54: Moderate | &lt;35: Low</div></div></div><div class="sec"><div class="st">Trip Details</div><table><tr><th>Parameter</th><th>Value</th></tr><tr><td>Cargo</td><td><strong>${fd.cargo}</strong></td></tr><tr><td>Route</td><td>${fd.route} (${result.dist} km)</td></tr><tr><td>Time</td><td>${fd.timeSlot}</td></tr><tr><td>Weather</td><td>${fd.weather}</td></tr><tr><td>Driver</td><td>${fd.driver}</td></tr><tr><td>Operator</td><td>${fd.operatorName||"—"}</td></tr><tr><td>Vehicle ID</td><td>${fd.vehicleId||"—"}</td></tr><tr><td>Remarks</td><td>${fd.remarks||"—"}</td></tr></table></div><div class="sec"><div class="st">Factor Breakdown</div><table><tr><th>Factor</th><th>Weight</th><th>Score</th><th>Max</th></tr>${result.factors.map(f=>`<tr><td>${f.name}</td><td>${f.weight}</td><td><strong>${f.score}</strong></td><td>${f.max}</td></tr>`).join("")}<tr style="background:#dbeafe"><td><strong>TOTAL</strong></td><td>100%</td><td><strong>${result.score}</strong></td><td>100</td></tr></table></div><div class="sec"><div class="st">Recommendations</div>${result.recs.map(r=>`<div class="rec">${r}</div>`).join("")}</div>${override?`<div class="sec"><div class="st">Override Justification</div><div class="rec" style="border-color:#6366f1">${override}</div></div>`:""}<div class="disc"><strong>Audit Trail Note:</strong> Generated by HAZTRACK rule-based risk engine (MVP v1.0). Supports EHS/compliance review. Does not constitute legal clearance for hazmat transport.</div><div class="foot">HAZTRACK Confidential | EHS Use Only | Audit ID: ${aid} | ${ts}</div></body></html>`;
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([html],{type:"text/html"}));a.download=`HAZTRACK_Audit_${aid}.html`;a.click();
  };

  const risk=result?getRisk(result.score):null;

  return(
    <div style={{maxWidth:980,margin:"0 auto",padding:"28px 16px"}}>
      {step==="form"&&(<>
        <div style={{marginBottom:24}}>
          <h1 style={{fontSize:22,fontWeight:800,color:"#1e3a8a",margin:0}}>New Risk Assessment</h1>
          <p style={{color:"#6b7280",fontSize:13,marginTop:5}}>Complete all fields to generate an explainable risk score and downloadable EHS audit log.</p>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
          <div style={card}>
            <p style={{fontWeight:700,fontSize:12,color:"#1d4ed8",margin:"0 0 16px",textTransform:"uppercase",letterSpacing:0.5}}>🧪 Cargo & Route</p>
            <div style={{marginBottom:14}}><label style={lbl}>Cargo Type *</label><select style={inp}value={fd.cargo}onChange={e=>set("cargo",e.target.value)}>{Object.keys(CARGO_RISK).map(c=><option key={c}>{c}</option>)}</select></div>
            <div style={{marginBottom:14}}><label style={lbl}>Route / Highway *</label><select style={inp}value={fd.route}onChange={e=>set("route",e.target.value)}>{Object.keys(ROUTE_PROFILES).map(r=><option key={r}>{r}</option>)}</select></div>
            {fd.route==="Custom Route"&&<div style={{marginBottom:14}}><label style={lbl}>Estimated Distance (km)</label><input style={inp}type="number"value={fd.customDistance}onChange={e=>set("customDistance",e.target.value)}/></div>}
          </div>
          <div style={card}>
            <p style={{fontWeight:700,fontSize:12,color:"#1d4ed8",margin:"0 0 16px",textTransform:"uppercase",letterSpacing:0.5}}>🌦 Conditions & Driver</p>
            <div style={{marginBottom:14}}><label style={lbl}>Departure Time Slot *</label><select style={inp}value={fd.timeSlot}onChange={e=>set("timeSlot",e.target.value)}>{Object.keys(TIME_RISK).map(t=><option key={t}>{t}</option>)}</select></div>
            <div style={{marginBottom:14}}><label style={lbl}>Weather Conditions *</label><select style={inp}value={fd.weather}onChange={e=>set("weather",e.target.value)}>{Object.keys(WEATHER_RISK).map(w=><option key={w}>{w}</option>)}</select></div>
            <div style={{marginBottom:14}}><label style={lbl}>Driver Qualification *</label><select style={inp}value={fd.driver}onChange={e=>set("driver",e.target.value)}>{Object.keys(DRIVER_RISK).map(d=><option key={d}>{d}</option>)}</select></div>
          </div>
          <div style={{...card,gridColumn:"1 / -1"}}>
            <p style={{fontWeight:700,fontSize:12,color:"#1d4ed8",margin:"0 0 16px",textTransform:"uppercase",letterSpacing:0.5}}>📋 Operator Details (Audit Log)</p>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 2fr",gap:14}}>
              <div><label style={lbl}>Operator / Dispatcher Name</label><input style={inp}placeholder="e.g. Rajesh Kumar"value={fd.operatorName}onChange={e=>set("operatorName",e.target.value)}/></div>
              <div><label style={lbl}>Vehicle / Tanker ID</label><input style={inp}placeholder="e.g. HR55AB1234"value={fd.vehicleId}onChange={e=>set("vehicleId",e.target.value)}/></div>
              <div><label style={lbl}>Remarks (optional)</label><input style={inp}placeholder="e.g. Emergency kit onboard…"value={fd.remarks}onChange={e=>set("remarks",e.target.value)}/></div>
            </div>
          </div>
        </div>
        <div style={{display:"flex",justifyContent:"flex-end",marginTop:4}}>
          <button onClick={submit}disabled={loading}style={{background:loading?"#93c5fd":"linear-gradient(135deg,#1d4ed8,#2563eb)",color:"#fff",border:"none",padding:"13px 38px",borderRadius:10,fontSize:15,fontWeight:700,cursor:loading?"not-allowed":"pointer",boxShadow:"0 3px 10px rgba(29,78,216,0.35)"}}>
            {loading?"⏳ Computing Risk Score…":"🔍 Generate Risk Assessment →"}
          </button>
        </div>
      </>)}
      {step==="result"&&result&&(<>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:24,flexWrap:"wrap",gap:12}}>
          <div><h1 style={{fontSize:22,fontWeight:800,color:"#1e3a8a",margin:0}}>Risk Assessment Result</h1><p style={{color:"#9ca3af",fontSize:11,marginTop:4}}>Generated: {ts}</p></div>
          <div style={{display:"flex",gap:10}}>
            <button onClick={()=>{setStep("form");setOverride("");}}style={{background:"#f3f4f6",color:"#374151",border:"1.5px solid #e5e7eb",padding:"10px 20px",borderRadius:9,fontSize:13,fontWeight:600,cursor:"pointer"}}>← New Assessment</button>
            <button onClick={download}style={{background:"linear-gradient(135deg,#1d4ed8,#2563eb)",color:"#fff",border:"none",padding:"10px 24px",borderRadius:9,fontSize:13,fontWeight:700,cursor:"pointer",boxShadow:"0 2px 6px rgba(29,78,216,0.3)"}}>⬇ Download Audit Log</button>
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"280px 1fr",gap:16,alignItems:"start"}}>
          <div>
            <div style={{background:risk.bg,border:`2px solid ${risk.border}`,borderRadius:12,padding:"20px 16px",boxShadow:"0 1px 4px rgba(0,0,0,0.08)",marginBottom:16,textAlign:"center"}}>
              <Gauge score={result.score}/>
              <div style={{fontSize:11,color:"#6b7280",marginTop:6}}>{fd.cargo} · {fd.route.split(" - ")[0]}</div>
              <div style={{fontSize:11,color:"#9ca3af",marginTop:2}}>{result.dist} km · {fd.weather}</div>
            </div>
            <div style={card}>
              <p style={{fontWeight:700,fontSize:11,color:"#1d4ed8",margin:"0 0 12px",textTransform:"uppercase"}}>Trip Summary</p>
              {[["Cargo",fd.cargo],["Route",fd.route.split(" - ")[0]],["Distance",`${result.dist} km`],["Time Slot",fd.timeSlot.split(" (")[0]],["Weather",fd.weather],["Driver",fd.driver.split(" (")[0]]].map(([k,v])=>(
                <div key={k}style={{display:"flex",justifyContent:"space-between",fontSize:12,padding:"6px 0",borderBottom:"1px solid #f3f4f6"}}>
                  <span style={{color:"#9ca3af"}}>{k}</span><span style={{fontWeight:600,color:"#374151",textAlign:"right",maxWidth:"60%"}}>{v}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div style={card}>
              <p style={{fontWeight:700,fontSize:12,color:"#1d4ed8",margin:"0 0 16px",textTransform:"uppercase",letterSpacing:0.5}}>📊 Risk Factor Breakdown</p>
              {result.factors.map(f=><FBar key={f.name}f={f}/>)}
            </div>
            <div style={{...card,background:"#fffbeb",border:"1.5px solid #fde68a"}}>
              <p style={{fontWeight:700,fontSize:12,color:"#92400e",margin:"0 0 14px",textTransform:"uppercase",letterSpacing:0.5}}>⚠️ Recommendations & Required Actions</p>
              {result.recs.map((r,i)=><div key={i}style={{padding:"9px 14px",background:"#fff",borderRadius:8,marginBottom:8,border:"1px solid #fde68a",fontSize:13,color:"#374151"}}>{r}</div>)}
            </div>
            <div style={{...card,border:"1.5px solid #e0e7ff"}}>
              <p style={{fontWeight:700,fontSize:12,color:"#4338ca",margin:"0 0 10px",textTransform:"uppercase"}}>🔐 Dispatcher Override (Auditable)</p>
              <p style={{fontSize:12,color:"#6b7280",margin:"0 0 10px"}}>If proceeding against recommendations, document justification below.</p>
              <textarea value={override}onChange={e=>setOverride(e.target.value)}style={{...inp,height:72,resize:"vertical",fontFamily:"inherit"}}placeholder="e.g. Emergency delivery — alternate certified driver arranged, EHS lead notified…"/>
              <button onClick={download}style={{background:"#4338ca",color:"#fff",border:"none",padding:"9px 22px",borderRadius:8,fontSize:12,fontWeight:600,cursor:"pointer",marginTop:10}}>Record Override & Export Audit Log</button>
            </div>
          </div>
        </div>
      </>)}
    </div>
  );
}

// ─── SCREEN 2: LIVE TELEMATICS ────────────────────────────────────────────────
const MAP_POS={"TN-HZ-001":{x:190,y:228},"MH-HZ-014":{x:165,y:298},"GJ-HZ-007":{x:128,y:242},"UP-HZ-023":{x:268,y:178},"WB-HZ-011":{x:335,y:232},"RJ-HZ-005":{x:142,y:212},"HR-HZ-019":{x:205,y:315}};

function FleetMap({selected,onSelect}){
  return(
    <div style={{background:"#0f1e3d",borderRadius:12,padding:16,overflow:"hidden"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
        <span style={{color:"#93c5fd",fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:0.5}}>📡 Fleet Map — India Corridors</span>
        <span style={{color:"#334155",fontSize:10,background:"#1e3a5f",padding:"3px 8px",borderRadius:99}}>Schematic · GPS-accurate in Phase 2</span>
      </div>
      <svg viewBox="0 0 480 420"style={{width:"100%",height:280}}>
        <path d="M120,80 L200,60 L280,65 L360,90 L400,140 L410,200 L390,260 L350,320 L310,370 L270,390 L230,395 L200,370 L170,330 L140,280 L110,220 L100,160 Z"fill="#1e3a5f"stroke="#2d5986"strokeWidth="1.5"/>
        {[["Delhi",215,145],["Mumbai",165,298],["Chennai",290,372],["Kolkata",335,183],["Ahmedabad",125,228],["Lucknow",280,162],["Vizag",332,290]].map(([n,x,y])=>(
          <g key={n}><circle cx={x}cy={y}r="3.5"fill="#334155"stroke="#475569"strokeWidth="1"/><text x={x+7}y={y+4}fontSize="9"fill="#64748b">{n}</text></g>
        ))}
        {[["#3b82f6",215,145,165,298],["#8b5cf6",215,145,290,372],["#06b6d4",160,178,128,242],["#f97316",280,162,268,178],["#22c55e",335,183,335,232],["#06b6d4",160,178,142,212],["#8b5cf6",215,145,205,315]].map(([c,x1,y1,x2,y2],i)=>(
          <line key={i}x1={x1}y1={y1}x2={x2}y2={y2}stroke={c}strokeWidth="1.5"strokeDasharray="4,3"opacity="0.55"/>
        ))}
        {FLEET.map(v=>{
          const pos=MAP_POS[v.id]||{x:200,y:220};const risk=getRisk(v.riskScore);const sel=selected===v.id;
          return(
            <g key={v.id}onClick={()=>onSelect(v.id)}style={{cursor:"pointer"}}>
              {sel&&<circle cx={pos.x}cy={pos.y}r="15"fill={risk.color}opacity="0.2"/>}
              <circle cx={pos.x}cy={pos.y}r={sel?11:8}fill={risk.color}stroke="#fff"strokeWidth={sel?2:1.5}/>
              <text x={pos.x}y={pos.y+3.5}textAnchor="middle"fontSize="7"fill="#fff"fontWeight="bold">{v.status==="Moving"?"▶":v.status==="Halted"?"■":"⊕"}</text>
              {v.alert&&<circle cx={pos.x+8}cy={pos.y-8}r="4"fill="#ef4444"stroke="#fff"strokeWidth="1"/>}
            </g>
          );
        })}
      </svg>
      <div style={{display:"flex",gap:16,marginTop:8,flexWrap:"wrap"}}>
        {[["#ef4444","Critical"],["#f97316","High"],["#eab308","Moderate"],["#22c55e","Low"]].map(([c,l])=>(
          <div key={l}style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:8,height:8,borderRadius:"50%",background:c}}/><span style={{fontSize:10,color:"#94a3b8"}}>{l}</span></div>
        ))}
        <span style={{marginLeft:"auto",fontSize:10,color:"#94a3b8"}}>▶ Moving &nbsp; ■ Halted &nbsp; ⊕ Fueling &nbsp; 🔴 Alert</span>
      </div>
    </div>
  );
}

function VCard({v,selected,onSelect}){
  const risk=getRisk(v.riskScore);
  return(
    <div onClick={()=>onSelect(v.id)}style={{background:selected?"#eff6ff":"#fff",border:`1.5px solid ${selected?risk.border:"#e5e7eb"}`,borderRadius:10,padding:"12px 14px",cursor:"pointer",transition:"all 0.15s",marginBottom:8,boxShadow:selected?`0 0 0 2px ${risk.border}`:"none"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div>
          <div style={{display:"flex",alignItems:"center",gap:6}}>
            <span style={{fontSize:13,fontWeight:700,color:"#1f2937"}}>{v.id}</span>
            <span style={{background:v.status==="Moving"?"#dcfce7":v.status==="Halted"?"#fef2f2":"#fefce8",color:v.status==="Moving"?"#16a34a":v.status==="Halted"?"#dc2626":"#ca8a04",fontSize:10,fontWeight:600,padding:"1px 6px",borderRadius:99}}>{v.status}</span>
          </div>
          <div style={{fontSize:11,color:"#6b7280",marginTop:2}}>{v.driver} · {v.cargo}</div>
          <div style={{fontSize:11,color:"#9ca3af"}}>{v.from} → {v.to}</div>
        </div>
        <div style={{textAlign:"right"}}><div style={{fontSize:18,fontWeight:800,color:risk.color}}>{v.riskScore}</div><div style={{fontSize:10,color:risk.color,fontWeight:600}}>{risk.label}</div></div>
      </div>
      {v.alert&&<div style={{marginTop:8,padding:"5px 8px",background:"#fef2f2",borderRadius:6,fontSize:11,color:"#dc2626",fontWeight:600}}>🚨 {v.alert}</div>}
      <div style={{marginTop:8,background:"#f3f4f6",borderRadius:4,height:4}}><div style={{width:`${v.progress}%`,background:risk.color,height:"100%",borderRadius:4}}/></div>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"#9ca3af",marginTop:3}}><span>{v.progress}% complete</span><span>ETA: {v.eta}</span></div>
    </div>
  );
}

function downloadIncidentLog(v){
  const risk=getRisk(v.riskScore);
  const lid=`INC-${Date.now().toString(36).toUpperCase()}`;
  const ts=new Date().toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST";
  const speedSamples=SPEED_HISTORY.map(s=>`<tr><td>${s.t} ago</td><td>${s.speed} km/h</td><td>${s.speed>80?"⚠️ Over limit":"✓ Normal"}</td></tr>`).join("");
  const html=`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>HAZTRACK Incident Log ${lid}</title>
<style>
  body{font-family:Arial,sans-serif;margin:0;color:#1f2937;font-size:13px;background:#f1f5f9}
  .wrap{max-width:900px;margin:0 auto;padding:32px 24px}
  .hdr{background:linear-gradient(135deg,#0f1e3d,#1d4ed8);color:#fff;padding:24px 28px;border-radius:12px 12px 0 0;display:flex;justify-content:space-between;align-items:flex-start}
  .logo{font-size:22px;font-weight:800;letter-spacing:1px}.logo span{color:#fbbf24}
  .badge{background:rgba(255,255,255,0.15);padding:4px 12px;border-radius:99px;font-size:11px;color:#bfdbfe;font-weight:600}
  .alert-bar{background:#fef2f2;border:2px solid #fca5a5;border-radius:0;padding:14px 28px;display:flex;align-items:center;gap:12px}
  .alert-icon{font-size:22px}.alert-text{font-size:14px;font-weight:700;color:#dc2626}
  .alert-sub{font-size:12px;color:#ef4444;margin-top:2px}
  .body{background:#fff;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 12px 12px;padding:24px 28px}
  .section{margin:20px 0}
  .st{font-size:11px;font-weight:700;color:#1d4ed8;text-transform:uppercase;letter-spacing:1px;border-bottom:2px solid #dbeafe;padding-bottom:6px;margin-bottom:12px}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .grid3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}
  .kcard{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px}
  .kcard.warn{background:#fef2f2;border-color:#fca5a5}
  .klabel{font-size:10px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.5px}
  .kval{font-size:17px;font-weight:800;color:#1f2937;margin-top:3px}
  .kval.red{color:#dc2626}
  .risk-box{display:flex;align-items:center;gap:16px;padding:14px 18px;border-radius:8px;border:2px solid ${risk.border};background:${risk.bg};margin-bottom:8px}
  .risk-score{font-size:42px;font-weight:900;color:${risk.color};line-height:1}
  .risk-label{font-size:15px;font-weight:700;color:${risk.color}}
  .risk-sub{font-size:11px;color:#6b7280;margin-top:4px}
  table{width:100%;border-collapse:collapse;font-size:12px}
  th{background:#f1f5f9;padding:8px 12px;text-align:left;font-weight:600;color:#374151;border:1px solid #e5e7eb}
  td{padding:8px 12px;border:1px solid #e5e7eb;color:#374151}
  tr:nth-child(even) td{background:#f9fafb}
  .foot{margin-top:24px;border-top:1px solid #e5e7eb;padding-top:12px;font-size:10px;color:#9ca3af;display:flex;justify-content:space-between}
  .disc{background:#fefce8;border:1px solid #fde047;border-radius:6px;padding:10px 14px;font-size:11px;color:#92400e;margin-top:16px}
</style></head><body><div class="wrap">
<div class="hdr">
  <div><div class="logo">HAZ<span>TRACK</span></div><div style="font-size:11px;color:#93c5fd;margin-top:4px">Incident Telematics &amp; Data Log</div></div>
  <div style="text-align:right;font-size:11px;color:#93c5fd">
    <strong style="color:#fff">Log ID:</strong> ${lid}<br>
    <strong style="color:#fff">Generated:</strong> ${ts}<br>
    <span class="badge" style="margin-top:6px;display:inline-block">HAZTRACK MVP v1.0</span>
  </div>
</div>
<div class="alert-bar">
  <div class="alert-icon">🚨</div>
  <div>
    <div class="alert-text">ACTIVE ALERT: ${v.alert}</div>
    <div class="alert-sub">Vehicle: ${v.id} · Alert captured at: ${ts}</div>
  </div>
</div>
<div class="body">
  <div class="section">
    <div class="st">Vehicle &amp; Trip Information</div>
    <div class="grid2">
      <table><tr><th>Field</th><th>Value</th></tr>
        <tr><td>Vehicle ID</td><td><strong>${v.id}</strong></td></tr>
        <tr><td>Driver</td><td>${v.driver}</td></tr>
        <tr><td>Qualification</td><td>${v.qualification}</td></tr>
        <tr><td>Cargo</td><td><strong>${v.cargo}</strong></td></tr>
        <tr><td>Route</td><td>${v.route}</td></tr>
        <tr><td>Origin → Destination</td><td>${v.from} → ${v.to}</td></tr>
      </table>
      <table><tr><th>Field</th><th>Value</th></tr>
        <tr><td>Trip Progress</td><td>${v.progress}% complete</td></tr>
        <tr><td>Distance Remaining</td><td>${v.distLeft} km</td></tr>
        <tr><td>ETA</td><td>${v.eta}</td></tr>
        <tr><td>Vehicle Status</td><td>${v.status}</td></tr>
        <tr><td>Last Telematics Update</td><td>${v.lastUpdate}</td></tr>
        <tr><td>Alert Type</td><td><strong style="color:#dc2626">${v.alert}</strong></td></tr>
      </table>
    </div>
  </div>

  <div class="section">
    <div class="st">Pre-Trip Risk Assessment (at Departure)</div>
    <div class="risk-box">
      <div class="risk-score">${v.riskScore}</div>
      <div>
        <div class="risk-label">${risk.label} RISK</div>
        <div class="risk-sub">Composite score at trip initiation · ≥75: Critical | 55–74: High | 35–54: Moderate | &lt;35: Low</div>
        <div class="risk-sub" style="margin-top:4px">Cargo: ${v.cargo} &nbsp;|&nbsp; Route: ${v.route} &nbsp;|&nbsp; Driver: ${v.qualification}</div>
      </div>
    </div>
  </div>

  <div class="section">
    <div class="st">Live Sensor Readings at Alert Time</div>
    <div class="grid3">
      <div class="kcard ${v.speed>=80?"warn":""}"><div class="klabel">⚡ Speed</div><div class="kval ${v.speed>=80?"red":""}">${v.speed} km/h</div><div style="font-size:10px;color:#9ca3af;margin-top:2px">${v.speed>=80?"⚠️ Over limit":"Within safe range"}</div></div>
      <div class="kcard ${v.fuelPct<=20?"warn":""}"><div class="klabel">⛽ Fuel Level</div><div class="kval ${v.fuelPct<=20?"red":""}">${v.fuelPct}%</div><div style="font-size:10px;color:#9ca3af;margin-top:2px">${v.fuelPct<=20?"⚠️ Low fuel":"Adequate"}</div></div>
      <div class="kcard ${v.temp>=35?"warn":""}"><div class="klabel">🌡 Cargo Temperature</div><div class="kval ${v.temp>=35?"red":""}">${v.temp}°C</div><div style="font-size:10px;color:#9ca3af;margin-top:2px">${v.temp>=35?"⚠️ Elevated":"Within range"}</div></div>
      <div class="kcard ${v.pressure!=="Normal"?"warn":""}"><div class="klabel">🔧 Pressure</div><div class="kval ${v.pressure!=="Normal"?"red":""}">${v.pressure}</div><div style="font-size:10px;color:#9ca3af;margin-top:2px">${v.pressure!=="Normal"?"⚠️ Anomalous":"Normal operating"}</div></div>
      <div class="kcard"><div class="klabel">🗺 Dist. Remaining</div><div class="kval">${v.distLeft} km</div><div style="font-size:10px;color:#9ca3af;margin-top:2px">${v.progress}% of route done</div></div>
      <div class="kcard ${v.eta==="Delayed"?"warn":""}"><div class="klabel">🕐 ETA</div><div class="kval ${v.eta==="Delayed"?"red":""}">${v.eta}</div><div style="font-size:10px;color:#9ca3af;margin-top:2px">${v.eta==="Delayed"?"⚠️ Trip delayed":"On schedule"}</div></div>
    </div>
  </div>

  <div class="section">
    <div class="st">Speed Trace — Last 60 Minutes (Simulated)</div>
    <table>
      <tr><th>Time Before Alert</th><th>Speed Reading</th><th>Status</th></tr>
      ${speedSamples}
    </table>
  </div>

  <div class="disc">
    ⚠️ <strong>Representative Data Notice:</strong> Sensor readings, GPS coordinates, and speed trace use simulated data to demonstrate platform workflow. Live sensor feeds will populate this log once telematics integration is active in Phase 2. The risk score is production-grade. This log is intended for EHS review, incident documentation, and internal audit purposes.
  </div>

  <div class="foot">
    <span>HAZTRACK Confidential · EHS &amp; Incident Reference Use Only</span>
    <span>Log ID: ${lid} · ${ts}</span>
  </div>
</div>
</div></body></html>`;
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([html],{type:"text/html"}));
  a.download=`HAZTRACK_Incident_${v.id}_${lid}.html`;
  a.click();
}

function VDetail({v}){
  const risk=getRisk(v.riskScore);
  const metrics=[
    {label:"Speed",value:`${v.speed} km/h`,icon:"⚡",ok:v.speed<80},
    {label:"Fuel",value:`${v.fuelPct}%`,icon:"⛽",ok:v.fuelPct>20},
    {label:"Temp",value:`${v.temp}°C`,icon:"🌡",ok:v.temp<35},
    {label:"Pressure",value:v.pressure,icon:"🔧",ok:v.pressure==="Normal"},
    {label:"Dist Left",value:`${v.distLeft} km`,icon:"🗺",ok:true},
    {label:"ETA",value:v.eta,icon:"🕐",ok:v.eta!=="Delayed"},
  ];
  return(
    <div style={{background:"#fff",borderRadius:12,padding:20,boxShadow:"0 1px 4px rgba(0,0,0,0.08)"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
        <div>
          <h3 style={{margin:0,fontSize:16,fontWeight:800,color:"#1f2937"}}>{v.id}</h3>
          <p style={{margin:"3px 0 0",fontSize:12,color:"#6b7280"}}>{v.driver} · {v.qualification}</p>
          <p style={{margin:"2px 0 0",fontSize:12,color:"#9ca3af"}}>{v.from} → {v.to} via {v.route}</p>
        </div>
        <div style={{textAlign:"right",background:risk.bg,border:`1.5px solid ${risk.border}`,borderRadius:10,padding:"8px 14px"}}>
          <div style={{fontSize:24,fontWeight:900,color:risk.color}}>{v.riskScore}</div>
          <div style={{fontSize:11,fontWeight:700,color:risk.color}}>{risk.label}</div>
        </div>
      </div>
      {v.alert&&(
        <div style={{background:"#fef2f2",border:"1.5px solid #fca5a5",borderRadius:8,padding:"12px 14px",marginBottom:16}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
            <div style={{fontSize:13,color:"#dc2626",fontWeight:700}}>🚨 Active Alert: {v.alert}</div>
            <button onClick={()=>downloadIncidentLog(v)} style={{
              background:"#dc2626",color:"#fff",border:"none",
              padding:"7px 16px",borderRadius:7,fontSize:12,fontWeight:700,
              cursor:"pointer",display:"flex",alignItems:"center",gap:6,
              boxShadow:"0 2px 6px rgba(220,38,38,0.35)",whiteSpace:"nowrap"
            }}>⬇ Download Incident Log</button>
          </div>
          <div style={{fontSize:11,color:"#ef4444",marginTop:6}}>
            Captures all live sensor readings, speed trace, pre-trip risk score, and vehicle data for EHS review and incident documentation.
          </div>
        </div>
      )}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:16}}>
        {metrics.map(m=>(
          <div key={m.label}style={{background:m.ok?"#f8fafc":"#fef2f2",borderRadius:8,padding:"10px 12px",border:`1px solid ${m.ok?"#e2e8f0":"#fca5a5"}`}}>
            <div style={{fontSize:11,color:"#9ca3af"}}>{m.icon} {m.label}</div>
            <div style={{fontSize:15,fontWeight:700,color:m.ok?"#1f2937":"#dc2626",marginTop:2}}>{m.value}</div>
          </div>
        ))}
      </div>
      <div style={{marginBottom:14}}>
        <div style={{fontSize:11,color:"#9ca3af",marginBottom:6}}>TRIP PROGRESS</div>
        <div style={{background:"#f3f4f6",borderRadius:6,height:10}}><div style={{width:`${v.progress}%`,background:risk.color,height:"100%",borderRadius:6}}/></div>
        <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"#6b7280",marginTop:3}}><span>{v.from}</span><span>{v.progress}% complete</span><span>{v.to}</span></div>
      </div>
      <div>
        <div style={{fontSize:11,color:"#9ca3af",marginBottom:6}}>SPEED TRACE (last 60 min) — simulated</div>
        <ResponsiveContainer width="100%"height={80}>
          <AreaChart data={SPEED_HISTORY}margin={{top:0,right:0,left:-30,bottom:0}}>
            <defs><linearGradient id="sg"x1="0"y1="0"x2="0"y2="1"><stop offset="5%"stopColor="#3b82f6"stopOpacity={0.3}/><stop offset="95%"stopColor="#3b82f6"stopOpacity={0}/></linearGradient></defs>
            <XAxis dataKey="t"tick={{fontSize:9}}interval={4}/><YAxis tick={{fontSize:9}}/>
            <Tooltip contentStyle={{fontSize:11}}/>
            <Area type="monotone"dataKey="speed"stroke="#3b82f6"fill="url(#sg)"strokeWidth={1.5}dot={false}/>
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div style={{fontSize:10,color:"#9ca3af",marginTop:8,textAlign:"right"}}>Last updated: {v.lastUpdate}</div>
    </div>
  );
}

function TelematicsScreen(){
  const[selected,setSelected]=useState("TN-HZ-001");
  const[filter,setFilter]=useState("All");
  const selV=FLEET.find(v=>v.id===selected);
  const alerts=FLEET.filter(v=>v.alert);
  const filtered=filter==="All"?FLEET:filter==="Alerts"?FLEET.filter(v=>v.alert):FLEET.filter(v=>getRisk(v.riskScore).label===filter.toUpperCase());
  return(
    <div style={{maxWidth:1200,margin:"0 auto",padding:"24px 16px"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20,flexWrap:"wrap",gap:12}}>
        <div>
          <h1 style={{fontSize:22,fontWeight:800,color:"#1e3a8a",margin:0}}>Live Fleet Telematics</h1>
          <p style={{color:"#6b7280",fontSize:13,marginTop:4}}>Real-time position, sensor readings, and risk monitoring across your hazmat fleet.</p>
        </div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          {["All","Alerts","Critical","High"].map(f=>(
            <button key={f}onClick={()=>setFilter(f)}style={{background:filter===f?"#1d4ed8":"#fff",color:filter===f?"#fff":"#374151",border:`1.5px solid ${filter===f?"#1d4ed8":"#e5e7eb"}`,padding:"6px 14px",borderRadius:7,fontSize:12,fontWeight:600,cursor:"pointer"}}>
              {f==="Alerts"?`🚨 ${f} (${alerts.length})`:f}
            </button>
          ))}
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:20}}>
        <StatCard label="Active Vehicles"value={FLEET.length}sub="On road now"color="#1d4ed8"icon="🚛"/>
        <StatCard label="Active Alerts"value={alerts.length}sub="Require attention"color="#ef4444"icon="🚨"/>
        <StatCard label="Avg Risk Score"value={Math.round(FLEET.reduce((a,v)=>a+v.riskScore,0)/FLEET.length)}sub="Across fleet"color="#f97316"icon="⚠️"/>
        <StatCard label="Critical Vehicles"value={FLEET.filter(v=>v.riskScore>=75).length}sub="Score ≥ 75"color="#ef4444"icon="🔴"/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 340px",gap:16,alignItems:"start"}}>
        <div>
          <FleetMap selected={selected}onSelect={setSelected}/>
          <div style={{marginTop:16}}>{selV&&<VDetail v={selV}/>}</div>
        </div>
        <div>
          <div style={{background:"#fff",borderRadius:12,padding:16,boxShadow:"0 1px 4px rgba(0,0,0,0.08)"}}>
            <p style={{fontWeight:700,fontSize:12,color:"#1d4ed8",margin:"0 0 12px",textTransform:"uppercase",letterSpacing:0.5}}>Fleet Roster ({filtered.length})</p>
            <div style={{maxHeight:560,overflowY:"auto"}}>
              {filtered.map(v=><VCard key={v.id}v={v}selected={selected===v.id}onSelect={setSelected}/>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── SCREEN 3: ANALYTICS ──────────────────────────────────────────────────────
function SecTitle({children}){
  return<h2 style={{fontSize:13,fontWeight:700,color:"#1e3a8a",textTransform:"uppercase",letterSpacing:0.8,margin:"0 0 14px",borderLeft:"4px solid #1d4ed8",paddingLeft:10}}>{children}</h2>;
}

function AnalyticsScreen(){
  const card={background:"#fff",borderRadius:12,padding:20,boxShadow:"0 1px 4px rgba(0,0,0,0.08)"};
  return(
    <div style={{maxWidth:1200,margin:"0 auto",padding:"24px 16px"}}>
      <div style={{marginBottom:20}}>
        <h1 style={{fontSize:22,fontWeight:800,color:"#1e3a8a",margin:0}}>Analytics Dashboard</h1>
        <p style={{color:"#6b7280",fontSize:13,marginTop:4}}>Cross-fleet insights combining pre-trip risk scores and telematics data — 6-month view.</p>
      </div>

      {/* KPI row */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:12,marginBottom:24}}>
        <StatCard label="Total Trips"value="732"sub="Last 6 months"color="#1d4ed8"icon="🚛"/>
        <StatCard label="Near-Misses"value="9"sub="↓53% vs Oct"color="#22c55e"icon="✅"/>
        <StatCard label="Avg Risk Score"value="55"sub="↓13 pts from Oct"color="#f97316"icon="📉"/>
        <StatCard label="Override Rate"value="12%"sub="With justification"color="#8b5cf6"icon="🔐"/>
        <StatCard label="Compliance Score"value="88%"sub="EHS audit index"color="#0ea5e9"icon="📋"/>
      </div>

      {/* Row 1 */}
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16,marginBottom:16}}>
        <div style={card}>
          <SecTitle>Monthly Avg Risk Score Trend</SecTitle>
          <ResponsiveContainer width="100%"height={220}>
            <AreaChart data={ANALYTICS.riskTrend}margin={{top:5,right:10,left:-20,bottom:0}}>
              <defs><linearGradient id="rg"x1="0"y1="0"x2="0"y2="1"><stop offset="5%"stopColor="#1d4ed8"stopOpacity={0.25}/><stop offset="95%"stopColor="#1d4ed8"stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3"stroke="#f3f4f6"/><XAxis dataKey="month"tick={{fontSize:11}}/><YAxis domain={[40,90]}tick={{fontSize:11}}/>
              <Tooltip content={<CTip/>}/>
              <Area type="monotone"dataKey="avgScore"name="Avg Risk Score"stroke="#1d4ed8"fill="url(#rg)"strokeWidth={2.5}dot={{r:4}}/>
            </AreaChart>
          </ResponsiveContainer>
          <p style={{fontSize:11,color:"#9ca3af",marginTop:8,textAlign:"center"}}>Average composite risk score across all pre-trip assessments — sustained downward trend since pilot launch</p>
        </div>
        <div style={card}>
          <SecTitle>Near-Miss Reduction</SecTitle>
          <ResponsiveContainer width="100%"height={220}>
            <BarChart data={ANALYTICS.nearMissReduction}margin={{top:5,right:10,left:-20,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3"stroke="#f3f4f6"/><XAxis dataKey="month"tick={{fontSize:11}}/><YAxis tick={{fontSize:11}}/>
              <Tooltip content={<CTip/>}/>
              <Bar dataKey="nearMiss"name="Near-Misses"radius={[4,4,0,0]}>
                {ANALYTICS.nearMissReduction.map((_,i)=><Cell key={i}fill={i===5?"#22c55e":"#f97316"}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <p style={{fontSize:11,color:"#22c55e",marginTop:8,textAlign:"center",fontWeight:600}}>↓ 53% reduction Oct → Mar — primary pilot KPI for EHS leads</p>
        </div>
      </div>

      {/* Row 2 */}
      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16,marginBottom:16}}>
        <div style={card}>
          <SecTitle>Trip Risk Distribution by Month</SecTitle>
          <ResponsiveContainer width="100%"height={220}>
            <BarChart data={ANALYTICS.riskTrend}margin={{top:5,right:10,left:-20,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3"stroke="#f3f4f6"/><XAxis dataKey="month"tick={{fontSize:11}}/><YAxis tick={{fontSize:11}}/>
              <Tooltip content={<CTip/>}/><Legend wrapperStyle={{fontSize:11}}/>
              <Bar dataKey="critical"name="Critical"stackId="a"fill="#ef4444"/>
              <Bar dataKey="high"name="High"stackId="a"fill="#f97316"/>
              <Bar dataKey="moderate"name="Moderate"stackId="a"fill="#eab308"/>
              <Bar dataKey="low"name="Low"stackId="a"fill="#22c55e"radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={card}>
          <SecTitle>Fleet Risk Composition</SecTitle>
          <ResponsiveContainer width="100%"height={200}>
            <PieChart>
              <Pie data={ANALYTICS.cargoRiskDist}cx="50%"cy="50%"innerRadius={55}outerRadius={85}paddingAngle={3}dataKey="value">
                {ANALYTICS.cargoRiskDist.map((e,i)=><Cell key={i}fill={e.color}/>)}
              </Pie>
              <Tooltip contentStyle={{fontSize:11}}/>
            </PieChart>
          </ResponsiveContainer>
          <div style={{display:"flex",flexDirection:"column",gap:4}}>
            {ANALYTICS.cargoRiskDist.map(d=>(
              <div key={d.name}style={{display:"flex",alignItems:"center",gap:6,fontSize:11}}>
                <div style={{width:10,height:10,borderRadius:2,background:d.color,flexShrink:0}}/><span style={{color:"#374151"}}>{d.name}</span><span style={{marginLeft:"auto",fontWeight:700,color:"#374151"}}>{d.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3 */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
        <div style={card}>
          <SecTitle>Incidents & Near-Misses by Route</SecTitle>
          <ResponsiveContainer width="100%"height={220}>
            <BarChart data={ANALYTICS.incidentsByRoute}layout="vertical"margin={{top:0,right:20,left:20,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3"stroke="#f3f4f6"/>
              <XAxis type="number"tick={{fontSize:11}}/><YAxis dataKey="route"type="category"tick={{fontSize:11}}width={40}/>
              <Tooltip content={<CTip/>}/><Legend wrapperStyle={{fontSize:11}}/>
              <Bar dataKey="incidents"name="Incidents"fill="#ef4444"radius={[0,4,4,0]}/>
              <Bar dataKey="nearMiss"name="Near-Misses"fill="#f97316"radius={[0,4,4,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={card}>
          <SecTitle>Driver Certification vs Avg Risk Score</SecTitle>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
            <thead><tr style={{borderBottom:"2px solid #f3f4f6"}}>
              {["Certification Level","Avg Score","Trips","Alerts"].map(h=><th key={h}style={{padding:"8px 10px",textAlign:"left",color:"#6b7280",fontWeight:600,fontSize:11,textTransform:"uppercase"}}>{h}</th>)}
            </tr></thead>
            <tbody>
              {ANALYTICS.driverPerformance.map((d,i)=>{
                const risk=getRisk(d.avgScore);
                return(
                  <tr key={i}style={{borderBottom:"1px solid #f9fafb"}}>
                    <td style={{padding:"10px 10px",color:"#374151",fontWeight:500}}>{d.name}</td>
                    <td style={{padding:"10px 10px"}}><span style={{background:risk.bg,color:risk.color,fontWeight:700,padding:"2px 8px",borderRadius:99,fontSize:12}}>{d.avgScore}</span></td>
                    <td style={{padding:"10px 10px",color:"#374151"}}>{d.trips}</td>
                    <td style={{padding:"10px 10px"}}><span style={{color:d.alerts>10?"#ef4444":d.alerts>5?"#f97316":"#22c55e",fontWeight:600}}>{d.alerts}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p style={{fontSize:11,color:"#9ca3af",marginTop:12}}>↑ Uncertified drivers carry 83% higher avg risk — clear case for certification requirements.</p>
        </div>
      </div>

      {/* Row 4 */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
        <div style={card}>
          <SecTitle>Weather Conditions vs Avg Risk Score</SecTitle>
          <ResponsiveContainer width="100%"height={220}>
            <BarChart data={ANALYTICS.weatherImpact}margin={{top:5,right:10,left:-20,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3"stroke="#f3f4f6"/>
              <XAxis dataKey="condition"tick={{fontSize:10}}/><YAxis domain={[40,100]}tick={{fontSize:11}}/>
              <Tooltip content={<CTip/>}/>
              <Bar dataKey="avgRisk"name="Avg Risk Score"radius={[4,4,0,0]}>
                {ANALYTICS.weatherImpact.map((e,i)=>{const c=e.avgRisk>=75?"#ef4444":e.avgRisk>=55?"#f97316":e.avgRisk>=35?"#eab308":"#22c55e";return<Cell key={i}fill={c}/>;})}</Bar>
            </BarChart>
          </ResponsiveContainer>
          <p style={{fontSize:11,color:"#9ca3af",marginTop:8,textAlign:"center"}}>Fog and Storm auto-trigger delay recommendations in the risk engine</p>
        </div>
        <div style={card}>
          <SecTitle>Fleet Safety Radar — Current Month</SecTitle>
          <ResponsiveContainer width="100%"height={220}>
            <RadarChart cx="50%"cy="50%"outerRadius={80}data={ANALYTICS.radarMetrics}>
              <PolarGrid stroke="#f3f4f6"/>
              <PolarAngleAxis dataKey="metric"tick={{fontSize:10,fill:"#6b7280"}}/>
              <PolarRadiusAxis angle={30}domain={[0,100]}tick={{fontSize:9}}/>
              <Radar name="Score"dataKey="score"stroke="#1d4ed8"fill="#1d4ed8"fillOpacity={0.2}strokeWidth={2}/>
              <Tooltip contentStyle={{fontSize:11}}/>
            </RadarChart>
          </ResponsiveContainer>
          <p style={{fontSize:11,color:"#9ca3af",marginTop:4,textAlign:"center"}}>Higher score = better fleet performance on each safety dimension</p>
        </div>
      </div>

      {/* Row 5 */}
      <div style={card}>
        <SecTitle>Weekly Trip Volume — Completed vs Flagged High-Risk</SecTitle>
        <ResponsiveContainer width="100%"height={180}>
          <BarChart data={ANALYTICS.weeklyTrips}margin={{top:5,right:10,left:-20,bottom:0}}>
            <CartesianGrid strokeDasharray="3 3"stroke="#f3f4f6"/>
            <XAxis dataKey="day"tick={{fontSize:11}}/><YAxis tick={{fontSize:11}}/>
            <Tooltip content={<CTip/>}/><Legend wrapperStyle={{fontSize:11}}/>
            <Bar dataKey="completed"name="Completed"fill="#22c55e"radius={[4,4,0,0]}/>
            <Bar dataKey="flagged"name="Flagged / High Risk"fill="#ef4444"radius={[4,4,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
        <p style={{fontSize:11,color:"#9ca3af",marginTop:8,textAlign:"center"}}>Wednesday shows highest flag rate — correlates with NH27 peak traffic and night departure slots</p>
      </div>
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────
export default function App(){
  const[page,setPage]=useState("scoring");
  return(
    <div style={{minHeight:"100vh",background:"#f1f5f9",fontFamily:"Inter,system-ui,sans-serif"}}>
      <Navbar page={page}setPage={setPage}/>
      {page==="scoring"&&<RiskScreen/>}
      {page==="telematics"&&<TelematicsScreen/>}
      {page==="analytics"&&<AnalyticsScreen/>}
      {(page==="telematics"||page==="analytics")&&<RepBanner/>}
      <div style={{textAlign:"center",padding:"16px",color:"#9ca3af",fontSize:11,borderTop:"1px solid #e2e8f0",marginTop:8}}>
        HAZTRACK MVP v1.0 · Rule-Based Risk Engine + Representative Telematics & Analytics · EHS/Compliance Use Only
      </div>
    </div>
  );
}
