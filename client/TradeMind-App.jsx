import { useState, useMemo } from "react"
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, ReferenceLine
} from "recharts"
import {
  TrendingUp, TrendingDown, AlertTriangle, Shield, BookOpen,
  Calculator, LayoutDashboard, Plus, Edit2, Trash2, Moon, Sun,
  Target, Activity, DollarSign, AlertCircle, X, BarChart2,
  ArrowUpRight, ArrowDownRight, Zap, ChevronDown, Search, Menu,
  Check, ChevronRight, Layers, RefreshCw, Bell, Settings, User
} from "lucide-react"

// ============================================================
// FONT + SCROLLBAR STYLES
// ============================================================
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=Figtree:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');
.font-syne    { font-family:'Syne',sans-serif !important; }
.font-figtree { font-family:'Figtree',sans-serif !important; }
.font-mono-n  { font-family:'IBM Plex Mono',monospace !important; }
::-webkit-scrollbar       { width:4px; height:4px; }
::-webkit-scrollbar-track { background:transparent; }
::-webkit-scrollbar-thumb { background:#334155; border-radius:99px; }
.hover-row:hover { background:rgba(99,179,237,0.04); }
.card-glow { box-shadow:0 0 0 1px rgba(56,189,248,0.08); }
.progress-bar-inner { transition:width 0.6s cubic-bezier(0.4,0,0.2,1); }
`

// ============================================================
// MOCK DATA — 25 trades across 4 months
// ============================================================
const INITIAL_TRADES = [
  { id:1,  date:'2025-11-04', asset:'EUR/USD', direction:'LONG',  entry:1.0855, exit:1.0920, stopLoss:1.0820, takeProfit:1.0940, size:100000, strategy:'Trend Follow',   notes:'Clean breakout above key resistance', pnl:650,   rr:2.57 },
  { id:2,  date:'2025-11-07', asset:'GBP/USD', direction:'SHORT', entry:1.2740, exit:1.2685, stopLoss:1.2775, takeProfit:1.2635, size:50000,  strategy:'Mean Reversion', notes:'Bearish engulfing at weekly resistance', pnl:275,   rr:3.00 },
  { id:3,  date:'2025-11-11', asset:'GOLD',    direction:'LONG',  entry:1982.5, exit:1967.0, stopLoss:1972.0, takeProfit:2012.0, size:2,      strategy:'Breakout',       notes:'Failed breakout, early exit', pnl:-31,  rr:-1.48 },
  { id:4,  date:'2025-11-13', asset:'NAS100',  direction:'LONG',  entry:18250,  exit:18495,  stopLoss:18150,  takeProfit:18600,  size:1,      strategy:'Momentum',       notes:'Strong tech rally continues', pnl:245,   rr:2.45 },
  { id:5,  date:'2025-11-18', asset:'EUR/USD', direction:'SHORT', entry:1.0890, exit:1.0925, stopLoss:1.0855, takeProfit:1.0790, size:100000, strategy:'Mean Reversion', notes:'News spike stopped me out', pnl:-350,  rr:-1.00 },
  { id:6,  date:'2025-11-21', asset:'OIL',     direction:'LONG',  entry:78.20,  exit:80.55,  stopLoss:77.40,  takeProfit:81.00,  size:10,     strategy:'Trend Follow',   notes:'OPEC announcement catalyst', pnl:235,   rr:2.94 },
  { id:7,  date:'2025-11-25', asset:'GBP/USD', direction:'LONG',  entry:1.2655, exit:1.2740, stopLoss:1.2610, takeProfit:1.2790, size:50000,  strategy:'Breakout',       notes:'Weekly level reclaimed cleanly', pnl:425,   rr:1.89 },
  { id:8,  date:'2025-11-28', asset:'BTC/USD', direction:'LONG',  entry:96800,  exit:99200,  stopLoss:95500,  takeProfit:101000, size:0.5,    strategy:'Momentum',       notes:'Institutional accumulation zone', pnl:1200,  rr:1.85 },
  { id:9,  date:'2025-12-03', asset:'NAS100',  direction:'SHORT', entry:18720,  exit:18550,  stopLoss:18850,  takeProfit:18350,  size:1,      strategy:'Mean Reversion', notes:'Overbought on all timeframes', pnl:170,   rr:1.31 },
  { id:10, date:'2025-12-05', asset:'EUR/USD', direction:'LONG',  entry:1.0580, exit:1.0640, stopLoss:1.0545, takeProfit:1.0680, size:100000, strategy:'Trend Follow',   notes:'Strong dollar weakness confirmed', pnl:600,   rr:1.71 },
  { id:11, date:'2025-12-09', asset:'GOLD',    direction:'SHORT', entry:2015.0, exit:1998.5, stopLoss:2025.0, takeProfit:1985.0, size:2,      strategy:'Breakout',       notes:'Break below support cluster', pnl:33,    rr:1.65 },
  { id:12, date:'2025-12-12', asset:'OIL',     direction:'SHORT', entry:72.40,  exit:73.80,  stopLoss:73.20,  takeProfit:69.80,  size:10,     strategy:'Mean Reversion', notes:'Supply zone rejection failed', pnl:-140,  rr:-1.75 },
  { id:13, date:'2025-12-16', asset:'GBP/USD', direction:'LONG',  entry:1.2720, exit:1.2815, stopLoss:1.2675, takeProfit:1.2855, size:50000,  strategy:'Trend Follow',   notes:'Bullish continuation pattern', pnl:475,   rr:2.11 },
  { id:14, date:'2025-12-19', asset:'BTC/USD', direction:'SHORT', entry:104500, exit:101200, stopLoss:106000, takeProfit:99000,  size:0.3,    strategy:'Mean Reversion', notes:'Blow-off top pattern confirmed', pnl:990,   rr:2.20 },
  { id:15, date:'2025-12-23', asset:'NAS100',  direction:'LONG',  entry:21200,  exit:21050,  stopLoss:21100,  takeProfit:21500,  size:1,      strategy:'Breakout',       notes:'Holiday low volume stop out', pnl:-150,  rr:-1.50 },
  { id:16, date:'2026-01-06', asset:'EUR/USD', direction:'SHORT', entry:1.0320, exit:1.0265, stopLoss:1.0360, takeProfit:1.0220, size:100000, strategy:'Trend Follow',   notes:'New year trend continuation', pnl:550,   rr:1.38 },
  { id:17, date:'2026-01-09', asset:'GOLD',    direction:'LONG',  entry:2635.0, exit:2670.0, stopLoss:2615.0, takeProfit:2690.0, size:2,      strategy:'Momentum',       notes:'Geopolitical safe haven buying', pnl:70,    rr:1.75 },
  { id:18, date:'2026-01-14', asset:'GBP/USD', direction:'SHORT', entry:1.2180, exit:1.2110, stopLoss:1.2225, takeProfit:1.2070, size:50000,  strategy:'Breakout',       notes:'Break of multi-week low', pnl:350,   rr:1.56 },
  { id:19, date:'2026-01-19', asset:'NAS100',  direction:'LONG',  entry:21850,  exit:22140,  stopLoss:21700,  takeProfit:22300,  size:1,      strategy:'Momentum',       notes:'Earnings momentum trade', pnl:290,   rr:1.93 },
  { id:20, date:'2026-01-22', asset:'BTC/USD', direction:'LONG',  entry:102500, exit:100200, stopLoss:101000, takeProfit:107000, size:0.2,    strategy:'Mean Reversion', notes:'Support test failed', pnl:-460,  rr:-1.53 },
  { id:21, date:'2026-01-27', asset:'OIL',     direction:'LONG',  entry:73.80,  exit:76.40,  stopLoss:72.50,  takeProfit:77.50,  size:10,     strategy:'Trend Follow',   notes:'Supply cut speculation', pnl:260,   rr:2.00 },
  { id:22, date:'2026-02-03', asset:'EUR/USD', direction:'LONG',  entry:1.0420, exit:1.0505, stopLoss:1.0380, takeProfit:1.0540, size:100000, strategy:'Mean Reversion', notes:'Extreme oversold bounce', pnl:850,   rr:2.13 },
  { id:23, date:'2026-02-07', asset:'GOLD',    direction:'LONG',  entry:2680.0, exit:2720.0, stopLoss:2660.0, takeProfit:2740.0, size:2,      strategy:'Trend Follow',   notes:'All-time high breakout zone', pnl:80,    rr:2.00 },
  { id:24, date:'2026-02-12', asset:'GBP/USD', direction:'LONG',  entry:1.2350, exit:1.2290, stopLoss:1.2320, takeProfit:1.2440, size:50000,  strategy:'Breakout',       notes:'False breakout, reversed', pnl:-300,  rr:-2.00 },
  { id:25, date:'2026-02-18', asset:'NAS100',  direction:'SHORT', entry:22800,  exit:22580,  stopLoss:22920,  takeProfit:22400,  size:1,      strategy:'Mean Reversion', notes:'Overextended, clean short entry', pnl:220,   rr:1.83 },
]

const INITIAL_ACCOUNTS = [
  { id:1, name:'Apex Trader $50K', broker:'Apex Trader Funding', capital:50000, currentBalance:51875, dailyLossLimit:2,    maxDrawdown:5,     riskPerTrade:1,    profitTarget:8,     isPercent:true  },
  { id:2, name:'FTMO $100K',       broker:'FTMO',                capital:100000,currentBalance:103240,dailyLossLimit:5000, maxDrawdown:10000, riskPerTrade:2000, profitTarget:10000, isPercent:false },
]

// ============================================================
// RISK ENGINE (frontend copy)
// ============================================================
const riskEngine = {
  limits(acc) {
    const cap = acc.capital, bal = acc.currentBalance ?? acc.capital
    return acc.isPercent ? {
      dailyLoss: cap * acc.dailyLossLimit / 100,
      maxDd:     cap * acc.maxDrawdown    / 100,
      rpt:       bal * acc.riskPerTrade   / 100,
      target:    cap * acc.profitTarget   / 100,
    } : {
      dailyLoss: acc.dailyLossLimit,
      maxDd:     acc.maxDrawdown,
      rpt:       acc.riskPerTrade,
      target:    acc.profitTarget,
    }
  },
  state(acc, trades) {
    const lim = this.limits(acc)
    const today = new Date().toISOString().slice(0,10)
    const todayLoss = Math.abs(trades.filter(t => t.date === today && t.pnl < 0).reduce((s,t)=>s+t.pnl,0))
    const drawdown  = Math.max(0, acc.capital - (acc.currentBalance ?? acc.capital))
    const profit    = Math.max(0, (acc.currentBalance ?? acc.capital) - acc.capital)
    return {
      lim, todayLoss, drawdown, profit,
      dlPct: lim.dailyLoss > 0 ? Math.min(100, todayLoss / lim.dailyLoss * 100) : 0,
      ddPct: lim.maxDd     > 0 ? Math.min(100, drawdown  / lim.maxDd     * 100) : 0,
      ptPct: lim.target    > 0 ? Math.min(100, profit    / lim.target    * 100) : 0,
    }
  },
  validateTrade(trade, acc, trades) {
    const s   = this.state(acc, trades)
    const lim = s.lim
    const violations=[], warnings=[]
    if (s.drawdown >= lim.maxDd && lim.maxDd > 0)
      violations.push('Max drawdown reached — account BREACHED. Stop trading.')
    if (s.todayLoss >= lim.dailyLoss && lim.dailyLoss > 0)
      violations.push('Daily loss limit reached — STOP for today.')
    if (trade.stopLoss && trade.size) {
      const tRisk = Math.abs(+trade.entry - +trade.stopLoss) * +trade.size
      if (tRisk > lim.rpt) warnings.push(`Trade risk $${tRisk.toFixed(0)} > allowed $${lim.rpt.toFixed(0)}`)
    }
    if (s.dlPct >= 75 && s.dlPct < 100)
      warnings.push(`Daily loss at ${s.dlPct.toFixed(0)}% of limit.`)
    if (s.ddPct >= 75 && s.ddPct < 100)
      warnings.push(`Drawdown at ${s.ddPct.toFixed(0)}% of limit.`)
    return { violations, warnings }
  }
}

// ============================================================
// ANALYTICS ENGINE
// ============================================================
function calcAnalytics(trades, startBal = 50000) {
  const wins   = trades.filter(t=>t.pnl>0)
  const losses = trades.filter(t=>t.pnl<0)
  const gProfit = wins.reduce((s,t)=>s+t.pnl,0)
  const gLoss   = Math.abs(losses.reduce((s,t)=>s+t.pnl,0))

  // Equity curve
  let bal = startBal
  const equity = [{ date:'Start', balance:startBal }]
  ;[...trades].sort((a,b)=>a.date.localeCompare(b.date)).forEach(t=>{
    bal += t.pnl
    equity.push({ date:t.date.slice(5), balance:Math.round(bal), pnl:t.pnl })
  })

  // Monthly PnL
  const mMap = {}
  trades.forEach(t=>{
    const m = t.date.slice(0,7)
    if (!mMap[m]) mMap[m]={pnl:0,wins:0,total:0}
    mMap[m].pnl+=t.pnl; mMap[m].total++
    if(t.pnl>0) mMap[m].wins++
  })
  const monthly = Object.entries(mMap).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>({
    month: new Date(k+'-01').toLocaleDateString('en-US',{month:'short',year:'2-digit'}),
    pnl: Math.round(v.pnl), trades:v.total, winRate:Math.round(v.wins/v.total*100)
  }))

  // Strategy performance
  const sMap = {}
  trades.forEach(t=>{
    if(!sMap[t.strategy]) sMap[t.strategy]={pnl:0,wins:0,total:0}
    sMap[t.strategy].pnl+=t.pnl; sMap[t.strategy].total++
    if(t.pnl>0) sMap[t.strategy].wins++
  })
  const strategies = Object.entries(sMap).map(([k,v])=>({
    name:k, pnl:Math.round(v.pnl), trades:v.total,
    winRate:Math.round(v.wins/v.total*100)
  })).sort((a,b)=>b.pnl-a.pnl)

  // Asset performance
  const aMap = {}
  trades.forEach(t=>{
    if(!aMap[t.asset]) aMap[t.asset]={pnl:0,wins:0,total:0}
    aMap[t.asset].pnl+=t.pnl; aMap[t.asset].total++
    if(t.pnl>0) aMap[t.asset].wins++
  })
  const assets = Object.entries(aMap).map(([k,v])=>({
    name:k, pnl:Math.round(v.pnl), trades:v.total,
    winRate:Math.round(v.wins/v.total*100)
  })).sort((a,b)=>b.pnl-a.pnl)

  return {
    totalTrades: trades.length, wins:wins.length, losses:losses.length,
    winRate: trades.length ? Math.round(wins.length/trades.length*100) : 0,
    profitFactor: gLoss>0 ? (gProfit/gLoss).toFixed(2) : '∞',
    netPnl: Math.round(gProfit - gLoss),
    bestTrade: trades.length ? Math.max(...trades.map(t=>t.pnl)) : 0,
    worstTrade: trades.length ? Math.min(...trades.map(t=>t.pnl)) : 0,
    avgWin:  wins.length   ? Math.round(gProfit/wins.length)   : 0,
    avgLoss: losses.length ? Math.round(gLoss/losses.length)   : 0,
    equity, monthly, strategies, assets
  }
}

// ============================================================
// FORMAT HELPERS
// ============================================================
const fmt = {
  $:   (n) => '$' + Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),
  p$:  (n) => (n>=0?'+':'-') + fmt.$(n),
  pct: (n) => (n>=0?'+':'')+n.toFixed(1)+'%',
  rr:  (n) => n!=null ? (n>=0?'+':'')+n.toFixed(2)+'R' : '-',
  date:(d) => new Date(d+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}),
  num: (n) => n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),
}

// ============================================================
// THEME HELPER
// ============================================================
const T = (dark) => ({
  bg:     dark ? 'bg-slate-950'   : 'bg-slate-50',
  card:   dark ? 'bg-slate-900 border border-slate-800' : 'bg-white border border-slate-200',
  sidebar:dark ? 'bg-slate-900 border-r border-slate-800' : 'bg-white border-r border-slate-200',
  topbar: dark ? 'bg-slate-900/80 border-b border-slate-800 backdrop-blur' : 'bg-white/80 border-b border-slate-200 backdrop-blur',
  input:  dark ? 'bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:border-sky-500' : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:border-sky-500',
  select: dark ? 'bg-slate-800 border border-slate-700 text-slate-100' : 'bg-slate-50 border border-slate-300 text-slate-900',
  modal:  dark ? 'bg-slate-900 border border-slate-700' : 'bg-white border border-slate-200',
  text:   dark ? 'text-slate-100'  : 'text-slate-900',
  sub:    dark ? 'text-slate-400'  : 'text-slate-500',
  muted:  dark ? 'text-slate-600'  : 'text-slate-400',
  hover:  dark ? 'hover:bg-slate-800' : 'hover:bg-slate-50',
  active: dark ? 'bg-slate-800 text-sky-400' : 'bg-sky-50 text-sky-600',
  pos:    dark ? 'text-emerald-400' : 'text-emerald-600',
  neg:    dark ? 'text-red-400'     : 'text-red-500',
  warn:   dark ? 'text-amber-400'   : 'text-amber-600',
  acc:    dark ? 'text-sky-400'     : 'text-sky-600',
  badge:  {
    WIN:   dark ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    LOSS:  dark ? 'bg-red-950 text-red-400 border border-red-900'             : 'bg-red-50 text-red-600 border border-red-200',
    LONG:  dark ? 'bg-sky-950 text-sky-400 border border-sky-900'             : 'bg-sky-50 text-sky-700 border border-sky-200',
    SHORT: dark ? 'bg-orange-950 text-orange-400 border border-orange-900'    : 'bg-orange-50 text-orange-700 border border-orange-200',
  },
  chart: {
    grid:  dark ? '#1E293B' : '#F1F5F9',
    tick:  dark ? '#475569' : '#94A3B8',
    pos:   '#34D399', neg:'#F87171', acc:'#38BDF8', purple:'#A78BFA'
  }
})

// ============================================================
// UI PRIMITIVES
// ============================================================
function Card({children, className='', dark}) {
  const th = T(dark)
  return <div className={`${th.card} rounded-xl p-5 card-glow ${className}`}>{children}</div>
}

function MetricCard({label, value, sub, icon:Icon, iconColor, trend, dark}) {
  const th = T(dark)
  const isPos = trend > 0, isNeg = trend < 0
  return (
    <Card dark={dark} className="flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <span className={`text-xs font-figtree font-medium uppercase tracking-widest ${th.muted}`}>{label}</span>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconColor}`}>
          <Icon size={15} />
        </div>
      </div>
      <div>
        <div className={`text-2xl font-syne font-bold ${th.text}`}>{value}</div>
        {sub && <div className={`text-xs mt-1 font-figtree ${th.sub}`}>{sub}</div>}
      </div>
      {trend !== undefined && (
        <div className={`flex items-center gap-1 text-xs font-figtree font-medium
          ${isPos ? th.pos : isNeg ? th.neg : th.muted}`}>
          {isPos ? <ArrowUpRight size={13}/> : isNeg ? <ArrowDownRight size={13}/> : null}
          {trend !== 0 ? fmt.p$(trend) : '—'}
        </div>
      )}
    </Card>
  )
}

