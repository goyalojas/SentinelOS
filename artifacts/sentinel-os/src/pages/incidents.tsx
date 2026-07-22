import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'wouter';
import { ShieldAlert, Search, ArrowRight, Activity } from 'lucide-react';
import { useListIncidents } from '@workspace/api-client-react';

const RISK_STYLES = {
  LOW: { bg: 'bg-green-500/10', border: 'border-green-500/30', text: 'text-green-500' },
  ELEVATED: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-500' },
  HIGH: { bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-500' },
  CRITICAL: { bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-500' },
};

const STATUS_STYLES = {
  DETECTING: 'border-blue-500/50 text-blue-500',
  ACTIVE: 'border-red-500/50 text-red-500 animate-pulse',
  INVESTIGATING: 'border-amber-500/50 text-amber-500',
  RESOLVED: 'border-green-500/50 text-green-500',
  CRITICAL: 'border-red-600 bg-red-500/20 text-red-500 font-bold',
};

export default function Incidents() {
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  
  const { data: incidents, isLoading } = useListIncidents(
    filterStatus === 'ALL' ? undefined : { status: filterStatus },
    { query: { refetchInterval: 5000 } }
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-background overflow-hidden">
      <div className="shrink-0 p-6 border-b border-border bg-sidebar/50">
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-mono font-bold tracking-tight uppercase flex items-center gap-3">
              <ShieldAlert className="w-8 h-8 text-primary" />
              Incident Log
            </h1>
            <p className="text-muted-foreground font-mono text-sm mt-2 tracking-wider">
              Anomalies, violations, and critical events database
            </p>
          </div>
          
          <div className="flex gap-4">
            <div className="flex bg-black/40 border border-border rounded-sm overflow-hidden p-1 font-mono text-xs">
              {['ALL', 'ACTIVE', 'INVESTIGATING', 'RESOLVED'].map(status => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`px-4 py-1.5 transition-colors uppercase tracking-widest ${
                    filterStatus === status 
                      ? 'bg-primary/20 text-primary border-b-2 border-primary' 
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 relative">
        <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none" />
        
        {isLoading ? (
          <div className="flex justify-center mt-20">
            <Activity className="w-8 h-8 text-primary animate-pulse" />
          </div>
        ) : !incidents || incidents.length === 0 ? (
          <div className="flex flex-col items-center justify-center mt-20 border border-dashed border-border/50 p-12 bg-black/20 max-w-2xl mx-auto rounded-sm">
            <Search className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="font-mono text-lg text-foreground uppercase tracking-widest">No Records Found</h3>
            <p className="text-muted-foreground font-mono text-sm mt-2 text-center max-w-md">
              No incidents match the current filter criteria. The system is operating within parameters.
            </p>
          </div>
        ) : (
          <div className="space-y-4 max-w-5xl mx-auto relative z-10">
            <AnimatePresence>
              {incidents.map((incident, i) => {
                const rStyle = RISK_STYLES[incident.riskLevel];
                const sStyle = STATUS_STYLES[incident.status];
                
                return (
                  <motion.div
                    key={incident.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Link href={`/incidents/${incident.id}`}>
                      <div className="group block w-full bg-card border border-border hover:border-primary/50 transition-colors p-4 relative overflow-hidden cursor-pointer">
                        {incident.status === 'ACTIVE' && (
                          <div className="absolute top-0 left-0 bottom-0 w-1 bg-red-500 animate-pulse" />
                        )}
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        
                        <div className="flex justify-between items-center">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <span className={`px-2 py-0.5 text-[10px] font-mono tracking-widest uppercase border ${sStyle}`}>
                                {incident.status}
                              </span>
                              <span className="font-mono text-xs text-muted-foreground">ID: INC-{incident.id.toString().padStart(4, '0')}</span>
                              <span className="font-mono text-xs text-muted-foreground">TIME: {incident.detectedAt.replace('T', ' ').substring(0, 19)}</span>
                            </div>
                            <h2 className="text-lg font-bold font-mono text-foreground uppercase tracking-wide group-hover:text-primary transition-colors">
                              {incident.title}
                            </h2>
                            <div className="text-sm text-muted-foreground mt-1 line-clamp-1">
                              {incident.description}
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-8 ml-6 text-right shrink-0">
                            <div>
                              <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-1">Location</div>
                              <div className="font-mono text-sm">{incident.zoneName}</div>
                            </div>
                            
                            <div>
                              <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-1">Risk Assessment</div>
                              <div className={`px-3 py-1 text-xs font-mono font-bold tracking-widest uppercase border ${rStyle.bg} ${rStyle.border} ${rStyle.text}`}>
                                {incident.riskLevel} - {incident.riskScore}%
                              </div>
                            </div>

                            <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
