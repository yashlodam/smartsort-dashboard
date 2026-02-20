import { useState, useEffect, useRef } from "react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, RadialBarChart, RadialBar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine,
} from "recharts";

/* ─── TOKENS ─────────────────────────────────── */
const T = {
  bg:"#04080f", panel:"#080e1a", card:"#0c1222", cardH:"#101828",
  border:"#162035", borderL:"#1e2f4a",
  cyan:"#00d4ff", violet:"#7c3aed", green:"#00c896",
  amber:"#f59e0b", red:"#ef4444",
  muted:"#2d3f5e", sub:"#526070", text:"#dde6f0", textD:"#8aa0b8",
};

const CATS = [
  {name:"Plastic",  key:"plastic",  color:"#3b82f6",icon:"🧴",target:80 },
  {name:"Metal",    key:"metal",    color:"#f59e0b",icon:"🔩",target:50 },
  {name:"Paper",    key:"paper",    color:"#a855f7",icon:"📄",target:70 },
  {name:"Glass",    key:"glass",    color:"#06b6d4",icon:"🍶",target:40 },
  {name:"Organic",  key:"organic",  color:"#22c55e",icon:"🌿",target:120},
  {name:"Unusable", key:"unusable", color:"#ef4444",icon:"🚫",target:30 },
];

const TABS = [
  {id:"dashboard",icon:"⬡",label:"Dashboard"},
  {id:"analytics",icon:"↗",label:"Analytics"},
  {id:"units",    icon:"▦",label:"Units"},
  {id:"heatmap",  icon:"▣",label:"Heatmap"},
  {id:"reports",  icon:"≡",label:"Reports"},
  {id:"alerts",   icon:"◉",label:"Alerts",badge:3},
  {id:"team",     icon:"◎",label:"Team"},
];

const ALERTS_DATA=[
  {id:1,type:"error",  msg:"Sensor fault on Unit #12 — Metal detector offline",time:"2m ago", unit:"12"},
  {id:2,type:"warning",msg:"Bin #3 (Plastic) at 85% capacity",               time:"8m ago", unit:"03"},
  {id:3,type:"warning",msg:"Unit #04 belt speed reduced to 0.5 m/s",         time:"22m ago",unit:"04"},
  {id:4,type:"info",   msg:"AI model v2.4 deployed — accuracy +2.1%",        time:"1h ago", unit:"—" },
  {id:5,type:"success",msg:"Unit #07 returned from maintenance",              time:"2h ago", unit:"07"},
  {id:6,type:"info",   msg:"Daily report generated for Ward 3",              time:"3h ago", unit:"—" },
  {id:7,type:"success",msg:"Recycling rate hit 94% — new record!",           time:"5h ago", unit:"—" },
];
const AC={error:T.red,warning:T.amber,info:T.cyan,success:T.green};
const AI={error:"🚨",warning:"⚠️",info:"ℹ️",success:"✅"};

const rnd=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;

const genHourly=()=>Array.from({length:24},(_,h)=>({
  hour:`${String(h).padStart(2,"0")}:00`,
  plastic:rnd(8,34),metal:rnd(4,18),paper:rnd(6,24),
  glass:rnd(3,14),organic:rnd(18,48),unusable:rnd(2,9),
  total:h>=7&&h<=20?rnd(55,115):rnd(8,35),
  efficiency:rnd(88,98),
}));
const genWeekly=()=>["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(day=>({
  day,processed:rnd(240,450),recycled:rnd(180,370),efficiency:rnd(85,97),
}));
const genMonthly=()=>Array.from({length:30},(_,i)=>({
  date:`${i+1}`,processed:rnd(180,490),recycled:rnd(140,390),rejected:rnd(18,58),
}));
const genUnits=()=>Array.from({length:16},(_,i)=>({
  id:String(i+1).padStart(2,"0"),
  ward:`Ward ${Math.floor(i/2)+1}`,cluster:`Cluster ${(i%2)+1}`,
  status:i===11||i===14?"offline":i===4?"maintenance":"online",
  load:rnd(20,94),todayKg:rnd(80,375),uptime:(rnd(870,999)/10).toFixed(1),
  lastSync:`${rnd(1,12)}m ago`,items:rnd(200,900),accuracy:rnd(88,98),
}));

/* ─── HOOKS ─────────────────────────────────── */
function useSize(){
  const[w,setW]=useState(typeof window!=="undefined"?window.innerWidth:1200);
  useEffect(()=>{
    const fn=()=>setW(window.innerWidth);
    window.addEventListener("resize",fn);
    return()=>window.removeEventListener("resize",fn);
  },[]);
  return{isMobile:w<640,isTablet:w>=640&&w<1024,isDesktop:w>=1024,w};
}

function useTick(to){
  const[v,set]=useState(0);
  const ref=useRef(to);
  useEffect(()=>{
    ref.current=to;let f=0,tot=55;
    const run=()=>{f++;set(Math.floor(ref.current*(f/tot)));if(f<tot)requestAnimationFrame(run);else set(ref.current);};
    requestAnimationFrame(run);
  },[to]);
  return v;
}

/* ─── MICRO COMPONENTS ────────────────────────── */
const Num=({to,sx="",px=""})=>{const v=useTick(to);return<>{px}{v.toLocaleString()}{sx}</>;};

const Tip=({active,payload,label})=>{
  if(!active||!payload?.length)return null;
  return(
    <div style={{background:T.card,border:`1px solid ${T.borderL}`,borderRadius:10,padding:"10px 14px",fontSize:11,boxShadow:"0 8px 32px #00000066"}}>
      <div style={{color:T.sub,marginBottom:5,fontWeight:600}}>{label}</div>
      {payload.map((p,i)=>(
        <div key={i} style={{display:"flex",justifyContent:"space-between",gap:14,color:p.color,marginBottom:2}}>
          <span style={{color:T.textD}}>{p.name}</span>
          <b>{Number(p.value).toFixed(0)}</b>
        </div>
      ))}
    </div>
  );
};

function Pill({label,color}){
  return<span style={{display:"inline-block",padding:"2px 9px",borderRadius:20,fontSize:10,fontWeight:700,background:`${color}18`,color,border:`1px solid ${color}33`}}>{label}</span>;
}

function Tog({on,fn}){
  return(
    <div onClick={fn} style={{width:42,height:24,borderRadius:12,background:on?T.green:T.muted,position:"relative",cursor:"pointer",transition:"background .25s",flexShrink:0}}>
      <div style={{position:"absolute",top:4,left:on?22:4,width:16,height:16,borderRadius:"50%",background:"#fff",transition:"left .25s",boxShadow:"0 1px 4px #0008"}}/>
    </div>
  );
}