function ProgressGauge({label, current, limit, pct, colorClass, dark}) {
  const th = T(dark)
  const color = pct >= 90 ? 'bg-red-500' : pct >= 60 ? 'bg-amber-400' : colorClass
  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <span className={`text-xs font-figtree font-medium ${th.sub}`}>{label}</span>
        <span className={`text-xs font-mono-n font-medium ${pct>=90?th.neg:pct>=60?th.warn:th.pos}`}>
          {pct.toFixed(1)}%
        </span>
      </div>
      <div className={`w-full h-2 rounded-full ${dark?'bg-slate-800':'bg-slate-100'}`}>
        <div
          className={`h-2 rounded-full progress-bar-inner ${color}`}
          style={{width:`${Math.min(100,pct)}%`}}
        />
      </div>
      <div className={`flex justify-between mt-1.5 text-xs font-mono-n ${th.muted}`}>
        <span>{fmt.$(current)}</span>
        <span>/ {fmt.$(limit)}</span>
      </div>
    </div>
  )
}

function CustomTooltip({active, payload, dark}) {
  const th = T(dark)
  if (!active || !payload?.length) return null
  return (
    <div className={`${th.modal} rounded-lg px-3 py-2 text-xs font-figtree shadow-xl`}>
      {payload.map((p,i) => (
        <div key={i} className="flex gap-2 items-center">
          <span className={th.sub}>{p.name}:</span>
          <span className={`font-medium ${p.value>=0?th.pos:th.neg}`}>
            {typeof p.value === 'number' ? fmt.p$(p.value) : p.value}
          </span>
        </div>
      ))}
    </div>
  )
}

