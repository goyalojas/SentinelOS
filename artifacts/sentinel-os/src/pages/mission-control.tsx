import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'wouter';
import { Activity, AlertTriangle, ShieldCheck, Zap, Timer, Camera, ChevronRight, TrendingDown, Eye } from 'lucide-react';
import { 
  useGetPlantStatus, 
  useListZones, 
  useListSensors, 
  useListWorkers, 
  useListIncidents,
  useGetCompoundRisk
} from '@workspace/api-client-react';
import { RiskGauge } from '@/components/RiskGauge';
import { Sparkline } from '@/components/Sparkline';

// Helper for type color mapping
const RISK_COLORS = {
  LOW: 'text-green-500 bg-green-500/10 border-green-500/30',
  ELEVATED: 'text-amber-500 bg-amber-500/10 border-amber-500/30',
  HIGH: 'text-orange-500 bg-orange-500/10 border-orange-500/30',
  CRITICAL: 'text-red-500 bg-red-500/10 border-red-500/30 animate-pulse'
};

const RISK_BANNER_COLORS = {
  LOW: 'bg-green-500/20 border-green-500 text-green-500',
  ELEVATED: 'bg-amber-500/20 border-amber-500 text-amber-500',
  HIGH: 'bg-orange-500/20 border-orange-500 text-orange-500',
  CRITICAL: 'bg-red-500/20 border-red-500 text-red-500'
};

const CCTV_OBSERVATIONS = [
  { id: 1, camera: 'CAM-B01', zone: 'Zone B', observation: 'Worker without face shield detected near Compressor C-02', severity: 'HIGH', time: '09:28' },
  { id: 2, camera: 'CAM-B02', zone: 'Zone B', observation: 'Maintenance crew count: 2 workers (permit limit: 2) ✓', severity: 'INFO', time: '09:29' },
  { id: 3, camera: 'CAM-B03', zone: 'Zone B', observation: 'Visible gas cloud near Compressor C-02 ground level', severity: 'CRITICAL', time: '09:30' },
  { id: 4, camera: 'CAM-D01', zone: 'Zone D', observation: 'Forklift congestion blocking emergency exit D-02', severity: 'WARNING', time: '09:31' },
];

