import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, Link } from 'wouter';
import { 
  useGetIncident, 
  useGetIncidentTimeline, 
  useGetAgentReports, 
  useGetEvidenceGraph,
  useGetIncidentRecommendations 
} from '@workspace/api-client-react';
import { RiskGauge } from '@/components/RiskGauge';
import { EvidenceGraph } from '@/components/EvidenceGraph';
import { ChevronLeft, Play, Pause, Activity, SkipForward, FlaskConical, AlertTriangle, Shield, Eye, Brain, FileText, Bot, Clock, Search, ChevronDown, ChevronRight, TrendingDown, Camera, DollarSign, Users, Zap, BookOpen, ArrowRight } from 'lucide-react';
import { useGetCompoundRisk } from '@workspace/api-client-react';

const AGENT_ICONS = {
  EVIDENCE: Search,
  RISK: AlertTriangle,
  INVESTIGATION: Eye,
  CRITIC: Brain,
  COMPLIANCE: Shield,
  EMERGENCY: Activity,
  NARRATOR: FileText
};

export default function IncidentDetail() {
  const params = useParams();
  const id = parseInt(params.id || '0', 10);
  
  const [timelineIndex, setTimelineIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const [expandedFactor, setExpandedFactor] = useState<string | null>(null);

  const { data: incident } = useGetIncident(id, { query: { refetchInterval: 3000 } });
  const { data: timeline } = useGetIncidentTimeline(id);
  const { data: agents } = useGetAgentReports(id);
  const { data: evidenceGraph } = useGetEvidenceGraph();
  const { data: recommendations } = useGetIncidentRecommendations(id);
  const { data: compoundRisk } = useGetCompoundRisk({ query: { refetchInterval: 5000 } });

  // AI Decision Trace: structured factor contributions
  const DECISION_TRACE = [
    { name: 'Gas Concentration', pct: 35, icon: '⚗', color: 'text-red-400', barColor: 'bg-red-500', evidence: ['GAS-B01: 312 ppm (156% of threshold)', 'GAS-B02: 8.4 ppm (84% of threshold)', 'Rate: +12 ppm/min — exponential increase'], standard: 'OISD-116 §8.3' },
    { name: 'Ventilation Failure', pct: 28, icon: '🌀', color: 'text-orange-400', barColor: 'bg-orange-500', evidence: ['EXHAUST-B01 Fan EF-02: 0 rpm (offline)', 'Ventilation capacity reduced by 65%', 'Gas dispersion rate: critically degraded'], standard: 'Factory Act §36' },
    { name: 'Active Hot Work Permit', pct: 20, icon: '📋', color: 'text-amber-400', barColor: 'bg-amber-500', evidence: ['Permit WP-2024-047 ACTIVE during gas event', 'Welding/grinding authorized near CH4 lines', 'Ignition source present during flammable atmosphere'], standard: 'DGMS §14.2' },
    { name: 'Worker Presence', pct: 17, icon: '👷', color: 'text-yellow-400', barColor: 'bg-yellow-500', evidence: ['2 workers in Zone B under active permit', 'Raj Sharma (WRK-001) — 22 min in zone', 'Mohammed Al-Hassan (WRK-003) — 18 min in zone'], standard: null },
  ];

  // Playback logic
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlaying && timeline && timelineIndex < timeline.length - 1) {
      timer = setTimeout(() => {
        setTimelineIndex(prev => prev + 1);
      }, 1500); // 1.5s per step
    } else if (timelineIndex >= (timeline?.length || 0) - 1) {
      setIsPlaying(false);
    }
    return () => clearTimeout(timer);
  }, [isPlaying, timelineIndex, timeline]);

  if (!incident || !timeline) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <Activity className="w-8 h-8 text-primary animate-pulse" />
      </div>
    );
  }

  const currentEvent = timeline[timelineIndex];
  const visibleEvents = timeline.slice(0, timelineIndex + 1);
  const currentRisk = currentEvent ? currentEvent.cumulativeRisk : incident.riskScore;

  return (
    <div className="flex-1 flex flex-col h-full bg-background overflow-hidden">
      {/* Header */}
      <div className="shrink-0 border-b border-border bg-sidebar/50 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Link href="/incidents">
            <button className="p-2 border border-border hover:bg-white/5 transition-colors group">
              <ChevronLeft className="w-4 h-4 text-muted-foreground group-hover:text-foreground" />
            </button>
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-primary px-2 py-0.5 border border-primary/30 bg-primary/10">
                {incident.status}
              </span>
              <span className="font-mono text-xs text-muted-foreground">INC-{incident.id.toString().padStart(4, '0')}</span>
            </div>
            <h1 className="text-xl font-bold font-mono uppercase tracking-wide">{incident.title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link href={`/incidents/${id}/simulate`}>
            <button className="flex items-center gap-2 px-4 py-2 bg-purple-500/10 border border-purple-500/50 text-purple-400 font-mono text-xs uppercase tracking-widest hover:bg-purple-500/20 transition-colors">
              <FlaskConical className="w-4 h-4" />
              Counterfactual Simulator
            </button>
          </Link>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: Time Machine */}
        <div className="w-1/3 border-r border-border bg-sidebar/30 flex flex-col relative z-10">
          <div className="p-4 border-b border-border bg-black/40 flex items-center justify-between">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted-foreground">
              <Clock className="w-4 h-4 text-primary" />
              Time Machine
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => setTimelineIndex(0)}
                className="p-1.5 border border-border hover:bg-white/5 text-muted-foreground"
                title="Reset"
              >
                <SkipForward className="w-3 h-3 rotate-180" />
              </button>
              <button 
                onClick={() => setIsPlaying(!isPlaying)}
                className="p-1.5 border border-primary text-primary hover:bg-primary/10 flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest px-3"
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {isPlaying ? 'Pause' : 'Play Sequence'}
              </button>
              <button 
                onClick={() => setTimelineIndex(timeline.length - 1)}
                className="p-1.5 border border-border hover:bg-white/5 text-muted-foreground"
                title="Skip to end"
              >
                <SkipForward className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 relative">
            <div className="absolute left-[39px] top-6 bottom-6 w-0.5 bg-border z-0" />
            
            <div className="space-y-6 relative z-10">
              <AnimatePresence>
                {visibleEvents.map((event, idx) => (
                  <motion.div 
                    key={event.id}
                    initial={{ opacity: 0, x: -50 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex gap-4"
                  >
                    <div className="w-4 h-4 rounded-full border-2 border-primary bg-background mt-1 shrink-0 z-10" />
                    <div className={`flex-1 border p-4 rounded-sm transition-colors ${
                      idx === timelineIndex 
                        ? 'border-primary bg-primary/5 shadow-[0_0_15px_rgba(6,182,212,0.15)]' 
                        : 'border-border bg-black/40 opacity-70'
                    }`}>
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-mono text-xs text-muted-foreground">
                          {event.time.split('T')[1].substring(0, 8)}
                        </span>
                        <span className={`font-mono text-[10px] uppercase tracking-widest px-1.5 border ${
                          event.riskDelta > 10 ? 'text-red-500 border-red-500/30 bg-red-500/10' : 
                          event.riskDelta > 0 ? 'text-amber-500 border-amber-500/30 bg-amber-500/10' : 
                          'text-green-500 border-green-500/30 bg-green-500/10'
                        }`}>
                          {event.riskDelta > 0 ? '+' : ''}{event.riskDelta}% RISK
                        </span>
                      </div>
                      <h4 className="font-mono text-sm font-bold text-foreground uppercase mb-1">{event.title}</h4>
                      <p className="text-xs text-muted-foreground">{event.description}</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Center/Right: Data and AI Agents */}
        <div className="flex-1 flex flex-col overflow-hidden relative bg-black/60">
          <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none" />
          
          <div className="h-1/2 flex border-b border-border relative z-10">
            {/* Risk Gauge */}
            <div className="w-1/3 border-r border-border p-6 flex flex-col items-center justify-center bg-black/40">
              <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-6 absolute top-6">Probability of Catastrophe</h3>
              <RiskGauge value={currentRisk} size={200} strokeWidth={15} />
              
              <div className="mt-8 flex items-center justify-between w-full px-8 text-xs font-mono text-muted-foreground uppercase">
                <span>Timeline step: {timelineIndex + 1}/{timeline.length}</span>
              </div>
            </div>

            {/* Evidence Graph */}
            <div className="flex-1 p-6 flex flex-col relative bg-black/20">
              <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-4 absolute top-6 left-6 z-20">Causal Network</h3>
              {evidenceGraph && (
                <div className="absolute inset-6 top-14">
                  <EvidenceGraph nodes={evidenceGraph.nodes} edges={evidenceGraph.edges} />
                </div>
              )}
            </div>
          </div>

          <div className="h-1/2 overflow-y-auto p-6 relative z-10">
            {/* AI Decision Trace — Explainability Panel */}
            <div className="mb-8 border border-primary/30 bg-primary/5 rounded-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-primary/20 bg-primary/10 flex items-center justify-between">
                <h3 className="font-mono text-xs uppercase tracking-widest text-primary flex items-center gap-2">
                  <Brain className="w-4 h-4" /> AI Decision Trace — Why Risk = {currentRisk}%
                </h3>
                <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-widest">Click a factor to expand evidence</span>
              </div>
              <div className="p-5">
                <div className="flex items-end gap-2 mb-5 flex-wrap">
                  {DECISION_TRACE.map((factor, i) => (
                    <React.Fragment key={factor.name}>
                      <button
                        onClick={() => setExpandedFactor(expandedFactor === factor.name ? null : factor.name)}
                        className={`flex flex-col items-center gap-1 px-4 py-3 border transition-colors rounded-sm group ${
                          expandedFactor === factor.name ? 'border-primary bg-primary/15' : 'border-border hover:border-primary/50 hover:bg-primary/5'
                        }`}
                      >
                        <span className="text-lg leading-none">{factor.icon}</span>
                        <span className={`font-mono text-2xl font-bold ${factor.color}`}>{factor.pct}%</span>
                        <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">{factor.name}</span>
                        {factor.standard && (
                          <span className="font-mono text-[9px] text-muted-foreground/60 border border-border px-1 mt-0.5">{factor.standard}</span>
                        )}
                      </button>
                      {i < DECISION_TRACE.length - 1 && (
                        <span className="font-mono text-2xl text-muted-foreground/40 mb-6">+</span>
                      )}
                    </React.Fragment>
                  ))}
                  <div className="flex items-center gap-2 mb-6">
                    <span className="font-mono text-2xl text-muted-foreground/40">↓</span>
                  </div>
                  <div className="flex flex-col items-center px-5 py-3 border border-red-500/50 bg-red-500/10 rounded-sm">
                    <span className="font-mono text-3xl font-bold text-red-400">{currentRisk}%</span>
                    <span className="font-mono text-[10px] uppercase tracking-wide text-red-400/70">Compound Risk</span>
                  </div>
                </div>

                {/* Stacked bar */}
                <div className="flex h-2 w-full rounded-full overflow-hidden mb-2">
                  {DECISION_TRACE.map(f => (
                    <motion.div key={f.name} className={f.barColor} style={{ width: `${f.pct}%` }} initial={{ scaleX: 0, transformOrigin: 'left' }} animate={{ scaleX: 1 }} transition={{ duration: 0.8, delay: 0.2 }} />
                  ))}
                </div>

                {/* Expanded evidence */}
                <AnimatePresence>
                  {expandedFactor && (() => {
                    const factor = DECISION_TRACE.find(f => f.name === expandedFactor);
                    if (!factor) return null;
                    return (
                      <motion.div key={expandedFactor} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-4 border border-primary/30 bg-black/60 p-4 rounded-sm">
                        <div className="font-mono text-[10px] uppercase tracking-widest text-primary mb-3">Supporting Evidence — {expandedFactor}</div>
                        <div className="space-y-1.5">
                          {factor.evidence.map((e, i) => (
                            <div key={i} className="flex items-center gap-2 text-xs text-foreground/80 font-mono">
                              <ChevronRight className="w-3 h-3 text-primary shrink-0" />
                              {e}
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    );
                  })()}
                </AnimatePresence>
              </div>
            </div>

            {/* Multi-Agent Handoff Chain */}
            <div className="mb-4 flex items-center gap-1 overflow-x-auto pb-2">
              {['Evidence Agent', 'Risk Agent', 'Investigation Agent', 'Critic Agent', 'Compliance Agent', 'Emergency Agent', 'Narrator Agent'].map((name, i, arr) => (
                <React.Fragment key={name}>
                  <div className="shrink-0 font-mono text-[9px] uppercase tracking-wide text-muted-foreground border border-border px-2 py-1 bg-black/40 whitespace-nowrap">
                    {name}
                  </div>
                  {i < arr.length - 1 && <ArrowRight className="w-3 h-3 text-primary/40 shrink-0" />}
                </React.Fragment>
              ))}
            </div>

            <h3 className="font-mono text-xs uppercase tracking-widest text-primary mb-6 flex items-center gap-2">
              <Bot className="w-4 h-4" /> Multi-Agent Investigation Swarm
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {agents?.map(agent => {
                const Icon = AGENT_ICONS[agent.agentType as keyof typeof AGENT_ICONS] || Bot;
                return (
                  <div key={agent.id} className="bg-black/40 border border-border p-4 rounded-sm flex flex-col h-full">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4 text-muted-foreground" />
                        <span className="font-mono text-xs font-bold uppercase tracking-widest text-foreground">{agent.agentName}</span>
                      </div>
                      <span className={`text-[10px] font-mono tracking-widest uppercase px-1.5 border ${
                        agent.status === 'COMPLETE' ? 'text-green-500 border-green-500/30' : 
                        'text-primary border-primary/30 animate-pulse'
                      }`}>
                        {agent.status}
                      </span>
                    </div>
                    
                    <p className="text-xs text-muted-foreground flex-1 mb-4 leading-relaxed">
                      {agent.findings}
                    </p>
                    
                    <div className="mt-auto">
                      <div className="flex justify-between text-[10px] font-mono uppercase mb-1 text-muted-foreground">
                        <span>Confidence</span>
                        <span>{agent.confidence}%</span>
                      </div>
                      <div className="h-1 bg-secondary rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-primary" 
                          initial={{ width: 0 }}
                          animate={{ width: `${agent.confidence}%` }}
                          transition={{ duration: 1, delay: 0.5 }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* False Negative Proof Panel */}
            <div className="mt-8 border border-border rounded-sm overflow-hidden">
              <div className="px-5 py-3 bg-black/60 border-b border-border flex items-center gap-2">
                <Eye className="w-4 h-4 text-amber-400" />
                <h3 className="font-mono text-xs uppercase tracking-widest text-amber-400">False Negative Prevention — Why Single Sensors Missed This</h3>
              </div>
              <div className="p-5 grid grid-cols-3 gap-4 bg-black/30">
                {[
                  { sensor: 'GAS-B01', reading: '156 ppm', threshold: '200 ppm', pct: '78%', status: 'NO ALERT', desc: 'Below threshold' },
                  { sensor: 'GAS-B02 H2S', reading: '8.4 ppm', threshold: '10 ppm', pct: '84%', status: 'NO ALERT', desc: 'Below threshold' },
                  { sensor: 'PRESS-B01', reading: '18.7 bar', threshold: '20 bar', pct: '93.5%', status: 'NO ALERT', desc: 'Below threshold' },
                ].map(s => (
                  <div key={s.sensor} className="border border-border bg-black/40 p-3 text-center rounded-sm">
                    <div className="font-mono text-[10px] text-muted-foreground uppercase mb-1">{s.sensor}</div>
                    <div className="font-mono text-lg font-bold text-foreground mb-1">{s.reading}</div>
                    <div className="font-mono text-[10px] text-muted-foreground mb-2">Threshold: {s.threshold} ({s.pct})</div>
                    <div className="font-mono text-[10px] text-muted-foreground border border-border px-2 py-1 inline-block">{s.status}</div>
                    <div className="font-mono text-[10px] text-muted-foreground mt-1">{s.desc}</div>
                  </div>
                ))}
              </div>
              <div className="px-5 py-3 bg-primary/10 border-t border-primary/30 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Brain className="w-5 h-5 text-primary" />
                  <div>
                    <div className="font-mono text-xs font-bold text-primary uppercase">Fusion AI Combined 7 Signals → CRITICAL ALERT</div>
                    <div className="font-mono text-[10px] text-muted-foreground mt-0.5">No single sensor exceeded its alarm threshold. Only multi-signal correlation detected the compound hazard.</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-2xl font-bold text-red-400">{currentRisk}%</div>
                  <div className="font-mono text-[10px] text-red-400/70 uppercase">Compound Risk</div>
                </div>
              </div>
            </div>

            {/* Compliance Engine */}
            <div className="mt-8 border border-border rounded-sm overflow-hidden">
              <div className="px-5 py-3 bg-black/60 border-b border-border flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-orange-400" />
                <h3 className="font-mono text-xs uppercase tracking-widest text-orange-400">Compliance Engine — Regulatory Analysis</h3>
              </div>
              <div className="divide-y divide-border">
                {[
                  { standard: 'OISD-116 §8.3', requirement: 'Gas detection system response within 30 seconds', status: 'VIOLATION', evidence: 'Gas detected at 09:24; alert not escalated until 09:28 — 4 minute delay.', action: 'Install automated escalation triggers on gas threshold breach', statusColor: 'text-red-400 border-red-500/30 bg-red-500/10' },
                  { standard: 'Factory Act 1948 §36', requirement: 'Exhaust ventilation operational during hot work', status: 'VIOLATION', evidence: 'Fan EF-02 offline at 09:26; Permit WP-2024-047 not suspended despite ventilation failure.', action: 'Mandate automatic permit suspension on ventilation failure', statusColor: 'text-red-400 border-red-500/30 bg-red-500/10' },
                  { standard: 'DGMS §14.2', requirement: 'Permit-to-work system verification before entry', status: 'COMPLIANT', evidence: 'Permit WP-2024-047 active prior to worker entry. Badge scans confirmed at 09:21 and 09:23.', action: 'No action required', statusColor: 'text-green-400 border-green-500/30 bg-green-500/10' },
                  { standard: 'OISD-116 §12.4', requirement: 'Emergency evacuation within 5 minutes of CRITICAL alert', status: 'WARNING', evidence: 'CRITICAL classification at 09:30; evacuation recommended at 09:31. Manual verification required.', action: 'Automate evacuation trigger on CRITICAL zone classification', statusColor: 'text-amber-400 border-amber-500/30 bg-amber-500/10' },
                ].map(c => (
                  <div key={c.standard} className="p-4 flex gap-4 bg-black/20">
                    <div className="shrink-0 w-36">
                      <div className="font-mono text-xs font-bold text-foreground mb-1">{c.standard}</div>
                      <span className={`font-mono text-[9px] uppercase tracking-widest px-2 py-0.5 border ${c.statusColor}`}>{c.status}</span>
                    </div>
                    <div className="flex-1">
                      <div className="font-mono text-xs text-muted-foreground mb-1">{c.requirement}</div>
                      <div className="text-[10px] text-foreground/70 mb-1.5"><span className="text-primary/70 font-mono">Evidence: </span>{c.evidence}</div>
                      <div className="text-[10px] text-amber-400/80"><span className="text-amber-400/60 font-mono">Action: </span>{c.action}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* CCTV Intelligence */}
            <div className="mt-8 border border-border rounded-sm overflow-hidden">
              <div className="px-5 py-3 bg-black/60 border-b border-border flex items-center gap-2">
                <Camera className="w-4 h-4 text-purple-400" />
                <h3 className="font-mono text-xs uppercase tracking-widest text-purple-400">CCTV Intelligence — AI Visual Observations</h3>
              </div>
              <div className="p-4 grid grid-cols-2 gap-3">
                {[
                  { camera: 'CAM-B01', obs: 'Worker without face shield near Compressor C-02', severity: 'HIGH', time: '09:28', tag: 'PPE Violation' },
                  { camera: 'CAM-B02', obs: 'Maintenance crew count: 2 workers — matches permit authorization', severity: 'INFO', time: '09:29', tag: 'Count Match' },
                  { camera: 'CAM-B03', obs: 'Visible gas cloud at ground level near Compressor C-02', severity: 'CRITICAL', time: '09:30', tag: 'Gas Visual' },
                  { camera: 'CAM-D01', obs: 'Forklift congestion blocking emergency exit D-02', severity: 'WARNING', time: '09:31', tag: 'Egress Risk' },
                ].map(obs => {
                  const color = obs.severity === 'CRITICAL' ? 'border-red-500/40 bg-red-500/5 text-red-400' : obs.severity === 'HIGH' ? 'border-amber-500/40 bg-amber-500/5 text-amber-400' : obs.severity === 'WARNING' ? 'border-yellow-500/40 bg-yellow-500/5 text-yellow-400' : 'border-border bg-white/2 text-muted-foreground';
                  return (
                    <div key={obs.camera} className={`p-3 border rounded-sm text-[10px] font-mono ${color}`}>
                      <div className="flex justify-between mb-1.5">
                        <span className="text-primary">{obs.camera}</span>
                        <div className="flex items-center gap-2">
                          <span className="border border-current px-1.5 py-0.5 uppercase text-[8px]">{obs.tag}</span>
                          <span className="text-muted-foreground">{obs.time}</span>
                        </div>
                      </div>
                      <div className="leading-relaxed text-[10px]">{obs.obs}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {recommendations && recommendations.length > 0 && (
              <div className="mt-8">
                <h3 className="font-mono text-xs uppercase tracking-widest text-red-500 mb-4 flex items-center gap-2">
                  <Shield className="w-4 h-4" /> Action Recommendations
                </h3>
                <div className="space-y-3">
                  {recommendations.map(rec => (
                    <div key={rec.id} className="bg-red-500/5 border border-red-500/20 p-4 flex gap-4 items-start">
                      <div className="bg-red-500 text-black font-bold font-mono w-6 h-6 flex items-center justify-center shrink-0">
                        {rec.priority}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-mono text-sm font-bold text-red-400 uppercase mb-1">{rec.action}</h4>
                        <p className="text-xs text-muted-foreground mb-2">{rec.rationale}</p>
                        <div className="flex gap-4">
                          <span className="text-[10px] font-mono uppercase text-red-500/70 border border-red-500/20 px-2 py-0.5">
                            Impact: {rec.estimatedImpact}
                          </span>
                          <span className="text-[10px] font-mono uppercase text-amber-500/70 border border-amber-500/20 px-2 py-0.5">
                            Urgency: {rec.urgency}
                          </span>
                        </div>
                      </div>
                      <button className="px-4 py-2 bg-red-500/20 text-red-500 hover:bg-red-500/30 border border-red-500/50 font-mono text-xs uppercase tracking-widest transition-colors">
                        Execute
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Business Impact Panel */}
            <div className="mt-8 mb-8 border border-green-500/30 bg-green-500/5 rounded-sm overflow-hidden">
              <div className="px-5 py-3 bg-green-500/10 border-b border-green-500/20 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-green-400" />
                <h3 className="font-mono text-xs uppercase tracking-widest text-green-400">Business Impact — AI Early Warning Value</h3>
              </div>
              <div className="p-5 grid grid-cols-2 md:grid-cols-5 gap-4">
                {[
                  { label: 'Lead Time Saved', value: '14 min', sub: 'vs manual detection', color: 'text-primary', icon: <Zap className="w-4 h-4" /> },
                  { label: 'False Negatives Prevented', value: '3', sub: 'sensors below threshold', color: 'text-amber-400', icon: <Eye className="w-4 h-4" /> },
                  { label: 'Lives Protected', value: '2', sub: 'workers in blast zone', color: 'text-red-400', icon: <Users className="w-4 h-4" /> },
                  { label: 'Downtime Avoided', value: '36 hrs', sub: 'plant shutdown estimate', color: 'text-orange-400', icon: <TrendingDown className="w-4 h-4" /> },
                  { label: 'Cost Saved', value: '$4.2M', sub: 'incident + repair estimate', color: 'text-green-400', icon: <DollarSign className="w-4 h-4" /> },
                ].map(metric => (
                  <div key={metric.label} className="flex flex-col items-center text-center p-3 border border-border bg-black/40 rounded-sm">
                    <div className={`${metric.color} mb-1`}>{metric.icon}</div>
                    <div className={`font-mono text-2xl font-bold ${metric.color} mb-1`}>{metric.value}</div>
                    <div className="font-mono text-[10px] uppercase tracking-wide text-foreground mb-0.5">{metric.label}</div>
                    <div className="font-mono text-[9px] text-muted-foreground">{metric.sub}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