function BalTooltip({active, payload, dark}) {
  const th = T(dark)
  if (!active || !payload?.length) return null
  const v = payload[0]?.value
  return (
    <div className={`${th.modal} rounded-lg px-3 py-2 text-xs font-figtree shadow-xl`}>
      <div className={th.sub}>{payload[0]?.payload?.date}</div>
      <div className={`font-medium ${th.acc}`}>{fmt.$(v)}</div>
    </div>
  )
}

// ============================================================
// SIDEBAR
// ============================================================
const NAV = [
  { id:'dashboard',  label:'Dashboard',     icon:LayoutDashboard },
  { id:'journal',    label:'Trade Journal',  icon:BookOpen },
  { id:'risk',       label:'Risk Dashboard', icon:Shield },
  { id:'calculator', label:'Position Calc',  icon:Calculator },
  { id:'accounts',   label:'Accounts',       icon:Layers },
]

function Sidebar({tab, setTab, dark}) {
  const th = T(dark)
  return (
    <div className={`${th.sidebar} w-56 flex-shrink-0 flex flex-col h-screen sticky top-0`}>
      {/* Logo */}
      <div className={`px-5 py-5 border-b ${dark?'border-slate-800':'border-slate-200'}`}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-sky-500 rounded-lg flex items-center justify-center">
            <Zap size={16} className="text-white" />
          </div>
          <span className={`font-syne font-bold text-lg ${th.text}`}>TradeMind</span>
        </div>
        <p className={`text-xs mt-0.5 font-figtree ${th.muted}`}>Trading Analytics</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 flex flex-col gap-0.5 overflow-y-auto">
        {NAV.map(n => (
          <button
            key={n.id}
            onClick={() => setTab(n.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-figtree font-medium
              transition-all duration-150 text-left
              ${tab===n.id ? th.active : `${th.sub} ${th.hover}`}`}
          >
            <n.icon size={16} />
            {n.label}
          </button>
        ))}
      </nav>

      {/* User */}
      <div className={`p-3 border-t ${dark?'border-slate-800':'border-slate-200'}`}>
        <div className={`flex items-center gap-3 px-3 py-2.5 rounded-lg ${th.hover} cursor-pointer`}>
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-400 to-violet-500 flex items-center justify-center">
            <span className="text-white text-xs font-bold">JD</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-figtree font-semibold truncate ${th.text}`}>John Doe</p>
            <p className={`text-xs font-figtree truncate ${th.muted}`}>Pro Plan</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// TOP BAR
// ============================================================
function TopBar({tab, dark, setDark, accounts, selAccId, setSelAccId}) {
  const th = T(dark)
  const titles = { dashboard:'Dashboard', journal:'Trade Journal', risk:'Risk Dashboard',
                   calculator:'Position Calculator', accounts:'Funded Accounts' }
  return (
    <div className={`${th.topbar} sticky top-0 z-30 px-6 py-3 flex items-center justify-between`}>
      <div>
        <h1 className={`font-syne font-bold text-base ${th.text}`}>{titles[tab]}</h1>
        <p className={`text-xs font-figtree ${th.muted}`}>
          {new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {/* Account selector */}
        <select
          value={selAccId}
          onChange={e=>setSelAccId(+e.target.value)}
          className={`text-xs font-figtree rounded-lg px-3 py-2 outline-none cursor-pointer ${th.select}`}
        >
          {accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
        </select>

        {/* Dark mode */}
        <button
          onClick={()=>setDark(!dark)}
          className={`w-8 h-8 rounded-lg flex items-center justify-center ${th.hover} ${th.sub} transition-all`}
        >
          {dark ? <Sun size={15}/> : <Moon size={15}/>}
        </button>

        {/* Notifications */}
        <button className={`w-8 h-8 rounded-lg flex items-center justify-center ${th.hover} ${th.sub} relative`}>
          <Bell size={15}/>
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full"/>
        </button>
      </div>
    </div>
  )
}

// ============================================================
// DASHBOARD PAGE
// ============================================================
function DashboardPage({trades, account, dark}) {
  const th = T(dark)
  const a  = calcAnalytics(trades, account.capital)

  return (
    <div className="p-6 space-y-6">
      {/* Metric cards row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard dark={dark} label="Net P&L"      value={fmt.p$(a.netPnl)}   sub={`${a.totalTrades} trades`}       icon={DollarSign}  iconColor="bg-sky-500/20 text-sky-400"      trend={a.netPnl} />
        <MetricCard dark={dark} label="Win Rate"     value={a.winRate+'%'}       sub={`${a.wins}W / ${a.losses}L`}     icon={Target}      iconColor="bg-emerald-500/20 text-emerald-400" />
        <MetricCard dark={dark} label="Profit Factor"value={a.profitFactor+'×'} sub={`Avg win ${fmt.$(a.avgWin)}`}    icon={TrendingUp}  iconColor="bg-violet-500/20 text-violet-400" />
        <MetricCard dark={dark} label="Total Trades" value={a.totalTrades}       sub="All time"                        icon={Activity}    iconColor="bg-amber-500/20 text-amber-400" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <MetricCard dark={dark} label="Best Trade"  value={fmt.p$(a.bestTrade)}  sub="Single trade" icon={ArrowUpRight}   iconColor="bg-emerald-500/20 text-emerald-400" trend={a.bestTrade} />
        <MetricCard dark={dark} label="Worst Trade" value={fmt.p$(a.worstTrade)} sub="Single trade" icon={ArrowDownRight} iconColor="bg-red-500/20 text-red-400"         trend={a.worstTrade} />
      </div>

      {/* Equity Curve */}
      <Card dark={dark}>
        <h3 className={`font-syne font-semibold text-sm mb-4 ${th.text}`}>Equity Curve</h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={a.equity} margin={{top:4,right:4,left:0,bottom:0}}>
            <defs>
              <linearGradient id="ecGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#38BDF8" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#38BDF8" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={th.chart.grid} />
            <XAxis dataKey="date" tick={{fontSize:10,fill:th.chart.tick}} tickLine={false} axisLine={false} interval={3}/>
            <YAxis tick={{fontSize:10,fill:th.chart.tick}} tickLine={false} axisLine={false}
              tickFormatter={v=>'$'+v.toLocaleString()} width={65}/>
            <Tooltip content={<BalTooltip dark={dark}/>} />
            <Area type="monotone" dataKey="balance" name="Balance" stroke="#38BDF8"
              strokeWidth={2} fill="url(#ecGrad)" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      {/* Monthly PnL + Strategy side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card dark={dark}>
          <h3 className={`font-syne font-semibold text-sm mb-4 ${th.text}`}>Monthly P&L</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={a.monthly} margin={{top:4,right:4,left:0,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke={th.chart.grid} />
              <XAxis dataKey="month" tick={{fontSize:10,fill:th.chart.tick}} tickLine={false} axisLine={false}/>
              <YAxis tick={{fontSize:10,fill:th.chart.tick}} tickLine={false} axisLine={false}
                tickFormatter={v=>'$'+v} width={50}/>
              <Tooltip content={<CustomTooltip dark={dark}/>} />
              <ReferenceLine y={0} stroke={dark?'#334155':'#CBD5E1'} />
              <Bar dataKey="pnl" name="PnL" radius={[4,4,0,0]}>
                {a.monthly.map((e,i)=><Cell key={i} fill={e.pnl>=0?th.chart.pos:th.chart.neg}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card dark={dark}>
          <h3 className={`font-syne font-semibold text-sm mb-4 ${th.text}`}>Strategy Performance</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={a.strategies} layout="vertical" margin={{top:4,right:8,left:0,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke={th.chart.grid} horizontal={false}/>
              <XAxis type="number" tick={{fontSize:10,fill:th.chart.tick}} tickLine={false} axisLine={false}
                tickFormatter={v=>'$'+v}/>
              <YAxis type="category" dataKey="name" tick={{fontSize:10,fill:th.chart.tick}}
                tickLine={false} axisLine={false} width={90}/>
              <Tooltip content={<CustomTooltip dark={dark}/>} />
              <Bar dataKey="pnl" name="PnL" radius={[0,4,4,0]}>
                {a.strategies.map((e,i)=><Cell key={i} fill={e.pnl>=0?th.chart.pos:th.chart.neg}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Asset Performance */}
      <Card dark={dark}>
        <h3 className={`font-syne font-semibold text-sm mb-4 ${th.text}`}>Asset Performance</h3>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={a.assets} margin={{top:4,right:4,left:0,bottom:0}}>
            <CartesianGrid strokeDasharray="3 3" stroke={th.chart.grid}/>
            <XAxis dataKey="name" tick={{fontSize:10,fill:th.chart.tick}} tickLine={false} axisLine={false}/>
            <YAxis tick={{fontSize:10,fill:th.chart.tick}} tickLine={false} axisLine={false}
              tickFormatter={v=>'$'+v} width={50}/>
            <Tooltip content={<CustomTooltip dark={dark}/>} />
            <ReferenceLine y={0} stroke={dark?'#334155':'#CBD5E1'}/>
            <Bar dataKey="pnl" name="PnL" radius={[4,4,0,0]}>
              {a.assets.map((e,i)=><Cell key={i} fill={e.pnl>=0?th.chart.pos:th.chart.neg}/>)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  )
}

// ============================================================
// TRADE MODAL (Add / Edit)
// ============================================================
const STRATEGIES = ['Trend Follow','Mean Reversion','Breakout','Momentum','Scalp','Price Action','News Trade']
const ASSETS      = ['EUR/USD','GBP/USD','USD/JPY','AUD/USD','NAS100','SPX500','GOLD','OIL','BTC/USD','ETH/USD']
const emptyTrade  = () => ({
  date:new Date().toISOString().slice(0,10), asset:'EUR/USD', direction:'LONG',
  entry:'', exit:'', stopLoss:'', takeProfit:'', size:'', strategy:'Trend Follow', notes:''
})

function TradeModal({trade, account, allTrades, onSave, onClose, dark}) {
  const th = T(dark)
  const [form, setForm] = useState(trade ? {...trade} : emptyTrade())

  const pnl = useMemo(() => {
    const e=+form.entry, x=+form.exit, s=+form.size
    if(!e||!x||!s) return null
    return form.direction==='LONG' ? (x-e)*s : (e-x)*s
  }, [form.entry, form.exit, form.size, form.direction])

  const rr = useMemo(() => {
    const e=+form.entry, sl=+form.stopLoss, x=+form.exit
    if(!e||!sl) return null
    const risk=Math.abs(e-sl)
    if(!risk) return null
    const move = x ? (form.direction==='LONG'?x-e:e-x) : (form.takeProfit?(form.direction==='LONG'?+form.takeProfit-e:e-+form.takeProfit):null)
    return move!=null ? move/risk : null
  }, [form])

  const { violations, warnings } = useMemo(() =>
    account ? riskEngine.validateTrade(form, account, allTrades) : {violations:[],warnings:[]}
  , [form, account, allTrades])

  const upd = (k,v) => setForm(p=>({...p,[k]:v}))
  const inp = `w-full text-sm rounded-lg px-3 py-2 outline-none font-figtree font-mono-n ${th.input}`
  const sel = `w-full text-sm rounded-lg px-3 py-2 outline-none font-figtree ${th.select}`
  const lbl = `block text-xs font-figtree font-medium mb-1 ${th.sub}`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.7)'}}>
      <div className={`${th.modal} rounded-2xl w-full max-w-2xl max-h-screen overflow-y-auto shadow-2xl`}>
        {/* Header */}
        <div className={`flex items-center justify-between px-6 py-4 border-b ${dark?'border-slate-700':'border-slate-200'}`}>
          <h2 className={`font-syne font-bold text-base ${th.text}`}>{trade ? 'Edit Trade' : 'Add New Trade'}</h2>
          <button onClick={onClose} className={`${th.sub} ${th.hover} w-8 h-8 rounded-lg flex items-center justify-center`}>
            <X size={16}/>
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Violations */}
          {violations.map((v,i) => (
            <div key={i} className="flex items-start gap-2 bg-red-950 border border-red-800 text-red-400 rounded-lg px-4 py-3 text-xs font-figtree">
              <AlertCircle size={14} className="flex-shrink-0 mt-0.5"/>
              <span>{v}</span>
            </div>
          ))}
          {warnings.map((w,i) => (
            <div key={i} className="flex items-start gap-2 bg-amber-950 border border-amber-800 text-amber-400 rounded-lg px-4 py-3 text-xs font-figtree">
              <AlertTriangle size={14} className="flex-shrink-0 mt-0.5"/>
              <span>{w}</span>
            </div>
          ))}

          {/* Row 1: Date / Asset / Direction */}
          <div className="grid grid-cols-3 gap-3">
            <div><label className={lbl}>Date</label>
              <input type="date" value={form.date} onChange={e=>upd('date',e.target.value)} className={inp}/></div>
            <div><label className={lbl}>Asset</label>
              <select value={form.asset} onChange={e=>upd('asset',e.target.value)} className={sel}>
                {ASSETS.map(a=><option key={a}>{a}</option>)}</select></div>
            <div><label className={lbl}>Direction</label>
              <select value={form.direction} onChange={e=>upd('direction',e.target.value)} className={sel}>
                <option value="LONG">LONG ↑</option>
                <option value="SHORT">SHORT ↓</option>
              </select></div>
          </div>

          {/* Row 2: Prices */}
          <div className="grid grid-cols-4 gap-3">
            {[['entry','Entry Price'],['exit','Exit Price'],['stopLoss','Stop Loss'],['takeProfit','Take Profit']].map(([k,l])=>(
              <div key={k}><label className={lbl}>{l}</label>
                <input type="number" step="any" placeholder="0.0000" value={form[k]}
                  onChange={e=>upd(k,e.target.value)} className={inp}/></div>
            ))}
          </div>

          {/* Row 3: Size / Strategy */}
          <div className="grid grid-cols-2 gap-3">
            <div><label className={lbl}>Position Size</label>
              <input type="number" step="any" placeholder="Lots / Units" value={form.size}
                onChange={e=>upd('size',e.target.value)} className={inp}/></div>
            <div><label className={lbl}>Strategy</label>
              <select value={form.strategy} onChange={e=>upd('strategy',e.target.value)} className={sel}>
                {STRATEGIES.map(s=><option key={s}>{s}</option>)}</select></div>
          </div>

          {/* Notes */}
          <div><label className={lbl}>Notes</label>
            <textarea rows={2} placeholder="Trade rationale, confluences, lessons..."
              value={form.notes} onChange={e=>upd('notes',e.target.value)}
              className={`${inp} resize-none`}/></div>

          {/* Auto-calc preview */}
          {(pnl !== null || rr !== null) && (
            <div className={`rounded-xl px-4 py-3 flex gap-6 ${dark?'bg-slate-800':'bg-slate-100'}`}>
              {pnl!==null && <div>
                <div className={`text-xs font-figtree ${th.muted}`}>Calculated P&L</div>
                <div className={`text-lg font-syne font-bold ${pnl>=0?th.pos:th.neg}`}>{fmt.p$(pnl)}</div>
              </div>}
              {rr!==null && <div>
                <div className={`text-xs font-figtree ${th.muted}`}>Risk/Reward</div>
                <div className={`text-lg font-syne font-bold ${rr>=0?th.pos:th.neg}`}>{fmt.rr(rr)}</div>
              </div>}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`flex gap-3 px-6 py-4 border-t ${dark?'border-slate-700':'border-slate-200'}`}>
          <button onClick={onClose}
            className={`flex-1 py-2 rounded-xl text-sm font-figtree font-medium border ${dark?'border-slate-700 text-slate-400 hover:bg-slate-800':'border-slate-300 text-slate-600 hover:bg-slate-50'} transition-all`}>
            Cancel
          </button>
          <button
            onClick={() => {
              if (violations.length > 0) return
              const savedPnl  = pnl  ?? form.pnl  ?? 0
              const savedRr   = rr   ?? form.rr   ?? null
              const status    = savedPnl > 0 ? 'WIN' : savedPnl < 0 ? 'LOSS' : 'OPEN'
              onSave({ ...form, pnl:Math.round(savedPnl*100)/100, rr:savedRr, status,
                       id: form.id ?? Date.now() })
            }}
            disabled={violations.length > 0}
            className={`flex-1 py-2 rounded-xl text-sm font-figtree font-medium
              ${violations.length > 0
                ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                : 'bg-sky-500 hover:bg-sky-400 text-white'} transition-all`}>
            {trade ? 'Update Trade' : 'Save Trade'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// JOURNAL PAGE
// ============================================================
function JournalPage({trades, accounts, account, onAdd, onEdit, onDelete, dark}) {
  const th = T(dark)
  const [search, setSearch]       = useState('')
  const [filterDir, setFilterDir] = useState('ALL')
  const [filterAsset, setFilterAsset] = useState('ALL')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing]     = useState(null)
  const [delId, setDelId]         = useState(null)

  const assets = ['ALL', ...Array.from(new Set(trades.map(t=>t.asset)))]

  const filtered = useMemo(() => trades
    .filter(t =>
      (filterDir==='ALL' || t.direction===filterDir) &&
      (filterAsset==='ALL' || t.asset===filterAsset) &&
      (!search || t.asset.toLowerCase().includes(search.toLowerCase()) ||
       t.notes.toLowerCase().includes(search.toLowerCase()) ||
       t.strategy.toLowerCase().includes(search.toLowerCase()))
    ).sort((a,b)=>b.date.localeCompare(a.date))
  , [trades, filterDir, filterAsset, search])

  const sel = `text-xs rounded-lg px-3 py-2 outline-none font-figtree ${th.select}`

  return (
    <div className="p-6 space-y-4">
      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className={`flex items-center gap-2 flex-1 min-w-48 px-3 py-2 rounded-lg ${dark?'bg-slate-800 border border-slate-700':'bg-white border border-slate-200'}`}>
          <Search size={14} className={th.muted}/>
          <input className={`flex-1 bg-transparent text-sm font-figtree outline-none ${th.text} placeholder-slate-500`}
            placeholder="Search trades…" value={search} onChange={e=>setSearch(e.target.value)}/>
        </div>
        <select value={filterDir} onChange={e=>setFilterDir(e.target.value)} className={sel}>
          <option value="ALL">All Directions</option>
          <option value="LONG">Long ↑</option>
          <option value="SHORT">Short ↓</option>
        </select>
        <select value={filterAsset} onChange={e=>setFilterAsset(e.target.value)} className={sel}>
          {assets.map(a=><option key={a} value={a}>{a==='ALL'?'All Assets':a}</option>)}
        </select>
        <button onClick={()=>{setEditing(null);setShowModal(true)}}
          className="flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-white text-sm font-figtree font-medium px-4 py-2 rounded-lg transition-all">
          <Plus size={14}/> Add Trade
        </button>
      </div>

      {/* Summary bar */}
      <div className={`${dark?'bg-slate-800/50':'bg-slate-100'} rounded-xl px-5 py-3 flex gap-8 flex-wrap`}>
        {[
          ['Showing', `${filtered.length} trades`],
          ['Total P&L', fmt.p$(filtered.reduce((s,t)=>s+t.pnl,0))],
          ['Win Rate', Math.round(filtered.filter(t=>t.pnl>0).length/Math.max(filtered.length,1)*100)+'%'],
        ].map(([l,v])=>(
          <div key={l}>
            <div className={`text-xs font-figtree ${th.muted}`}>{l}</div>
            <div className={`text-sm font-syne font-bold ${th.text}`}>{v}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      <Card dark={dark} className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={`text-xs font-figtree font-medium ${th.muted} border-b ${dark?'border-slate-800':'border-slate-100'}`}>
                {['Date','Asset','Dir','Entry','Exit','SL/TP','Size','P&L','R:R','Strategy',''].map(h=>(
                  <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(t => (
                <tr key={t.id} className={`hover-row border-b ${dark?'border-slate-800/60':'border-slate-100'} text-sm`}>
                  <td className={`px-4 py-3 font-mono-n text-xs ${th.sub} whitespace-nowrap`}>{t.date}</td>
                  <td className={`px-4 py-3 font-figtree font-semibold ${th.text}`}>{t.asset}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-figtree font-medium px-2 py-0.5 rounded-full ${th.badge[t.direction]}`}>
                      {t.direction}
                    </span>
                  </td>
                  <td className={`px-4 py-3 font-mono-n text-xs ${th.sub}`}>{fmt.num(t.entry)}</td>
                  <td className={`px-4 py-3 font-mono-n text-xs ${th.sub}`}>{t.exit ? fmt.num(t.exit) : '—'}</td>
                  <td className={`px-4 py-3 font-mono-n text-xs ${th.muted}`}>
                    {t.stopLoss ? fmt.num(t.stopLoss) : '—'} / {t.takeProfit ? fmt.num(t.takeProfit) : '—'}
                  </td>
                  <td className={`px-4 py-3 font-mono-n text-xs ${th.sub}`}>{t.size}</td>
                  <td className={`px-4 py-3 font-mono-n text-sm font-semibold ${t.pnl>=0?th.pos:th.neg}`}>
                    {fmt.p$(t.pnl)}
                  </td>
                  <td className={`px-4 py-3 font-mono-n text-xs font-medium ${t.rr>=0?th.pos:th.neg}`}>
                    {fmt.rr(t.rr)}
                  </td>
                  <td className={`px-4 py-3 text-xs font-figtree ${th.sub}`}>{t.strategy}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={()=>{setEditing(t);setShowModal(true)}}
                        className={`w-7 h-7 rounded-lg flex items-center justify-center ${th.hover} ${th.muted} transition-all`}>
                        <Edit2 size={12}/>
                      </button>
                      <button onClick={()=>setDelId(t.id)}
                        className={`w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-950 ${th.muted} hover:text-red-400 transition-all`}>
                        <Trash2 size={12}/>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={11} className={`px-4 py-12 text-center text-sm font-figtree ${th.muted}`}>
                  No trades match your filters.
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modals */}
      {showModal && (
        <TradeModal dark={dark} trade={editing} account={account} allTrades={trades}
          onClose={()=>{setShowModal(false);setEditing(null)}}
          onSave={t=>{editing ? onEdit(t) : onAdd(t); setShowModal(false); setEditing(null)}} />
      )}
      {delId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.7)'}}>
          <div className={`${th.modal} rounded-2xl p-6 w-full max-w-sm text-center`}>
            <div className="w-12 h-12 bg-red-950 rounded-xl flex items-center justify-center mx-auto mb-4">
              <Trash2 size={22} className="text-red-400"/>
            </div>
            <h3 className={`font-syne font-bold text-base mb-1 ${th.text}`}>Delete Trade?</h3>
            <p className={`text-sm font-figtree mb-5 ${th.sub}`}>This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={()=>setDelId(null)}
                className={`flex-1 py-2 rounded-xl text-sm font-figtree font-medium border ${dark?'border-slate-700 text-slate-400':'border-slate-300 text-slate-600'}`}>
                Cancel
              </button>
              <button onClick={()=>{onDelete(delId);setDelId(null)}}
                className="flex-1 py-2 rounded-xl text-sm font-figtree font-medium bg-red-600 hover:bg-red-500 text-white transition-all">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================
// RISK DASHBOARD PAGE
// ============================================================
function RiskPage({trades, account, dark}) {
  const th = T(dark)
  const s  = useMemo(() => riskEngine.state(account, trades), [account, trades])
  const lim = s.lim

  const alerts = []
  if (s.ddPct >= 100) alerts.push({type:'critical', msg:'Max drawdown breached — account is BLOWN.'})
  if (s.dlPct >= 100) alerts.push({type:'critical', msg:'Daily loss limit hit — stop trading today.'})
  if (s.ddPct >= 75 && s.ddPct < 100) alerts.push({type:'warn', msg:`Drawdown at ${s.ddPct.toFixed(1)}% — exercise caution.`})
  if (s.dlPct >= 75 && s.dlPct < 100) alerts.push({type:'warn', msg:`Daily loss at ${s.dlPct.toFixed(1)}% — be careful.`})
  if (alerts.length === 0) alerts.push({type:'ok', msg:'All risk parameters within safe limits.'})

  return (
    <div className="p-6 space-y-6">
      {/* Alerts */}
      <div className="space-y-2">
        {alerts.map((a,i) => (
          <div key={i} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-figtree
            ${a.type==='critical' ? 'bg-red-950 border border-red-800 text-red-400'
            : a.type==='warn'     ? 'bg-amber-950 border border-amber-800 text-amber-400'
            : `${dark?'bg-emerald-950 border border-emerald-800 text-emerald-400':'bg-emerald-50 border border-emerald-200 text-emerald-700'}`}`}>
            {a.type==='critical' ? <AlertCircle size={16}/> : a.type==='warn' ? <AlertTriangle size={16}/> : <Check size={16}/>}
            {a.msg}
          </div>
        ))}
      </div>

      {/* Account info */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard dark={dark} label="Account Balance" value={fmt.$(account.currentBalance)}
          sub={account.name} icon={DollarSign} iconColor="bg-sky-500/20 text-sky-400"
          trend={account.currentBalance - account.capital}/>
        <MetricCard dark={dark} label="Starting Capital" value={fmt.$(account.capital)}
          sub="Initial deposit" icon={Layers} iconColor="bg-violet-500/20 text-violet-400"/>
        <MetricCard dark={dark} label="Current Drawdown" value={fmt.$(s.drawdown)}
          sub={`${s.ddPct.toFixed(1)}% of limit`} icon={TrendingDown}
          iconColor={s.ddPct>=75?"bg-red-500/20 text-red-400":"bg-amber-500/20 text-amber-400"}
          trend={-s.drawdown}/>
        <MetricCard dark={dark} label="Current Profit" value={fmt.$(s.profit)}
          sub={`${s.ptPct.toFixed(1)}% to target`} icon={TrendingUp}
          iconColor="bg-emerald-500/20 text-emerald-400" trend={s.profit}/>
      </div>

      {/* Risk gauges */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card dark={dark}>
          <h3 className={`font-syne font-semibold text-sm mb-5 ${th.text}`}>Daily Risk Monitor</h3>
          <div className="space-y-5">
            <ProgressGauge dark={dark} label="Daily Loss Used"
              current={s.todayLoss} limit={lim.dailyLoss} pct={s.dlPct} colorClass="bg-emerald-500"/>
            <ProgressGauge dark={dark} label="Max Drawdown Used"
              current={s.drawdown} limit={lim.maxDd} pct={s.ddPct} colorClass="bg-sky-500"/>
          </div>
        </Card>

        <Card dark={dark}>
          <h3 className={`font-syne font-semibold text-sm mb-5 ${th.text}`}>Profit Target Progress</h3>
          <div className="space-y-5">
            <ProgressGauge dark={dark} label="Profit Target"
              current={s.profit} limit={lim.target} pct={s.ptPct} colorClass="bg-violet-500"/>
            <div className={`rounded-xl p-4 ${dark?'bg-slate-800':'bg-slate-50'}`}>
              <div className="grid grid-cols-2 gap-4 text-xs font-figtree">
                {[
                  ['Risk / Trade', fmt.$(lim.rpt)],
                  ['Daily Loss Limit', fmt.$(lim.dailyLoss)],
                  ['Max Drawdown', fmt.$(lim.maxDd)],
                  ['Remaining Daily', fmt.$(Math.max(0,lim.dailyLoss-s.todayLoss))],
                ].map(([l,v])=>(
                  <div key={l}>
                    <div className={th.muted}>{l}</div>
                    <div className={`font-mono-n font-medium mt-0.5 ${th.text}`}>{v}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent trades for this account */}
      <Card dark={dark}>
        <h3 className={`font-syne font-semibold text-sm mb-4 ${th.text}`}>Recent Trades</h3>
        <div className="space-y-2">
          {[...trades].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5).map(t => (
            <div key={t.id} className={`flex items-center justify-between px-4 py-3 rounded-xl text-xs font-figtree ${dark?'bg-slate-800':'bg-slate-50'}`}>
              <div className="flex items-center gap-3">
                <span className={`px-2 py-0.5 rounded-full text-xs ${th.badge[t.direction]}`}>{t.direction}</span>
                <span className={`font-semibold ${th.text}`}>{t.asset}</span>
                <span className={th.muted}>{t.date}</span>
              </div>
              <span className={`font-mono-n font-semibold text-sm ${t.pnl>=0?th.pos:th.neg}`}>
                {fmt.p$(t.pnl)}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

// ============================================================
// POSITION CALCULATOR PAGE
// ============================================================
function CalculatorPage({account, dark}) {
  const th  = T(dark)
  const [form, setForm] = useState({
    balance: String(account.currentBalance),
    riskPct: '1',
    entry:   '',
    stopLoss:'',
  })

  const calc = useMemo(() => {
    const bal  = +form.balance, rPct = +form.riskPct
    const ent  = +form.entry,   sl   = +form.stopLoss
    if (!bal||!rPct||!ent||!sl||!Math.abs(ent-sl)) return null
    const riskAmt  = bal * rPct / 100
    const priceDiff= Math.abs(ent - sl)
    const posSize  = riskAmt / priceDiff
    return { riskAmt, posSize, priceDiff, r2: riskAmt*2, r3: riskAmt*3 }
  }, [form])

  const inp = `w-full text-sm rounded-xl px-4 py-3 outline-none font-mono-n font-medium ${th.input}`
  const lbl = `block text-xs font-figtree font-medium mb-1.5 ${th.sub}`

  return (
    <div className="p-6">
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Inputs */}
        <Card dark={dark}>
          <h3 className={`font-syne font-semibold text-sm mb-5 ${th.text}`}>Calculator Inputs</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Account Balance ($)</label>
              <input type="number" step="any" value={form.balance} className={inp}
                onChange={e=>setForm(p=>({...p,balance:e.target.value}))}/>
            </div>
            <div>
              <label className={lbl}>Risk Per Trade (%)</label>
              <input type="number" step="0.1" min="0.1" max="5" value={form.riskPct} className={inp}
                onChange={e=>setForm(p=>({...p,riskPct:e.target.value}))}/>
            </div>
            <div>
              <label className={lbl}>Entry Price</label>
              <input type="number" step="any" placeholder="1.0850" value={form.entry} className={inp}
                onChange={e=>setForm(p=>({...p,entry:e.target.value}))}/>
            </div>
            <div>
              <label className={lbl}>Stop Loss Price</label>
              <input type="number" step="any" placeholder="1.0820" value={form.stopLoss} className={inp}
                onChange={e=>setForm(p=>({...p,stopLoss:e.target.value}))}/>
            </div>
          </div>
        </Card>

        {/* Results */}
        {calc ? (
          <Card dark={dark}>
            <h3 className={`font-syne font-semibold text-sm mb-5 ${th.text}`}>Live Calculation</h3>
            <div className="grid grid-cols-2 gap-4">
              {[
                ['Risk Amount ($)', fmt.$(calc.riskAmt), 'text-red-400'],
                ['Position Size',  calc.posSize.toFixed(4), th.acc],
                ['Price Diff',     calc.priceDiff.toFixed(5), th.sub],
                ['2R Reward ($)',  fmt.$(calc.r2), 'text-emerald-400'],
                ['3R Reward ($)',  fmt.$(calc.r3), 'text-emerald-400'],
                ['Risk %',         form.riskPct+'%', th.warn],
              ].map(([l,v,color])=>(
                <div key={l} className={`rounded-xl p-4 ${dark?'bg-slate-800':'bg-slate-100'}`}>
                  <div className={`text-xs font-figtree ${th.muted}`}>{l}</div>
                  <div className={`text-2xl font-syne font-bold mt-1 ${color}`}>{v}</div>
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <div className={`rounded-2xl border-2 border-dashed ${dark?'border-slate-800':'border-slate-200'} p-12 text-center`}>
            <Calculator size={32} className={`mx-auto mb-3 ${th.muted}`}/>
            <p className={`text-sm font-figtree ${th.muted}`}>Enter entry and stop loss to calculate position size</p>
          </div>
        )}

        {/* Account rule reference */}
        <Card dark={dark}>
          <h3 className={`font-syne font-semibold text-sm mb-3 ${th.text}`}>Account Rules — {account.name}</h3>
          <div className="grid grid-cols-2 gap-3 text-xs font-figtree">
            {[
              ['Max Risk / Trade', account.isPercent ? account.riskPerTrade+'%' : fmt.$(account.riskPerTrade)],
              ['Daily Loss Limit', account.isPercent ? account.dailyLossLimit+'%' : fmt.$(account.dailyLossLimit)],
              ['Max Drawdown',     account.isPercent ? account.maxDrawdown+'%'    : fmt.$(account.maxDrawdown)],
              ['Profit Target',    account.isPercent ? account.profitTarget+'%'   : fmt.$(account.profitTarget)],
            ].map(([l,v])=>(
              <div key={l} className={`flex justify-between px-3 py-2 rounded-lg ${dark?'bg-slate-800':'bg-slate-50'}`}>
                <span className={th.muted}>{l}</span>
                <span className={`font-mono-n font-medium ${th.text}`}>{v}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

// ============================================================
// ACCOUNTS PAGE
// ============================================================
function AccountModal({onSave, onClose, dark}) {
  const th = T(dark)
  const [form, setForm] = useState({
    name:'', broker:'', capital:'', dailyLossLimit:'2', maxDrawdown:'5',
    riskPerTrade:'1', profitTarget:'8', isPercent:true
  })
  const upd = (k,v) => setForm(p=>({...p,[k]:v}))
  const inp = `w-full text-sm rounded-lg px-3 py-2 outline-none font-figtree font-mono-n ${th.input}`
  const lbl = `block text-xs font-figtree font-medium mb-1 ${th.sub}`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.7)'}}>
      <div className={`${th.modal} rounded-2xl w-full max-w-lg shadow-2xl`}>
        <div className={`flex items-center justify-between px-6 py-4 border-b ${dark?'border-slate-700':'border-slate-200'}`}>
          <h2 className={`font-syne font-bold text-base ${th.text}`}>Add Funded Account</h2>
          <button onClick={onClose} className={`${th.sub} ${th.hover} w-8 h-8 rounded-lg flex items-center justify-center`}>
            <X size={16}/>
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className={lbl}>Account Name</label>
              <input placeholder="e.g. FTMO $100K Challenge" value={form.name}
                onChange={e=>upd('name',e.target.value)} className={inp}/>
            </div>
            <div>
              <label className={lbl}>Broker / Firm</label>
              <input placeholder="FTMO, Apex, MyFundedFx..." value={form.broker}
                onChange={e=>upd('broker',e.target.value)} className={inp}/>
            </div>
            <div>
              <label className={lbl}>Account Capital ($)</label>
              <input type="number" placeholder="100000" value={form.capital}
                onChange={e=>upd('capital',e.target.value)} className={inp}/>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className={`text-xs font-figtree ${th.sub}`}>Rule type:</span>
            <label className={`flex items-center gap-2 text-xs font-figtree cursor-pointer ${th.text}`}>
              <input type="radio" checked={form.isPercent} onChange={()=>upd('isPercent',true)} className="accent-sky-500"/>
              Percentage (%)
            </label>
            <label className={`flex items-center gap-2 text-xs font-figtree cursor-pointer ${th.text}`}>
              <input type="radio" checked={!form.isPercent} onChange={()=>upd('isPercent',false)} className="accent-sky-500"/>
              Fixed ($)
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              ['dailyLossLimit', 'Daily Loss Limit', form.isPercent?'2':'1000'],
              ['maxDrawdown',    'Max Drawdown',     form.isPercent?'5':'5000'],
              ['riskPerTrade',   'Risk Per Trade',   form.isPercent?'1':'500'],
              ['profitTarget',   'Profit Target',    form.isPercent?'8':'8000'],
            ].map(([k,l,ph])=>(
              <div key={k}>
                <label className={lbl}>{l} {form.isPercent?'(%)':'($)'}</label>
                <input type="number" step="any" placeholder={ph} value={form[k]}
                  onChange={e=>upd(k,e.target.value)} className={inp}/>
              </div>
            ))}
          </div>
        </div>
        <div className={`flex gap-3 px-6 py-4 border-t ${dark?'border-slate-700':'border-slate-200'}`}>
          <button onClick={onClose}
            className={`flex-1 py-2 rounded-xl text-sm font-figtree font-medium border ${dark?'border-slate-700 text-slate-400':'border-slate-300 text-slate-600'}`}>
            Cancel
          </button>
          <button
            onClick={() => {
              if (!form.name || !form.capital) return
              onSave({ ...form, id:Date.now(), capital:+form.capital, currentBalance:+form.capital,
                       dailyLossLimit:+form.dailyLossLimit, maxDrawdown:+form.maxDrawdown,
                       riskPerTrade:+form.riskPerTrade, profitTarget:+form.profitTarget })
            }}
            className="flex-1 py-2 rounded-xl text-sm font-figtree font-medium bg-sky-500 hover:bg-sky-400 text-white transition-all">
            Create Account
          </button>
        </div>
      </div>
    </div>
  )
}

function AccountsPage({accounts, onAdd, onDelete, dark}) {
  const th = T(dark)
  const [showModal, setShowModal] = useState(false)

  return (
    <div className="p-6 space-y-4">
      <div className="flex justify-end">
        <button onClick={()=>setShowModal(true)}
          className="flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-white text-sm font-figtree font-medium px-4 py-2 rounded-lg transition-all">
          <Plus size={14}/> Add Account
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {accounts.map(acc => {
          const lim = riskEngine.limits(acc)
          const profit = acc.currentBalance - acc.capital
          const ptPct  = Math.min(100, profit / lim.target * 100)
          return (
            <Card dark={dark} key={acc.id}>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className={`font-syne font-bold text-base ${th.text}`}>{acc.name}</h3>
                  <p className={`text-xs font-figtree mt-0.5 ${th.muted}`}>{acc.broker}</p>
                </div>
                <div className="flex items-center gap-1">
                  <span className={`text-xs font-figtree px-2 py-0.5 rounded-full ${
                    dark?'bg-emerald-950 text-emerald-400':'bg-emerald-50 text-emerald-700'}`}>
                    Active
                  </span>
                  <button onClick={()=>onDelete(acc.id)}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-950 ${th.muted} hover:text-red-400 ml-1 transition-all`}>
                    <Trash2 size={12}/>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4 text-xs font-figtree">
                {[
                  ['Capital',   fmt.$(acc.capital)],
                  ['Balance',   fmt.$(acc.currentBalance)],
                  ['P&L',       fmt.p$(profit)],
                  ['Mode',      acc.isPercent ? 'Percentage' : 'Fixed $'],
                ].map(([l,v])=>(
                  <div key={l} className={`p-3 rounded-xl ${dark?'bg-slate-800':'bg-slate-50'}`}>
                    <div className={th.muted}>{l}</div>
                    <div className={`font-mono-n font-semibold mt-0.5 ${profit<0&&l==='P&L'?th.neg:th.text}`}>{v}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <ProgressGauge dark={dark} label="Profit Target Progress"
                  current={profit} limit={lim.target} pct={Math.max(0,ptPct)} colorClass="bg-violet-500"/>
                <div className="grid grid-cols-3 gap-2 text-xs font-figtree">
                  {[
                    ['Daily Limit', acc.isPercent?acc.dailyLossLimit+'%':fmt.$(acc.dailyLossLimit)],
                    ['Max DD',      acc.isPercent?acc.maxDrawdown+'%':fmt.$(acc.maxDrawdown)],
                    ['R/Trade',     acc.isPercent?acc.riskPerTrade+'%':fmt.$(acc.riskPerTrade)],
                  ].map(([l,v])=>(
                    <div key={l} className={`text-center p-2 rounded-lg ${dark?'bg-slate-800':'bg-slate-50'}`}>
                      <div className={th.muted}>{l}</div>
                      <div className={`font-mono-n font-medium mt-0.5 ${th.text}`}>{v}</div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {showModal && <AccountModal dark={dark}
        onClose={()=>setShowModal(false)}
        onSave={a=>{onAdd(a);setShowModal(false)}} />}
    </div>
  )
}

// ============================================================
// MAIN APP
// ============================================================
export default function App() {
  const [dark, setDark]             = useState(true)
  const [tab, setTab]               = useState('dashboard')
  const [trades, setTrades]         = useState(INITIAL_TRADES)
  const [accounts, setAccounts]     = useState(INITIAL_ACCOUNTS)
  const [selAccId, setSelAccId]     = useState(1)

  const th = T(dark)
  const account = accounts.find(a=>a.id===selAccId) ?? accounts[0]

  const addTrade   = (t) => setTrades(p=>[...p, t])
  const editTrade  = (t) => setTrades(p=>p.map(x=>x.id===t.id?t:x))
  const deleteTrade= (id)=> setTrades(p=>p.filter(x=>x.id!==id))
  const addAccount = (a) => setAccounts(p=>[...p, a])
  const delAccount = (id)=> { setAccounts(p=>p.filter(a=>a.id!==id)); if(selAccId===id) setSelAccId(accounts[0]?.id) }

  return (
    <div className={`flex min-h-screen font-figtree ${th.bg}`}>
      <style>{STYLES}</style>
      <Sidebar tab={tab} setTab={setTab} dark={dark}/>
      <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        <TopBar tab={tab} dark={dark} setDark={setDark}
          accounts={accounts} selAccId={selAccId} setSelAccId={setSelAccId}/>
        <main className="flex-1 overflow-y-auto">
          {tab==='dashboard'  && <DashboardPage  trades={trades} account={account} dark={dark}/>}
          {tab==='journal'    && <JournalPage     trades={trades} accounts={accounts} account={account}
                                   onAdd={addTrade} onEdit={editTrade} onDelete={deleteTrade} dark={dark}/>}
          {tab==='risk'       && <RiskPage        trades={trades} account={account} dark={dark}/>}
          {tab==='calculator' && <CalculatorPage  account={account} dark={dark}/>}
          {tab==='accounts'   && <AccountsPage    accounts={accounts}
                                   onAdd={addAccount} onDelete={delAccount} dark={dark}/>}
        </main>
      </div>
    </div>
  )
}