export default function MissionControl() {
  const { data: plantStatus } = useGetPlantStatus({ query: { refetchInterval: 5000 } });
  const { data: compoundRisk } = useGetCompoundRisk({ query: { refetchInterval: 5000 } });
  const { data: zones } = useListZones();
  const { data: sensors } = useListSensors(undefined, { query: { refetchInterval: 5000 } });
  const { data: workers } = useListWorkers({ query: { refetchInterval: 5000 } });
  const { data: incidents } = useListIncidents({ status: 'ACTIVE' }, { query: { refetchInterval: 5000 } });

  // Compute map boundaries
  const mapBounds = useMemo(() => {
    if (!zones || zones.length === 0) return { width: 1000, height: 1000 };
    let maxX = 0;
    let maxY = 0;
    zones.forEach(z => {
      maxX = Math.max(maxX, z.x + z.width);
      maxY = Math.max(maxY, z.y + z.height);
    });
    // Add margin
    return { width: maxX + 50, height: maxY + 50 };
  }, [zones]);

  // Calculate random worker positions inside their zones
  const workerPositions = useMemo(() => {
    if (!workers || !zones) return [];
    
    // Assign stable random positions based on ID
    return workers.map(w => {
      const zone = zones.find(z => z.id === w.zoneId);
      if (!zone) return { ...w, x: -100, y: -100 }; // off-map
      
      // Pseudo-random based on id
      const seed1 = (w.id * 13) % 100 / 100;
      const seed2 = (w.id * 17) % 100 / 100;
      
      // Keep away from exact edges
      const x = zone.x + (zone.width * 0.1) + (zone.width * 0.8 * seed1);
      const y = zone.y + (zone.height * 0.1) + (zone.height * 0.8 * seed2);
      
      return { ...w, x, y };
    });
  }, [workers, zones]);

  if (!plantStatus || !compoundRisk || !zones) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Activity className="w-8 h-8 text-primary animate-pulse" />
          <div className="font-mono text-sm tracking-widest text-primary uppercase">Initializing Systems...</div>
        </div>
      </div>
    );
  }

  // AI Prediction Lead Time: extrapolate minutes to CRITICAL from current trajectory
  const leadTimeMinutes = Math.max(2, Math.round(25 - (compoundRisk.overallScore - 30) * 0.35));

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-background">
      {/* Global Risk Banner */}
      <div className={`shrink-0 border-b border-t ${RISK_BANNER_COLORS[plantStatus.riskLevel]} flex items-center justify-between px-6 py-3 shadow-[0_0_20px_inset_rgba(0,0,0,0.5)] z-20 relative`}>
        <div className="flex items-center gap-4">
          {plantStatus.riskLevel === 'CRITICAL' ? (
            <AlertTriangle className="w-6 h-6 animate-pulse" />
          ) : (
            <ShieldCheck className="w-6 h-6" />
          )}
          <span className="font-mono font-bold tracking-[0.2em] uppercase text-lg">
            Global Risk Level: {plantStatus.riskLevel}
          </span>
        </div>
        <div className="font-mono text-sm tracking-wider opacity-80">
          T+{new Date().toISOString().split('T')[1].split('.')[0]}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Column: Metrics & Incidents */}
        <div className="w-80 shrink-0 border-r border-border bg-sidebar/50 flex flex-col z-10 overflow-y-auto">
          <div className="p-6 border-b border-border flex flex-col items-center justify-center">
            <RiskGauge value={compoundRisk.overallScore} size={160} label="Compound Risk" />
            <div className="mt-4 grid grid-cols-2 gap-4 w-full text-center">
              <div className="bg-white/5 border border-white/10 p-3 rounded-sm">
                <div className="text-2xl font-bold font-mono text-primary">{plantStatus.activeIncidents}</div>
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">Active Alerts</div>
              </div>
              <div className="bg-white/5 border border-white/10 p-3 rounded-sm">
                <div className="text-2xl font-bold font-mono">{plantStatus.workersOnSite}</div>
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">Personnel</div>
              </div>
            </div>
          </div>
          
          <div className="p-4 flex-1">
            <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
              <Zap className="w-3 h-3" /> Risk Factors
            </h3>
            <div className="space-y-3">
              {compoundRisk.factors.map(factor => (
                <div key={factor.name} className="bg-black/40 border border-border p-3 rounded-sm">
                  <div className="flex justify-between items-end mb-2">
                    <span className="font-mono text-xs text-foreground uppercase">{factor.name}</span>
                    <span className="font-mono text-xs font-bold text-amber-500">{factor.score}/100</span>
                  </div>
                  <div className="h-1 w-full bg-secondary overflow-hidden rounded-full">
                    <motion.div 
                      className="h-full bg-amber-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${factor.score}%` }}
                      transition={{ duration: 1 }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Prediction Lead Time */}
            {compoundRisk.overallScore > 40 && (
              <div className="mt-6 p-4 bg-red-500/10 border border-red-500/40 rounded-sm">
                <h3 className="font-mono text-[10px] uppercase tracking-widest text-red-400 mb-3 flex items-center gap-2">
                  <Timer className="w-3 h-3" /> AI Prediction
                </h3>
                <div className="text-center mb-3">
                  <div className="font-mono text-[10px] text-muted-foreground uppercase mb-1">Explosion probability reaches critical threshold in</div>
                  <motion.div
                    animate={{ opacity: [1, 0.55, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="font-mono text-4xl font-bold text-red-400 tracking-tighter"
                  >
                    {leadTimeMinutes} min
                  </motion.div>
                  <div className="font-mono text-[10px] text-muted-foreground mt-0.5">without intervention</div>
                </div>
                <div className="font-mono text-[10px] text-muted-foreground uppercase mb-2 flex items-center gap-1">
                  <TrendingDown className="w-3 h-3" /> Recommended interventions
                </div>
                <div className="space-y-1.5">
                  {['Stop Permit WP-2024-047', 'Start Ventilation EV-01', 'Evacuate Zone B'].map(action => (
                    <div key={action} className="flex items-center gap-2 text-[10px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-1.5">
                      <ChevronRight className="w-3 h-3 shrink-0" />
                      {action}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {incidents && incidents.length > 0 && (
              <div className="mt-8">
                <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-3 h-3 text-red-500" /> Active Incidents
                </h3>
                <div className="space-y-3">
                  <AnimatePresence>
                    {incidents.map(inc => (
                      <motion.div 
                        key={inc.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className={`p-3 border rounded-sm ${RISK_COLORS[inc.riskLevel]}`}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-bold font-mono text-xs uppercase">{inc.title}</span>
                          <span className="font-mono text-[10px]">{inc.detectedAt.split('T')[1].substring(0, 5)}</span>
                        </div>
                        <div className="text-xs opacity-80 mb-2">{inc.zoneName}</div>
                        <Link href={`/incidents/${inc.id}`}>
                          <button className="text-[10px] font-mono tracking-widest uppercase border border-current px-2 py-1 w-full hover:bg-current hover:text-black transition-colors">
                            Investigate
                          </button>
                        </Link>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Live Map */}
        <div className="flex-1 relative bg-black/60 overflow-hidden flex items-center justify-center p-8">
          <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
          
          <div className="relative w-full h-full border border-primary/20 rounded-lg overflow-hidden bg-black shadow-[0_0_50px_rgba(6,182,212,0.1)]">
            <svg viewBox={`0 0 ${mapBounds.width} ${mapBounds.height}`} className="w-full h-full drop-shadow-[0_0_10px_rgba(6,182,212,0.2)]">
              {/* Zones */}
              {zones.map(zone => (
                <Link key={zone.id} href={`/zones/${zone.id}`}>
                  <g className="cursor-pointer group">
                    <rect
                      x={zone.x}
                      y={zone.y}
                      width={zone.width}
                      height={zone.height}
                      fill="rgba(6, 182, 212, 0.05)"
                      stroke={zone.riskLevel === 'CRITICAL' ? 'rgba(239, 68, 68, 0.8)' : 'rgba(6, 182, 212, 0.3)'}
                      strokeWidth="2"
                      className="transition-colors group-hover:fill-primary/20"
                    />
                    {zone.riskLevel === 'CRITICAL' && (
                      <rect
                        x={zone.x}
                        y={zone.y}
                        width={zone.width}
                        height={zone.height}
                        fill="rgba(239, 68, 68, 0.1)"
                        className="animate-pulse"
                      />
                    )}
                    <text
                      x={zone.x + 10}
                      y={zone.y + 20}
                      fill="hsl(var(--muted-foreground))"
                      fontSize="14"
                      className="font-mono group-hover:fill-primary transition-colors"
                    >
                      {zone.name}
                    </text>
                  </g>
                </Link>
              ))}

              {/* Sensors */}
              {sensors?.map(sensor => {
                if (sensor.x === undefined || sensor.y === undefined) return null;
                const isAlert = sensor.status === 'ALERTING' || sensor.status === 'CRITICAL';
                return (
                  <g key={`sensor-${sensor.id}`}>
                    <circle
                      cx={sensor.x}
                      cy={sensor.y}
                      r={isAlert ? 6 : 4}
                      fill={isAlert ? '#ef4444' : '#06b6d4'}
                      className={isAlert ? 'animate-pulse' : ''}
                    />
                    {isAlert && (
                      <circle
                        cx={sensor.x}
                        cy={sensor.y}
                        r={12}
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth="1"
                        className="animate-ping"
                      />
                    )}
                  </g>
                );
              })}

              {/* Workers */}
              {workerPositions.map(worker => (
                <g key={`worker-${worker.id}`}>
                  <circle
                    cx={worker.x}
                    cy={worker.y}
                    r="4"
                    fill="#f59e0b"
                  />
                </g>
              ))}
            </svg>
            
            <div className="absolute bottom-4 right-4 bg-black/80 border border-border p-3 font-mono text-xs flex flex-col gap-2">
              <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-primary" /> Normal Zone</div>
              <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /> Critical Zone/Sensor</div>
              <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-amber-500" /> Personnel</div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Feed */}
        <div className="w-72 shrink-0 border-l border-border bg-sidebar/50 flex flex-col z-10">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Sensor Telemetry</span>
            <Activity className="w-4 h-4 text-primary" />
          </div>
          <div className="overflow-y-auto p-4 space-y-4" style={{ maxHeight: '55%' }}>
            {sensors?.filter(s => s.status !== 'OFFLINE').slice(0, 8).map(sensor => (
              <div key={sensor.id} className="border-b border-border/50 pb-3 last:border-0">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-mono text-xs text-foreground truncate">{sensor.name}</span>
                  <span className={`font-mono text-xs font-bold ${sensor.alerting ? 'text-red-500' : 'text-primary'}`}>
                    {sensor.currentValue.toFixed(1)} {sensor.unit}
                  </span>
                </div>
                <div className="text-[10px] text-muted-foreground uppercase mb-2">{sensor.zoneName}</div>
                <Sparkline 
                  data={Array.from({length: 20}, () => sensor.currentValue + (Math.random() - 0.5) * sensor.currentValue * 0.1)} 
                  color={sensor.alerting ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'}
                  height={20}
                />
              </div>
            ))}
          </div>

          {/* CCTV Intelligence */}
          <div className="border-t border-border shrink-0">
            <div className="p-3 border-b border-border flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                <Camera className="w-3 h-3 text-purple-400" /> CCTV Intelligence
              </span>
              <span className="font-mono text-[9px] text-purple-400/70 uppercase">AI Vision</span>
            </div>
            <div className="p-3 space-y-2 overflow-y-auto" style={{ maxHeight: '220px' }}>
              {CCTV_OBSERVATIONS.map(obs => {
                const color = obs.severity === 'CRITICAL' ? 'border-red-500/40 bg-red-500/5 text-red-400' : obs.severity === 'HIGH' ? 'border-amber-500/40 bg-amber-500/5 text-amber-400' : obs.severity === 'WARNING' ? 'border-yellow-500/40 bg-yellow-500/5 text-yellow-400' : 'border-border bg-transparent text-muted-foreground';
                return (
                  <motion.div key={obs.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: obs.id * 0.1 }} className={`p-2 border rounded-sm text-[10px] font-mono ${color}`}>
                    <div className="flex justify-between mb-0.5">
                      <span className="text-primary">{obs.camera}</span>
                      <span className="text-muted-foreground">{obs.time}</span>
                    </div>
                    <div className="leading-relaxed">{obs.observation}</div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
