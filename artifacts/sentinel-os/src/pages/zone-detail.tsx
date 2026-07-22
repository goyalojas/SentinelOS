import React from 'react';
import { useParams, Link } from 'wouter';
import { motion } from 'framer-motion';
import { 
  useGetZone,
  useGetPlantStatus 
} from '@workspace/api-client-react';
import { Sparkline } from '@/components/Sparkline';
import { RiskGauge } from '@/components/RiskGauge';
import { ChevronLeft, Map, Activity, Users, FileText } from 'lucide-react';

const RISK_COLORS = {
  LOW: 'text-green-500',
  ELEVATED: 'text-amber-500',
  HIGH: 'text-orange-500',
  CRITICAL: 'text-red-500'
};

export default function ZoneDetail() {
  const params = useParams();
  const id = parseInt(params.id || '0', 10);

  const { data: zone } = useGetZone(id, { query: { refetchInterval: 5000 } });
  
  if (!zone) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <Activity className="w-8 h-8 text-primary animate-pulse" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-background overflow-hidden relative">
      <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none" />
      
      {/* Header */}
      <div className="shrink-0 border-b border-border bg-sidebar/80 backdrop-blur-md px-6 py-4 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-4">
          <Link href="/">
            <button className="p-2 border border-border hover:bg-white/5 transition-colors group">
              <ChevronLeft className="w-4 h-4 text-muted-foreground group-hover:text-foreground" />
            </button>
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Map className="w-4 h-4 text-muted-foreground" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                Zone Overview
              </span>
            </div>
            <h1 className="text-2xl font-bold font-mono uppercase tracking-wide flex items-center gap-3">
              {zone.name}
              {zone.activeIncidentId && (
                <Link href={`/incidents/${zone.activeIncidentId}`}>
                  <span className="text-[10px] px-2 py-1 bg-red-500/20 text-red-500 border border-red-500 animate-pulse cursor-pointer hover:bg-red-500 hover:text-black transition-colors">
                    ACTIVE INCIDENT
                  </span>
                </Link>
              )}
            </h1>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden relative z-10">
        {/* Left: Summary & Sensors */}
        <div className="w-1/3 border-r border-border bg-black/40 flex flex-col">
          <div className="p-8 border-b border-border flex flex-col items-center justify-center bg-sidebar/30">
            <RiskGauge value={zone.riskScore} size={180} label={`${zone.riskLevel} RISK`} />
            <div className={`mt-4 font-mono font-bold uppercase tracking-widest text-lg ${RISK_COLORS[zone.riskLevel]}`}>
              {zone.riskLevel}
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6">
            <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" /> Sensor Array
            </h3>
            
            <div className="space-y-4">
              {zone.sensors.map((sensor, i) => (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={sensor.id} 
                  className={`p-4 border ${sensor.status === 'CRITICAL' ? 'border-red-500/50 bg-red-500/10' : sensor.status === 'ALERTING' ? 'border-amber-500/50 bg-amber-500/10' : 'border-border bg-black/40'} rounded-sm relative overflow-hidden`}
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-mono text-sm uppercase">{sensor.name}</span>
                    <span className="font-mono text-[10px] tracking-widest uppercase opacity-70 border px-1 border-current">
                      {sensor.type}
                    </span>
                  </div>
                  
                  <div className="flex items-end justify-between mt-4">
                    <div>
                      <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-1">Current</div>
                      <div className={`font-mono text-xl font-bold ${sensor.alerting ? 'text-red-500' : 'text-primary'}`}>
                        {sensor.currentValue.toFixed(2)} <span className="text-sm opacity-50">{sensor.unit}</span>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-1">Threshold</div>
                      <div className="font-mono text-sm text-muted-foreground">{sensor.threshold.toFixed(2)}</div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Workers & Permits */}
        <div className="flex-1 flex flex-col">
          <div className="h-1/2 border-b border-border p-6 overflow-y-auto bg-black/20">
            <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-6 flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-500" /> Personnel on Site ({zone.workers.length})
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              {zone.workers.map((worker, i) => (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                  key={worker.id} 
                  className="bg-black/60 border border-border p-4 flex justify-between items-center"
                >
                  <div>
                    <div className="font-mono text-sm font-bold uppercase">{worker.name}</div>
                    <div className="text-xs text-muted-foreground font-mono">{worker.role} | {worker.badgeId}</div>
                  </div>
                  <div className={`w-3 h-3 rounded-full ${worker.status === 'EVACUATING' ? 'bg-red-500 animate-ping' : 'bg-amber-500'}`} />
                </motion.div>
              ))}
              {zone.workers.length === 0 && (
                <div className="col-span-2 text-center p-8 border border-dashed border-border/50 text-muted-foreground font-mono text-xs uppercase tracking-widest">
                  No personnel in zone
                </div>
              )}
            </div>
          </div>

          <div className="h-1/2 p-6 overflow-y-auto bg-black/40">
            <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-6 flex items-center gap-2">
              <FileText className="w-4 h-4 text-purple-500" /> Active Permits ({zone.permits.length})
            </h3>
            
            <div className="space-y-4">
              {zone.permits.map((permit, i) => (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={permit.id} 
                  className="bg-purple-500/5 border border-purple-500/20 p-4"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-mono text-sm uppercase font-bold text-purple-400">{permit.title}</h4>
                      <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mt-1">
                        ID: PRM-{permit.id.toString().padStart(4, '0')} | Issued: {permit.issuedBy}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono tracking-widest uppercase px-2 py-0.5 border border-primary/50 text-primary">
                      {permit.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{permit.workDescription}</p>
                </motion.div>
              ))}
              {zone.permits.length === 0 && (
                <div className="text-center p-8 border border-dashed border-border/50 text-muted-foreground font-mono text-xs uppercase tracking-widest">
                  No active permits
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