function StatCard({icon,label,value,sx="",color,sub,trend,spark,delay=0}){
  return(
    <div style={{background:T.card,borderRadius:16,padding:"18px 20px",border:`1px solid ${color}28`,position:"relative",overflow:"hidden",animation:"fadeUp .5s ease both",animationDelay:`${delay}ms`,transition:"transform .2s,box-shadow .2s"}}
      onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-3px)";e.currentTarget.style.boxShadow=`0 12px 40px ${color}22`;}}
      onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="";}}>
      <div style={{position:"absolute",top:0,left:0,right:0,height:2,background:`linear-gradient(90deg,${color},transparent)`}}/>
      <div style={{position:"absolute",bottom:-28,right:-28,width:90,height:90,borderRadius:"50%",background:`${color}07`}}/>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
        <div style={{width:40,height:40,borderRadius:12,background:`${color}18`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>{icon}</div>
        {trend!=null&&<span style={{fontSize:11,fontWeight:700,color:trend>=0?T.green:T.red,background:trend>=0?"#00c89618":"#ef444418",padding:"3px 8px",borderRadius:20}}>{trend>=0?"▲":"▼"} {Math.abs(trend)}%</span>}
      </div>
      <div style={{fontSize:10,color:T.sub,textTransform:"uppercase",letterSpacing:1.2,marginBottom:4}}>{label}</div>
      <div style={{fontSize:30,fontWeight:900,color,lineHeight:1,fontFamily:"'JetBrains Mono','Courier New',monospace"}}><Num to={value} sx={sx}/></div>
      {sub&&<div style={{fontSize:11,color:T.textD,marginTop:5}}>{sub}</div>}
      {spark&&(
        <div style={{marginTop:10}}>
          <ResponsiveContainer width="100%" height={34}>
            <AreaChart data={spark.map(v=>({v}))}>
              <defs><linearGradient id={`sp${color.replace(/\W/g,"")}`} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={color} stopOpacity={.35}/><stop offset="95%" stopColor={color} stopOpacity={0}/></linearGradient></defs>
              <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#sp${color.replace(/\W/g,"")})`} dot={false}/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

function CatBar({cat,value}){
  const pct=Math.min(100,Math.round((value/cat.target)*100));
  const bc=pct>85?T.red:pct>60?T.amber:T.green;
  return(
    <div style={{marginBottom:13}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
        <span style={{fontSize:12,color:T.textD,display:"flex",gap:6,alignItems:"center"}}><span>{cat.icon}</span>{cat.name}</span>
        <div style={{display:"flex",gap:8,fontSize:11}}>
          <span style={{color:cat.color,fontWeight:700,fontFamily:"monospace"}}>{value} kg</span>
          <span style={{color:T.sub}}>/{cat.target}</span>
          <span style={{color:bc,fontWeight:700}}>{pct}%</span>
        </div>
      </div>
      <div style={{background:T.panel,borderRadius:6,height:7,overflow:"hidden"}}>
        <div style={{width:`${pct}%`,height:"100%",borderRadius:6,background:`linear-gradient(90deg,${cat.color}99,${cat.color})`,boxShadow:`0 0 8px ${cat.color}44`,transition:"width 1.3s cubic-bezier(.4,0,.2,1)"}}/>
      </div>
    </div>
  );
}

function Donut({data}){
  const tot=data.reduce((s,d)=>s+d.value,0);
  return(
    <div style={{position:"relative"}}>
      <ResponsiveContainer width="100%" height={185}>
        <PieChart><Pie data={data} cx="50%" cy="50%" innerRadius={56} outerRadius={83} paddingAngle={3} dataKey="value">{data.map((d,i)=><Cell key={i} fill={d.color} stroke="none"/>)}</Pie><Tooltip content={<Tip/>}/></PieChart>
      </ResponsiveContainer>
      <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",textAlign:"center",pointerEvents:"none"}}>
        <div style={{fontSize:22,fontWeight:900,color:T.cyan,fontFamily:"monospace"}}>{tot}</div>
        <div style={{fontSize:10,color:T.sub}}>kg today</div>
      </div>
    </div>
  );
}

function Gauge({value,color,label}){
  const d=[{value,fill:color},{value:100-value,fill:T.border}];
  return(
    <div style={{textAlign:"center",position:"relative"}}>
      <ResponsiveContainer width="100%" height={108}>
        <PieChart><Pie data={d} cx="50%" cy="85%" startAngle={180} endAngle={0} innerRadius={44} outerRadius={62} paddingAngle={0} dataKey="value">{d.map((x,i)=><Cell key={i} fill={x.fill} stroke="none"/>)}</Pie></PieChart>
      </ResponsiveContainer>
      <div style={{position:"absolute",bottom:4,left:"50%",transform:"translateX(-50%)",textAlign:"center"}}>
        <div style={{fontSize:19,fontWeight:900,color,fontFamily:"monospace"}}>{value}%</div>
        <div style={{fontSize:9,color:T.sub,whiteSpace:"nowrap"}}>{label}</div>
      </div>
    </div>
  );
}

function Belt({running,acc}){
  const items=["🧴","🔩","📄","🍶","🌿","🚫","🧴","📄"];
  return(
    <div style={{background:T.card,borderRadius:16,padding:18,border:`1px solid ${T.border}`}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
        <div><div style={{fontSize:13,fontWeight:700}}>Live Conveyor</div><div style={{fontSize:11,color:T.sub}}>Real-time sorting feed</div></div>
        <div style={{display:"flex",alignItems:"center",gap:5,padding:"3px 11px",borderRadius:20,background:running?"#00c89614":"#ef444414",border:`1px solid ${running?T.green:T.red}44`}}>
          <div style={{width:6,height:6,borderRadius:"50%",background:running?T.green:T.red,animation:running?"blink 1.2s infinite":"none"}}/>
          <span style={{fontSize:10,fontWeight:700,color:running?T.green:T.red}}>{running?"LIVE":"OFF"}</span>
        </div>
      </div>
      <div style={{position:"relative",height:56,background:T.panel,borderRadius:9,overflow:"hidden",border:`1px solid ${T.border}`,marginBottom:10}}>
        <div style={{position:"absolute",inset:0,backgroundImage:`repeating-linear-gradient(90deg,transparent 0,transparent 27px,${T.border} 27px,${T.border} 29px)`,animation:running?"belt .9s linear infinite":"none"}}/>
        <div style={{position:"absolute",left:"60%",top:0,bottom:0,width:2,background:`linear-gradient(180deg,transparent,${T.cyan},transparent)`,animation:running?"scanPulse 2.2s ease-in-out infinite":"none",zIndex:3}}/>
        <div style={{position:"absolute",right:20,top:"50%",transform:"translateY(-50%)",fontSize:24,zIndex:4,animation:running?"armBob 1.6s ease-in-out infinite":"none"}}>🦾</div>
        {running&&items.map((it,i)=>(
          <div key={i} style={{position:"absolute",top:"50%",transform:"translateY(-50%)",fontSize:19,zIndex:3,animation:`itemFlow ${2.4+(i%3)*.9}s linear infinite`,animationDelay:`${i*.44}s`}}>{it}</div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6}}>
        {[[T.cyan,"Belt","0.8 m/s"],[T.green,"Conf.",`${acc}%`],[T.amber,"Items/m","12"],[T.violet,"Cycles","847"]].map(([c,l,v])=>(
          <div key={l} style={{background:T.panel,borderRadius:7,padding:"7px 5px",border:`1px solid ${T.border}`,textAlign:"center"}}>
            <div style={{fontSize:9,color:T.sub,marginBottom:1}}>{l}</div>
            <div style={{fontSize:12,fontWeight:800,color:c,fontFamily:"monospace"}}>{running?v:"—"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── MAIN ─────────────────────────────────── */
export default function App(){
  const{isMobile,isTablet,isDesktop}=useSize();
  const[tab,setTab]=useState("dashboard");
  const[nav,setNav]=useState(false);
  const[run,setRun]=useState(true);
  const[tr,setTr]=useState("24h");
  const[hourly]=useState(genHourly);
  const[weekly]=useState(genWeekly);
  const[monthly]=useState(genMonthly);
  const[units]=useState(genUnits);
  const[cv,setCV]=useState(()=>Object.fromEntries(CATS.map(c=>[c.key,rnd(Math.floor(c.target*.4),Math.floor(c.target*.85))])));
  const[kg,setKg]=useState(347);
  const[acc,setAcc]=useState(94);
  const[toast,setToast]=useState(null);
  const[selU,setSelU]=useState(null);
  const[search,setSearch]=useState("");
  const[modal,setModal]=useState(false);
  const[stg,setStg]=useState([true,true,true,false]);
  const[rp,setRp]=useState(0);

  // Live ticks
  useEffect(()=>{
    if(!run)return;
    const t=setInterval(()=>{
      setKg(p=>p+rnd(0,3));
      setAcc(p=>Math.max(88,Math.min(99,+(p+(Math.random()>.5?.1:-.1)).toFixed(1))));
      setCV(p=>{const n={...p};CATS.forEach(c=>{if(Math.random()>.65)n[c.key]=Math.min(c.target,(n[c.key]||0)+1);});return n;});
    },2800);
    return()=>clearInterval(t);
  },[run]);

  // Auto toast
  useEffect(()=>{
    const t=setTimeout(()=>{setToast({type:"warning",msg:"Bin #3 (Plastic) at 85% — action needed"});setTimeout(()=>setToast(null),4500);},6000);
    return()=>clearTimeout(t);
  },[]);

  const tot=Object.values(cv).reduce((a,v)=>a+v,0);
  const rr=Math.round(((tot-(cv.unusable||0))/tot)*100);
  const onl=units.filter(u=>u.status==="online").length;

  const go=id=>{setTab(id);if(!isDesktop)setNav(false);};
  const cols=(d,t,m)=>isDesktop?d:isTablet?t:m;

  const REPORTS=[
    {name:"Daily Operations Report",      type:"Daily",  date:"Feb 21, 2026",units:"All (16)",status:"Ready"},
    {name:"Ward 3 Efficiency Summary",    type:"Weekly", date:"Feb 20, 2026",units:"Ward 3",  status:"Ready"},
    {name:"AI Model Performance Log",     type:"Custom", date:"Feb 19, 2026",units:"All (16)",status:"Ready"},
    {name:"Monthly Recycling KPI Report", type:"Monthly",date:"Jan 31, 2026",units:"All (16)",status:"Archived"},
    {name:"Unit #12 Incident Report",     type:"Custom", date:"Feb 19, 2026",units:"Unit #12",status:"Pending"},
    {name:"Kumbh Mela Event Report",      type:"Custom", date:"Feb 15, 2026",units:"8 units", status:"Ready"},
  ];
  const RS={Ready:T.green,Archived:T.sub,Pending:T.amber};

  /* Sidebar inner */
  const Side=()=>(
    <div style={{display:"flex",flexDirection:"column",height:"100%",padding:"20px 10px"}}>
      {/* Logo */}
      <div style={{display:"flex",alignItems:"center",gap:10,padding:"0 4px 26px"}}>
        <div style={{width:40,height:40,borderRadius:13,flexShrink:0,background:`linear-gradient(135deg,${T.cyan},${T.violet})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,animation:"glowP 3s ease-in-out infinite"}}>♻️</div>
        <div style={{flex:1}}>
          <div style={{fontWeight:900,fontSize:14,letterSpacing:.3,color:T.text}}>SmartSort</div>
          <div style={{fontSize:9,color:T.sub,letterSpacing:2,textTransform:"uppercase"}}>Team Clover</div>
        </div>
        {!isDesktop&&<button onClick={()=>setNav(false)} style={{background:"none",border:"none",color:T.sub,cursor:"pointer",fontSize:22,lineHeight:1}}>✕</button>}
      </div>
      <div style={{fontSize:9,color:T.muted,letterSpacing:2.5,textTransform:"uppercase",padding:"0 6px",marginBottom:8}}>Navigation</div>
      <nav style={{display:"flex",flexDirection:"column",gap:2}}>
        {TABS.map(t=>(
          <button key={t.id} onClick={()=>go(t.id)} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 13px",borderRadius:10,border:tab===t.id?`1px solid ${T.cyan}44`:"1px solid transparent",background:tab===t.id?`linear-gradient(135deg,${T.cyan}18,${T.violet}18)`:"transparent",color:tab===t.id?T.cyan:T.sub,cursor:"pointer",fontSize:13,fontWeight:600,textAlign:"left",transition:"all .18s"}}
            onMouseEnter={e=>{if(tab!==t.id){e.currentTarget.style.background="#fff9";e.currentTarget.style.color=T.text;}}}
            onMouseLeave={e=>{if(tab!==t.id){e.currentTarget.style.background="transparent";e.currentTarget.style.color=T.sub;}}}>
            <span style={{fontSize:15,width:18,textAlign:"center"}}>{t.icon}</span>
            <span style={{flex:1}}>{t.label}</span>
            {t.badge&&<span style={{background:T.red,color:"#fff",fontSize:9,fontWeight:800,borderRadius:10,padding:"1px 6px"}}>{t.badge}</span>}
          </button>
        ))}
      </nav>
      <div style={{marginTop:"auto"}}>
        <div style={{background:"#060c18",borderRadius:12,padding:14,border:`1px solid ${run?T.green+"33":T.red+"33"}`,marginBottom:8}}>
          <div style={{fontSize:9,color:T.sub,marginBottom:10,textTransform:"uppercase",letterSpacing:1}}>Machine</div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div style={{display:"flex",alignItems:"center",gap:7}}>
              <div style={{width:7,height:7,borderRadius:"50%",background:run?T.green:T.red,animation:run?"blink 1.5s infinite":"none"}}/>
              <span style={{fontSize:12,fontWeight:700,color:run?T.green:T.red}}>{run?"ONLINE":"OFFLINE"}</span>
            </div>
            <Tog on={run} fn={()=>setRun(v=>!v)}/>
          </div>
        </div>
        <button onClick={()=>setModal(true)} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 13px",borderRadius:10,border:`1px solid ${T.border}`,background:"transparent",color:T.sub,cursor:"pointer",fontSize:13,fontWeight:600,transition:"all .18s"}}
          onMouseEnter={e=>{e.currentTarget.style.background="#ffffff09";e.currentTarget.style.color=T.text;}}
          onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color=T.sub;}}>
          ⚙ <span>Settings</span>
        </button>
      </div>
    </div>
  );

  /* Cards helper */
  const Card=({children,style={}})=>(
    <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:16,padding:20,...style}}>{children}</div>
  );
  const SH=({title,sub})=>(
    <div style={{marginBottom:18}}>
      <h2 style={{fontSize:18,fontWeight:900,color:T.text,letterSpacing:-.3,margin:0}}>{title}</h2>
      {sub&&<p style={{fontSize:12,color:T.sub,marginTop:3}}>{sub}</p>}
    </div>
  );

  return(
    <div style={{display:"flex",minHeight:"100vh",background:T.bg,fontFamily:"'DM Sans','Segoe UI',system-ui,sans-serif",color:T.text,overflow:"hidden",position:"relative"}}>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,600;9..40,700;9..40,800;9..40,900&family=JetBrains+Mono:wght@700;800&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:4px;height:4px;}
        ::-webkit-scrollbar-track{background:${T.panel};}
        ::-webkit-scrollbar-thumb{background:${T.borderL};border-radius:3px;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes blink{0%,100%{opacity:1}50%{opacity:.2}}
        @keyframes belt{from{background-position:0 0}to{background-position:-29px 0}}
        @keyframes scanPulse{0%,100%{opacity:.3}50%{opacity:1}}
        @keyframes armBob{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-5px) rotate(6deg)}}
        @keyframes itemFlow{from{left:-36px}to{left:62%}}
        @keyframes glowP{0%,100%{box-shadow:0 0 14px ${T.cyan}44}50%{box-shadow:0 0 28px ${T.cyan}77}}
        @keyframes slideL{from{transform:translateX(-100%)}to{transform:translateX(0)}}
        @keyframes toastIn{from{transform:translateX(120%);opacity:0}to{transform:translateX(0);opacity:1}}
        @keyframes modalIn{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:scale(1)}}
        button{font-family:inherit;font-size:inherit;}
        .uc{cursor:pointer;transition:all .2s;}
        .uc:hover{transform:translateY(-3px)!important;border-color:${T.cyan}44!important;box-shadow:0 10px 36px #00000055!important;}
        .tr:hover td{background:${T.cardH}!important;}
        .hc:hover{transform:scale(1.25);z-index:10;}
      `}</style>

      {/* Mobile overlay */}
      {!isDesktop&&nav&&<div onClick={()=>setNav(false)} style={{position:"fixed",inset:0,background:"#00000077",zIndex:40,backdropFilter:"blur(2px)"}}/>}

      {/* Sidebar desktop */}
      {isDesktop&&(
        <div style={{width:216,background:T.panel,borderRight:`1px solid ${T.border}`,flexShrink:0,height:"100vh",position:"sticky",top:0,overflowY:"auto"}}>
          <Side/>
        </div>
      )}

      {/* Sidebar mobile/tablet */}
      {!isDesktop&&(
        <div style={{position:"fixed",left:0,top:0,bottom:0,width:240,background:T.panel,borderRight:`1px solid ${T.border}`,zIndex:50,overflowY:"auto",transform:nav?"translateX(0)":"translateX(-100%)",transition:"transform .28s cubic-bezier(.4,0,.2,1)"}}>
          <Side/>
        </div>
      )}

      {/* Main */}
      <div style={{flex:1,display:"flex",flexDirection:"column",minWidth:0,overflow:"hidden"}}>

        {/* Topbar */}
        <header style={{background:T.panel,borderBottom:`1px solid ${T.border}`,padding:`0 ${isMobile?14:24}px`,height:60,display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:20,flexShrink:0,gap:10}}>
          <div style={{display:"flex",alignItems:"center",gap:10,minWidth:0}}>
            {!isDesktop&&<button onClick={()=>setNav(v=>!v)} style={{background:"none",border:"none",color:T.textD,cursor:"pointer",fontSize:22,lineHeight:1,padding:"4px 6px",flexShrink:0}}>☰</button>}
            <div style={{minWidth:0}}>
              <div style={{fontSize:isMobile?14:16,fontWeight:800,letterSpacing:-.3,whiteSpace:"nowrap"}}>{TABS.find(t=>t.id===tab)?.label}</div>
              {!isMobile&&<div style={{fontSize:11,color:T.sub}}>Nashik Municipal · Godavari Tech 2026</div>}
            </div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:isMobile?6:12,flexShrink:0}}>
            {!isMobile&&(
              <select value={tr} onChange={e=>setTr(e.target.value)} style={{background:T.panel,border:`1px solid ${T.border}`,borderRadius:8,color:T.textD,fontSize:11,padding:"6px 10px",outline:"none",cursor:"pointer"}}>
                {["1h","6h","24h","7d","30d"].map(v=><option key={v}>{v}</option>)}
              </select>
            )}
            <div style={{display:"flex",alignItems:"center",gap:5,padding:"5px 10px",borderRadius:20,background:"#ffffff06",border:`1px solid ${T.border}`}}>
              <div style={{width:6,height:6,borderRadius:"50%",background:T.green,animation:"blink 2s infinite"}}/>
              <span style={{fontSize:10,color:T.sub}}>LIVE</span>
            </div>
            <div style={{width:33,height:33,borderRadius:"50%",flexShrink:0,background:`linear-gradient(135deg,${T.cyan},${T.violet})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:800,color:"#000",cursor:"pointer"}}>YL</div>
          </div>
        </header>

        {/* Toast */}
        {toast&&(
          <div style={{position:"fixed",top:68,right:14,zIndex:100,background:T.card,border:`1px solid ${AC[toast.type]}55`,borderRadius:13,padding:"12px 16px",display:"flex",gap:10,alignItems:"center",maxWidth:isMobile?"calc(100vw - 28px)":370,boxShadow:"0 8px 40px #00000077",animation:"toastIn .4s ease",zIndex:200}}>
            <span style={{fontSize:20}}>{AI[toast.type]}</span>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:11,fontWeight:700,color:AC[toast.type]}}>Warning</div>
              <div style={{fontSize:11,color:T.textD,marginTop:1,wordBreak:"break-word"}}>{toast.msg}</div>
            </div>
            <button onClick={()=>setToast(null)} style={{background:"none",border:"none",color:T.sub,cursor:"pointer",fontSize:18,lineHeight:1,flexShrink:0}}>✕</button>
          </div>
        )}

        {/* Content */}
        <main style={{flex:1,overflowY:"auto",overflowX:"hidden",padding:isMobile?"14px":isTablet?"18px":"22px 26px"}}>

          {/* ══ DASHBOARD ══ */}
          {tab==="dashboard"&&(
            <div style={{display:"flex",flexDirection:"column",gap:16}}>
              {/* KPIs */}
              <div style={{display:"grid",gridTemplateColumns:cols("repeat(4,1fr)","repeat(2,1fr)","repeat(2,1fr)"),gap:12}}>
                <StatCard icon="⚡" label="Processed Today" value={tot} sx=" kg" color={T.cyan} sub={`${kg.toLocaleString()} session`} trend={8} delay={0} spark={hourly.slice(12).map(h=>h.total)}/>
                <StatCard icon="♻️" label="Recycle Rate" value={rr} sx="%" color={T.green} sub="vs 78% last week" trend={3} delay={80} spark={hourly.slice(12).map(h=>h.efficiency)}/>
                <StatCard icon="🤖" label="AI Accuracy" value={Math.round(acc)} sx="%" color={T.violet} sub="CNN model v2.4" trend={2} delay={160} spark={[90,91,92,92,93,94,94,Math.round(acc)]}/>
                <StatCard icon="🏭" label="Active Units" value={onl} sx={`/${units.length}`} color={T.amber} sub={`${units.filter(u=>u.status==="maintenance").length} maintenance`} trend={0} delay={240} spark={[12,13,13,14,14,14,14,onl]}/>
              </div>

              {/* Charts grid */}
              <div style={{display:"grid",gridTemplateColumns:cols("1.4fr 1fr 300px","1fr 1fr","1fr"),gap:14}}>
                {/* Area */}
                <Card>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12,flexWrap:"wrap",gap:8}}>
                    <div><div style={{fontSize:13,fontWeight:700}}>Hourly Throughput</div><div style={{fontSize:11,color:T.sub}}>kg processed per hour</div></div>
                    <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>{[["Plastic",T.cyan],["Organic","#22c55e"],["Total",T.amber]].map(([l,c])=><Pill key={l} label={l} color={c}/>)}</div>
                  </div>
                  <ResponsiveContainer width="100%" height={185}>
                    <AreaChart data={hourly.slice(6,22)} margin={{top:5,right:4,left:-24,bottom:0}}>
                      <defs>
                        {[["plastic",T.cyan],["organic","#22c55e"],["total",T.amber]].map(([k,c])=>(
                          <linearGradient key={k} id={`ah${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={c} stopOpacity={.35}/><stop offset="95%" stopColor={c} stopOpacity={0}/></linearGradient>
                        ))}
                      </defs>
                      <CartesianGrid stroke={T.border} strokeDasharray="3 3"/>
                      <XAxis dataKey="hour" tick={{fill:T.sub,fontSize:9}} tickLine={false}/>
                      <YAxis tick={{fill:T.sub,fontSize:9}} tickLine={false}/>
                      <Tooltip content={<Tip/>}/>
                      <Area type="monotone" dataKey="plastic" name="Plastic" stroke={T.cyan} fill="url(#ahplastic)" strokeWidth={2} dot={false}/>
                      <Area type="monotone" dataKey="organic" name="Organic" stroke="#22c55e" fill="url(#ahorganic)" strokeWidth={2} dot={false}/>
                      <Area type="monotone" dataKey="total"   name="Total"   stroke={T.amber} fill="url(#ahtotal)"   strokeWidth={2} dot={false} strokeDasharray="5 3"/>
                    </AreaChart>
                  </ResponsiveContainer>
                </Card>

                {/* Donut */}
                <Card>
                  <div style={{fontSize:13,fontWeight:700,marginBottom:3}}>Waste Composition</div>
                  <div style={{fontSize:11,color:T.sub,marginBottom:8}}>Today's breakdown</div>
                  <Donut data={CATS.map(c=>({name:c.name,value:cv[c.key]||0,color:c.color}))}/>
                  <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:10}}>
                    {CATS.map(c=><div key={c.key} style={{display:"flex",alignItems:"center",gap:4,fontSize:10,color:T.sub}}><div style={{width:7,height:7,borderRadius:2,background:c.color}}/>{c.name}</div>)}
                  </div>
                </Card>

                {/* Belt + Gauges */}
                <div style={{display:"flex",flexDirection:"column",gap:12}}>
                  <Belt running={run} acc={Math.round(acc)}/>
                  <Card>
                    <div style={{fontSize:12,fontWeight:700,marginBottom:4}}>Gauges</div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr"}}>
                      <Gauge value={rr} color={T.green} label="Recycle"/>
                      <Gauge value={Math.round(acc)} color={T.violet} label="Accuracy"/>
                    </div>
                  </Card>
                </div>
              </div>

              {/* Bottom grid */}
              <div style={{display:"grid",gridTemplateColumns:cols("1fr 1fr 1fr","1fr 1fr","1fr"),gap:14}}>
                <Card>
                  <div style={{fontSize:13,fontWeight:700,marginBottom:3}}>Category Progress</div>
                  <div style={{fontSize:11,color:T.sub,marginBottom:14}}>vs daily targets</div>
                  {CATS.map(c=><CatBar key={c.key} cat={c} value={cv[c.key]||0}/>)}
                </Card>
                <Card>
                  <div style={{fontSize:13,fontWeight:700,marginBottom:3}}>Weekly Overview</div>
                  <div style={{fontSize:11,color:T.sub,marginBottom:14}}>Processed vs Recycled</div>
                  <ResponsiveContainer width="100%" height={196}>
                    <BarChart data={weekly} margin={{top:5,right:0,left:-24,bottom:0}} barGap={3}>
                      <CartesianGrid stroke={T.border} strokeDasharray="3 3"/>
                      <XAxis dataKey="day" tick={{fill:T.sub,fontSize:10}} tickLine={false}/>
                      <YAxis tick={{fill:T.sub,fontSize:10}} tickLine={false}/>
                      <Tooltip content={<Tip/>}/>
                      <Bar dataKey="processed" name="Processed" fill={T.cyan}  radius={[4,4,0,0]} fillOpacity={.7}/>
                      <Bar dataKey="recycled"  name="Recycled"  fill={T.green} radius={[4,4,0,0]}/>
                    </BarChart>
                  </ResponsiveContainer>
                </Card>
                <Card>
                  <div style={{fontSize:13,fontWeight:700,marginBottom:14}}>Environmental Impact</div>
                  {[
                    {ic:"🌍",l:"CO₂ Prevented",v:"2.4 t",c:T.green},
                    {ic:"💧",l:"Methane Reduced",v:"18%",c:T.cyan},
                    {ic:"🌱",l:"Materials Recovered",v:"68%",c:"#22c55e"},
                    {ic:"👷",l:"Worker Safety",v:"94%",c:T.amber},
                    {ic:"💰",l:"Recyclable Revenue",v:"₹8,400",c:T.violet},
                  ].map((it,i)=>(
                    <div key={i} style={{display:"flex",alignItems:"center",gap:11,padding:"9px 0",borderBottom:i<4?`1px solid ${T.border}`:"none"}}>
                      <div style={{width:35,height:35,borderRadius:9,background:`${it.c}18`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,flexShrink:0}}>{it.ic}</div>
                      <div style={{flex:1,fontSize:12,color:T.textD,minWidth:0}}>{it.l}</div>
                      <div style={{fontSize:14,fontWeight:800,color:it.c,fontFamily:"monospace",flexShrink:0}}>{it.v}</div>
                    </div>
                  ))}
                </Card>
              </div>
            </div>
          )}

          {/* ══ ANALYTICS ══ */}
          {tab==="analytics"&&(
            <div style={{display:"flex",flexDirection:"column",gap:16}}>
              <SH title="Analytics & Insights" sub="Deep dive into processing data"/>
              <div style={{display:"grid",gridTemplateColumns:cols("repeat(5,1fr)","repeat(3,1fr)","repeat(2,1fr)"),gap:10}}>
                {[["Avg Daily","347 kg",T.cyan],["Peak Hour","14:00",T.amber],["Best Unit","#05",T.green],["Record","97%","#22c55e"],["Week Total","2,431",T.violet]].map(([l,v,c],i)=>(
                  <div key={l} style={{background:T.card,borderRadius:13,padding:"13px 15px",border:`1px solid ${c}22`,textAlign:"center",animation:`fadeUp .4s ease both`,animationDelay:`${i*60}ms`}}>
                    <div style={{fontSize:9,color:T.sub,marginBottom:3,textTransform:"uppercase",letterSpacing:1}}>{l}</div>
                    <div style={{fontSize:22,fontWeight:900,color:c,fontFamily:"monospace"}}>{v}</div>
                  </div>
                ))}
              </div>
              <div style={{display:"grid",gridTemplateColumns:cols("1fr 1fr","1fr","1fr"),gap:14}}>
                <Card>
                  <div style={{fontSize:13,fontWeight:700,marginBottom:3}}>30-Day Trend</div>
                  <div style={{fontSize:11,color:T.sub,marginBottom:12}}>Processed / Recycled / Rejected</div>
                  <ResponsiveContainer width="100%" height={210}>
                    <LineChart data={monthly} margin={{top:5,right:5,left:-24,bottom:0}}>
                      <CartesianGrid stroke={T.border} strokeDasharray="3 3"/>
                      <XAxis dataKey="date" tick={{fill:T.sub,fontSize:9}} interval={4} tickLine={false}/>
                      <YAxis tick={{fill:T.sub,fontSize:10}} tickLine={false}/>
                      <Tooltip content={<Tip/>}/>
                      <Legend wrapperStyle={{fontSize:10,color:T.sub}}/>
                      <Line type="monotone" dataKey="processed" stroke={T.cyan}  strokeWidth={2} dot={false} name="Processed"/>
                      <Line type="monotone" dataKey="recycled"  stroke={T.green} strokeWidth={2} dot={false} name="Recycled"/>
                      <Line type="monotone" dataKey="rejected"  stroke={T.red}   strokeWidth={2} dot={false} name="Rejected" strokeDasharray="4 2"/>
                    </LineChart>
                  </ResponsiveContainer>
                </Card>
                <Card>
                  <div style={{fontSize:13,fontWeight:700,marginBottom:3}}>24h AI Efficiency</div>
                  <div style={{fontSize:11,color:T.sub,marginBottom:12}}>Classification accuracy per hour</div>
                  <ResponsiveContainer width="100%" height={210}>
                    <AreaChart data={hourly} margin={{top:5,right:5,left:-24,bottom:0}}>
                      <defs><linearGradient id="gEff" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={T.violet} stopOpacity={.4}/><stop offset="95%" stopColor={T.violet} stopOpacity={0}/></linearGradient></defs>
                      <CartesianGrid stroke={T.border} strokeDasharray="3 3"/>
                      <XAxis dataKey="hour" tick={{fill:T.sub,fontSize:9}} interval={3} tickLine={false}/>
                      <YAxis domain={[80,100]} tick={{fill:T.sub,fontSize:10}} tickLine={false}/>
                      <Tooltip content={<Tip/>}/>
                      <ReferenceLine y={90} stroke={T.red} strokeDasharray="4 2" label={{value:"Min 90%",fill:T.red,fontSize:9,position:"insideTopRight"}}/>
                      <Area type="monotone" dataKey="efficiency" name="Efficiency %" stroke={T.violet} fill="url(#gEff)" strokeWidth={2} dot={false}/>
                    </AreaChart>
                  </ResponsiveContainer>
                </Card>
              </div>
              <div style={{display:"grid",gridTemplateColumns:cols("1.6fr 1fr","1fr","1fr"),gap:14}}>
                <Card>
                  <div style={{fontSize:13,fontWeight:700,marginBottom:3}}>Hourly Category Stack</div>
                  <div style={{fontSize:11,color:T.sub,marginBottom:12}}>Category breakdown per hour</div>
                  <ResponsiveContainer width="100%" height={210}>
                    <BarChart data={hourly.slice(6,20)} margin={{top:5,right:0,left:-24,bottom:0}}>
                      <CartesianGrid stroke={T.border} strokeDasharray="3 3"/>
                      <XAxis dataKey="hour" tick={{fill:T.sub,fontSize:9}} tickLine={false}/>
                      <YAxis tick={{fill:T.sub,fontSize:10}} tickLine={false}/>
                      <Tooltip content={<Tip/>}/>
                      <Legend wrapperStyle={{fontSize:10,color:T.sub}}/>
                      {CATS.map(c=><Bar key={c.key} dataKey={c.key} name={c.name} stackId="a" fill={c.color}/>)}
                    </BarChart>
                  </ResponsiveContainer>
                </Card>
                <Card>
                  <div style={{fontSize:13,fontWeight:700,marginBottom:3}}>Radial KPIs</div>
                  <div style={{fontSize:11,color:T.sub,marginBottom:6}}>Performance at a glance</div>
                  <ResponsiveContainer width="100%" height={190}>
                    <RadialBarChart cx="50%" cy="50%" innerRadius={20} outerRadius={88}
                      data={[{name:"Recycle",value:rr,fill:T.green},{name:"Accuracy",value:Math.round(acc),fill:T.violet},{name:"Uptime",value:96,fill:T.cyan},{name:"Capacity",value:Math.round((tot/500)*100),fill:T.amber}]}
                      startAngle={180} endAngle={0}>
                      <RadialBar dataKey="value" cornerRadius={4}/>
                      <Tooltip content={<Tip/>}/>
                      <Legend iconSize={8} wrapperStyle={{fontSize:10,color:T.sub}}/>
                    </RadialBarChart>
                  </ResponsiveContainer>
                </Card>
              </div>
            </div>
          )}

          {/* ══ UNITS ══ */}
          {tab==="units"&&(
            <div style={{display:"flex",flexDirection:"column",gap:16}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:isMobile?"flex-start":"center",flexDirection:isMobile?"column":"row",gap:10}}>
                <SH title="Deployed Units" sub="Monitor all 16 smart sorting units"/>
                <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
                  <input placeholder="Search unit/ward…" value={search} onChange={e=>setSearch(e.target.value)} style={{background:T.panel,border:`1px solid ${T.border}`,borderRadius:8,color:T.text,fontSize:12,padding:"7px 11px",outline:"none",width:isMobile?"100%":170}}/>
                  {[["online","Online",T.green],["maintenance","Maint.",T.amber],["offline","Offline",T.red]].map(([s,l,c])=>(
                    <Pill key={s} label={`${units.filter(u=>u.status===s).length} ${l}`} color={c}/>
                  ))}
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:cols("repeat(4,1fr)","repeat(2,1fr)","1fr"),gap:12}}>
                {units.filter(u=>!search||u.id.includes(search)||u.ward.toLowerCase().includes(search.toLowerCase())).map(u=>{
                  const sc={online:T.green,offline:T.red,maintenance:T.amber}[u.status];
                  return(
                    <div key={u.id} className="uc" onClick={()=>setSelU(selU?.id===u.id?null:u)}
                      style={{background:T.card,borderRadius:13,padding:15,border:`1px solid ${sc}22`}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:9}}>
                        <div style={{display:"flex",alignItems:"center",gap:7}}>
                          <div style={{width:32,height:32,borderRadius:8,background:`${sc}18`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,color:sc,fontFamily:"monospace"}}>#{u.id}</div>
                          <div><div style={{fontSize:12,fontWeight:700}}>{u.ward}</div><div style={{fontSize:10,color:T.sub}}>{u.cluster}</div></div>
                        </div>
                        <span style={{fontSize:10,color:sc,fontWeight:700}}>● {u.status}</span>
                      </div>
                      <div style={{background:T.panel,borderRadius:5,height:5,marginBottom:7,overflow:"hidden"}}><div style={{width:`${u.load}%`,height:"100%",borderRadius:5,background:u.load>80?T.red:u.load>60?T.amber:T.green}}/></div>
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:3}}>
                        {[{l:"Today",v:`${u.todayKg} kg`},{l:"Uptime",v:`${u.uptime}%`},{l:"Items",v:u.items},{l:"Acc.",v:`${u.accuracy}%`}].map(m=>(
                          <div key={m.l} style={{fontSize:10,color:T.sub}}>{m.l}: <span style={{color:T.text,fontWeight:700}}>{m.v}</span></div>
                        ))}
                      </div>
                      <div style={{fontSize:9,color:T.muted,marginTop:7}}>⟳ {u.lastSync}</div>
                    </div>
                  );
                })}
              </div>
              {selU&&(
                <div style={{background:T.card,border:`1px solid ${T.cyan}44`,borderRadius:16,padding:20,animation:"fadeUp .3s ease"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,flexWrap:"wrap",gap:8}}>
                    <div style={{fontSize:15,fontWeight:800}}>Unit #{selU.id} — Detailed View</div>
                    <button onClick={()=>setSelU(null)} style={{background:T.panel,border:`1px solid ${T.border}`,borderRadius:8,color:T.textD,cursor:"pointer",padding:"6px 13px",fontSize:12,fontWeight:600}}>✕ Close</button>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:cols("repeat(6,1fr)","repeat(3,1fr)","repeat(2,1fr)"),gap:9,marginBottom:14}}>
                    {[{l:"Status",v:selU.status.toUpperCase(),c:{online:T.green,offline:T.red,maintenance:T.amber}[selU.status]},{l:"Load",v:`${selU.load}%`,c:T.cyan},{l:"Today",v:`${selU.todayKg} kg`,c:T.text},{l:"Uptime",v:`${selU.uptime}%`,c:T.green},{l:"Items",v:selU.items,c:T.text},{l:"Accuracy",v:`${selU.accuracy}%`,c:T.violet}].map(m=>(
                      <div key={m.l} style={{background:T.panel,borderRadius:9,padding:11,textAlign:"center",border:`1px solid ${T.border}`}}>
                        <div style={{fontSize:9,color:T.sub,marginBottom:3}}>{m.l}</div>
                        <div style={{fontSize:17,fontWeight:900,color:m.c,fontFamily:"monospace"}}>{m.v}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
                    {["📊 Full Report","🔧 Maintenance","📡 Calibrate"].map(l=>(
                      <button key={l} style={{background:T.panel,border:`1px solid ${T.border}`,borderRadius:8,color:T.textD,cursor:"pointer",padding:"7px 14px",fontSize:12,fontWeight:600}}>{l}</button>
                    ))}
                    {selU.status==="offline"&&<button style={{background:`${T.green}22`,border:`1px solid ${T.green}44`,borderRadius:8,color:T.green,cursor:"pointer",padding:"7px 14px",fontSize:12,fontWeight:700}}>▶ Restart</button>}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══ HEATMAP ══ */}
          {tab==="heatmap"&&(
            <div style={{display:"flex",flexDirection:"column",gap:16}}>
              <SH title="Activity Heatmap" sub="Processing intensity by hour and day"/>
              <Card>
                <div style={{fontSize:13,fontWeight:700,marginBottom:13}}>Processing Density — 7 Days × 24 Hours</div>
                <div style={{overflowX:"auto"}}>
                  <div style={{display:"grid",gridTemplateColumns:"44px repeat(24,1fr)",gap:2.5,minWidth:600}}>
                    <div/>{Array.from({length:24},(_,h)=><div key={h} style={{fontSize:8,color:T.sub,textAlign:"center",paddingBottom:3}}>{h}</div>)}
                    {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(day=>(
                      <>
                        <div key={day+"l"} style={{fontSize:10,color:T.sub,display:"flex",alignItems:"center",fontWeight:600}}>{day}</div>
                        {Array.from({length:24},(_,h)=>{
                          const v=h>=7&&h<=20?rnd(10,100):rnd(0,22);
                          return<div key={h} className="hc" title={`${day} ${h}:00 — ${v} kg`} style={{height:26,borderRadius:4,background:T.green,opacity:.06+(v/100)*.88,cursor:"pointer",transition:"transform .12s",position:"relative"}}/>;
                        })}
                      </>
                    ))}
                  </div>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:7,marginTop:13,justifyContent:"flex-end"}}>
                  <span style={{fontSize:9,color:T.sub}}>Less</span>
                  {[.06,.28,.5,.72,.94].map((o,i)=><div key={i} style={{width:14,height:14,borderRadius:3,background:T.green,opacity:o}}/>)}
                  <span style={{fontSize:9,color:T.sub}}>More</span>
                </div>
              </Card>
              <div>
                <div style={{fontSize:13,fontWeight:700,marginBottom:3}}>Ward Coverage Map</div>
                <div style={{fontSize:11,color:T.sub,marginBottom:12}}>Unit placement across 8 wards of Nashik</div>
                <div style={{display:"grid",gridTemplateColumns:cols("repeat(4,1fr)","repeat(2,1fr)","1fr"),gap:11}}>
                  {Array.from({length:8},(_,i)=>{const cov=rnd(62,100);return(
                    <Card key={i} style={{textAlign:"center"}}>
                      <div style={{fontSize:26,marginBottom:5}}>🏘</div>
                      <div style={{fontWeight:700,marginBottom:3}}>Ward {i+1}</div>
                      <div style={{fontSize:11,color:T.sub,marginBottom:9}}>2 Units Active</div>
                      <div style={{background:T.panel,borderRadius:4,height:5}}><div style={{width:`${cov}%`,height:"100%",background:`linear-gradient(90deg,${T.cyan},${T.green})`,borderRadius:4}}/></div>
                      <div style={{fontSize:11,color:T.cyan,marginTop:5,fontWeight:700}}>{cov}%</div>
                    </Card>
                  );})}
                </div>
              </div>
            </div>
          )}

          {/* ══ REPORTS ══ */}
          {tab==="reports"&&(
            <div style={{display:"flex",flexDirection:"column",gap:16}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:isMobile?"flex-start":"center",flexDirection:isMobile?"column":"row",gap:10}}>
                <SH title="Reports & Exports" sub="Generate, schedule and download reports"/>
                <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                  <button style={{background:`linear-gradient(135deg,${T.cyan},#0090cc)`,border:"none",borderRadius:9,color:"#000",cursor:"pointer",padding:"9px 16px",fontSize:12,fontWeight:700}}>⬇ Export CSV</button>
                  <button style={{background:T.panel,border:`1px solid ${T.border}`,borderRadius:9,color:T.textD,cursor:"pointer",padding:"9px 16px",fontSize:12,fontWeight:600}}>📄 PDF</button>
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:cols("repeat(4,1fr)","repeat(2,1fr)","repeat(2,1fr)"),gap:11}}>
                {[["Total","248",T.cyan],["This Month","32",T.green],["Scheduled","5",T.amber],["Pending","3",T.red]].map(([l,v,c])=>(
                  <div key={l} style={{background:T.card,border:`1px solid ${c}22`,borderRadius:13,padding:"13px 16px",textAlign:"center"}}>
                    <div style={{fontSize:9,color:T.sub,marginBottom:3,textTransform:"uppercase",letterSpacing:1}}>{l}</div>
                    <div style={{fontSize:26,fontWeight:900,color:c}}>{v}</div>
                  </div>
                ))}
              </div>
              <Card>
                <div style={{fontSize:13,fontWeight:700,marginBottom:13}}>Recent Reports</div>
                <div style={{overflowX:"auto"}}>
                  <table style={{width:"100%",borderCollapse:"collapse",fontSize:12,minWidth:520}}>
                    <thead><tr style={{borderBottom:`1px solid ${T.border}`}}>
                      {["Report Name","Type","Date","Units","Status",""].map(h=><th key={h} style={{padding:"7px 11px",textAlign:"left",fontWeight:600,color:T.sub,whiteSpace:"nowrap"}}>{h}</th>)}
                    </tr></thead>
                    <tbody>
                      {REPORTS.slice(rp*4,rp*4+4).map((r,i)=>(
                        <tr key={i} className="tr">
                          <td style={{padding:"9px 11px",color:T.text,fontWeight:600}}>{r.name}</td>
                          <td style={{padding:"9px 11px"}}><Pill label={r.type} color={T.cyan}/></td>
                          <td style={{padding:"9px 11px",color:T.sub,whiteSpace:"nowrap"}}>{r.date}</td>
                          <td style={{padding:"9px 11px",color:T.sub}}>{r.units}</td>
                          <td style={{padding:"9px 11px"}}><span style={{color:RS[r.status],fontWeight:700,fontSize:11}}>● {r.status}</span></td>
                          <td style={{padding:"9px 11px"}}><div style={{display:"flex",gap:5}}>
                            {["View","⬇"].map(l=><button key={l} style={{background:T.panel,border:`1px solid ${T.border}`,borderRadius:6,color:T.textD,cursor:"pointer",padding:"3px 9px",fontSize:11,fontWeight:600}}>{l}</button>)}
                          </div></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{display:"flex",justifyContent:"flex-end",gap:5,marginTop:12}}>
                  {[0,1].map(p=>(
                    <button key={p} onClick={()=>setRp(p)} style={{width:29,height:29,borderRadius:7,background:rp===p?T.cyan:T.panel,border:`1px solid ${rp===p?T.cyan:T.border}`,color:rp===p?"#000":T.textD,cursor:"pointer",fontSize:12,fontWeight:700}}>{p+1}</button>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* ══ ALERTS ══ */}
          {tab==="alerts"&&(
            <div style={{display:"flex",flexDirection:"column",gap:16}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:10}}>
                <SH title="System Alerts" sub="Real-time notifications and health monitoring"/>
                <div style={{display:"flex",gap:7}}>
                  {["Mark All Read","Clear All"].map(l=><button key={l} style={{background:T.panel,border:`1px solid ${T.border}`,borderRadius:8,color:T.textD,cursor:"pointer",padding:"7px 13px",fontSize:12,fontWeight:600}}>{l}</button>)}
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:cols("repeat(4,1fr)","repeat(2,1fr)","repeat(2,1fr)"),gap:11}}>
                {[["🚨","Critical",1,T.red],["⚠️","Warnings",2,T.amber],["ℹ️","Info",2,T.cyan],["✅","Resolved",12,T.green]].map(([ic,l,n,c])=>(
                  <div key={l} style={{background:T.card,border:`1px solid ${c}22`,borderRadius:13,padding:15,display:"flex",alignItems:"center",gap:11}}>
                    <div style={{width:42,height:42,borderRadius:11,background:`${c}18`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{ic}</div>
                    <div><div style={{fontSize:10,color:T.sub}}>{l}</div><div style={{fontSize:24,fontWeight:900,color:c}}>{n}</div></div>
                  </div>
                ))}
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:9}}>
                {ALERTS_DATA.map((a,i)=>{
                  const c=AC[a.type];
                  return(
                    <div key={a.id} style={{background:T.card,border:`1px solid ${c}33`,borderRadius:13,padding:"13px 16px",display:"flex",alignItems:"center",gap:13,flexWrap:"wrap",animation:`fadeUp .4s ease both`,animationDelay:`${i*55}ms`}}>
                      <div style={{width:42,height:42,borderRadius:11,background:`${c}18`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{AI[a.type]}</div>
                      <div style={{flex:1,minWidth:170}}>
                        <div style={{fontSize:13,fontWeight:700,color:T.text,marginBottom:3}}>{a.msg}</div>
                        <div style={{display:"flex",gap:7,flexWrap:"wrap",fontSize:11}}>
                          <span style={{color:T.sub}}>{a.time}</span>
                          {a.unit!=="—"&&<Pill label={`Unit #${a.unit}`} color={c}/>}
                          <span style={{color:c,fontWeight:700,fontSize:10,textTransform:"uppercase"}}>{a.type}</span>
                        </div>
                      </div>
                      <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
                        {(a.type==="error"||a.type==="warning")&&<button style={{background:`linear-gradient(135deg,${T.cyan},#0090cc)`,border:"none",borderRadius:8,color:"#000",cursor:"pointer",padding:"7px 13px",fontSize:11,fontWeight:700}}>Fix →</button>}
                        <button style={{background:T.panel,border:`1px solid ${T.border}`,borderRadius:8,color:T.textD,cursor:"pointer",padding:"7px 13px",fontSize:11,fontWeight:600}}>Dismiss</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ══ TEAM ══ */}
          {tab==="team"&&(
            <div style={{display:"flex",flexDirection:"column",gap:16}}>
              <SH title="Team Clover" sub="Godavari Tech Challenge 2026 — Sustainable Waste-To-Value"/>
              <div style={{display:"grid",gridTemplateColumns:cols("1fr 1fr","1fr","1fr"),gap:14}}>
                {[
                  {name:"Yash Lodam",         role:"Software Development",         branch:"COMP · T.E",email:"yashlodam03@gmail.com",       icon:"💻",color:T.cyan,  skills:["React","Node.js","ESP32 Firmware","MERN Stack"]          },
                  {name:"Manav Ahire",         role:"IoT + Hardware Integration",   branch:"COMP · T.E",email:"manavahire60@gmail.com",       icon:"⚙️",color:T.amber, skills:["ESP32","Servo Control","Sensor Fusion","PCB Design"]    },
                  {name:"Bhagyashree Shewale", role:"Computer Vision + AI Analysis",branch:"AIDS · T.E",email:"bhagyshreeshewale2005@gmail.com",icon:"🤖",color:T.violet,skills:["CNN","TensorFlow","OpenCV","Data Analysis"]           },
                  {name:"Mayuri Bacchav",      role:"Research + Data Analysis",     branch:"COMP · T.E",email:"bachhavmayuri72@gmail.com",    icon:"📊",color:T.green, skills:["Research","Documentation","Data Analysis","Market Study"]},
                ].map((m,i)=>(
                  <div key={i} style={{background:T.card,border:`1px solid ${m.color}33`,borderRadius:15,padding:20,position:"relative",overflow:"hidden",animation:`fadeUp .5s ease both`,animationDelay:`${i*100}ms`,transition:"transform .2s,box-shadow .2s"}}
                    onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-3px)";e.currentTarget.style.boxShadow=`0 12px 40px ${m.color}22`;}}
                    onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="";}}>
                    <div style={{position:"absolute",top:0,left:0,right:0,height:2.5,background:`linear-gradient(90deg,${m.color},transparent)`}}/>
                    <div style={{display:"flex",gap:13,alignItems:"center",marginBottom:13}}>
                      <div style={{width:52,height:52,borderRadius:14,background:`${m.color}22`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,border:`2px solid ${m.color}44`,flexShrink:0}}>{m.icon}</div>
                      <div style={{minWidth:0}}>
                        <div style={{fontWeight:900,fontSize:16,marginBottom:1}}>{m.name}</div>
                        <div style={{fontSize:12,color:m.color,fontWeight:700,marginBottom:2}}>{m.role}</div>
                        <div style={{fontSize:10,color:T.sub}}>{m.branch}</div>
                        <div style={{fontSize:10,color:T.muted,marginTop:1,wordBreak:"break-all"}}>✉ {m.email}</div>
                      </div>
                    </div>
                    <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                      {m.skills.map(s=><Pill key={s} label={s} color={m.color}/>)}
                    </div>
                  </div>
                ))}
              </div>
              <div style={{background:T.card,border:`1px solid ${T.cyan}33`,borderRadius:16,padding:20,boxShadow:`0 0 24px ${T.cyan}12`}}>
                <div style={{fontSize:15,fontWeight:800,color:T.cyan,marginBottom:15}}>🏆 Smart Waste Sorting Machine</div>
                <div style={{display:"grid",gridTemplateColumns:cols("repeat(3,1fr)","repeat(2,1fr)","1fr"),gap:9,marginBottom:15}}>
                  {[{l:"Challenge",v:"Godavari Tech 2026"},{l:"Problem",v:"Sustainable Waste-To-Value"},{l:"City",v:"Nashik, Maharashtra"},{l:"Capacity",v:"200–400 kg/unit"},{l:"Households",v:"30–50 per unit"},{l:"Tech",v:"ESP32 + CNN + MERN"},{l:"AI Model",v:"CNN Classifier"},{l:"Sensors",v:"Metal+Moisture+Camera"},{l:"Phase",v:"Phase 1 — Pilot"}].map((it,i)=>(
                    <div key={i} style={{background:T.panel,borderRadius:9,padding:"10px 13px",border:`1px solid ${T.border}`}}>
                      <div style={{fontSize:9,color:T.sub,marginBottom:2,textTransform:"uppercase",letterSpacing:1}}>{it.l}</div>
                      <div style={{fontSize:12,fontWeight:700}}>{it.v}</div>
                    </div>
                  ))}
                </div>
                <div style={{fontSize:10,fontWeight:700,color:T.sub,marginBottom:9,textTransform:"uppercase",letterSpacing:1}}>System Flow</div>
                <div style={{display:"flex",alignItems:"center",gap:5,flexWrap:"wrap"}}>
                  {["Mixed Input","ESP32","AI Vision","Sensors","Robotic Arm","Sorted Bins","Dashboard"].map((s,i,a)=>(
                    <div key={s} style={{display:"flex",alignItems:"center",gap:5}}>
                      <span style={{fontSize:11,padding:"3px 9px",borderRadius:7,background:`${T.cyan}12`,color:T.cyan,border:`1px solid ${T.cyan}22`,fontWeight:600}}>{s}</span>
                      {i<a.length-1&&<span style={{color:T.muted,fontSize:13}}>→</span>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Settings Modal */}
      {modal&&(
        <div onClick={()=>setModal(false)} style={{position:"fixed",inset:0,background:"#00000088",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
          <div onClick={e=>e.stopPropagation()} style={{background:T.card,border:`1px solid ${T.borderL}`,borderRadius:18,padding:26,width:"100%",maxWidth:400,animation:"modalIn .26s ease",boxShadow:"0 24px 80px #00000099"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
              <div style={{fontSize:16,fontWeight:800}}>⚙ Settings</div>
              <button onClick={()=>setModal(false)} style={{background:"none",border:"none",color:T.sub,cursor:"pointer",fontSize:20,lineHeight:1}}>✕</button>
            </div>
            {[{l:"Machine Auto-Restart",d:"Restart after fault detection"},{l:"Email Alerts",d:"Send critical alerts to team"},{l:"Real-time Updates",d:"Poll data every 2.8s"},{l:"Sound Notifications",d:"Beep on critical alerts"}].map((s,i)=>(
              <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 0",borderBottom:i<3?`1px solid ${T.border}`:"none"}}>
                <div><div style={{fontSize:13,fontWeight:600}}>{s.l}</div><div style={{fontSize:11,color:T.sub,marginTop:2}}>{s.d}</div></div>
                <Tog on={stg[i]} fn={()=>setStg(v=>{const n=[...v];n[i]=!n[i];return n;})}/>
              </div>
            ))}
            <button onClick={()=>setModal(false)} style={{marginTop:20,width:"100%",background:`linear-gradient(135deg,${T.cyan},#0090cc)`,border:"none",borderRadius:10,color:"#000",cursor:"pointer",padding:"11px",fontSize:13,fontWeight:800}}>Save & Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
