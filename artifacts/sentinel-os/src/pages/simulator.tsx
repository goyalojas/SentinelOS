import React, { useState } from 'react';
import { useParams, Link } from 'wouter';
import { motion } from 'framer-motion';
import { 
  useGetIncident, 
  useGetIncidentTimeline, 
  useRunCounterfactualSimulation,
  SimulationInputVariable
} from '@workspace/api-client-react';
import { RiskGauge } from '@/components/RiskGauge';
import { ChevronLeft, FlaskConical, Play, ArrowRight, Activity, Zap } from 'lucide-react';

const VARIABLES = [
  { id: SimulationInputVariable.VENTILATION_START_MINUTES_EARLIER, label: 'Ventilation Start Time', unit: 'minutes earlier', default: 15, max: 60, min: 0 },
  { id: SimulationInputVariable.PERMIT_DELAYED_MINUTES, label: 'Work Permit Delay', unit: 'minutes', default: 30, max: 120, min: 0 },
  { id: SimulationInputVariable.ADDITIONAL_WORKERS, label: 'Additional Workers', unit: 'personnel', default: -2, max: 5, min: -5 },
  { id: SimulationInputVariable.GAS_LEVEL_INCREASE_PERCENT, label: 'Gas Concentration', unit: '% baseline', default: -10, max: 50, min: -50 },
  { id: SimulationInputVariable.MAINTENANCE_DELAY_HOURS, label: 'Maintenance Delay', unit: 'hours', default: 0, max: 24, min: -24 },
];

export default function Simulator() {
  const params = useParams();
  const id = parseInt(params.id || '0', 10);

  const { data: incident } = useGetIncident(id);
  const { data: timeline } = useGetIncidentTimeline(id);
  
  const [selectedVar, setSelectedVar] = useState(VARIABLES[0]);
  const [value, setValue] = useState(VARIABLES[0].default);

  const simulateMutation = useRunCounterfactualSimulation();

  const handleSimulate = () => {
    simulateMutation.mutate({
      data: {
        incidentId: id,
        variable: selectedVar.id,
        value: value,
        description: `Simulate ${selectedVar.label} at ${value} ${selectedVar.unit}`
      }
    });
  };

  if (!incident || !timeline) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <Activity className="w-8 h-8 text-primary animate-pulse" />
      </div>
    );
  }

  const result = simulateMutation.data;

  return (
    <div className="flex-1 flex flex-col h-full bg-background overflow-hidden">
      {/* Header */}
      <div className="shrink-0 border-b border-border bg-sidebar/50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/incidents/${id}`}>
            <button className="p-2 border border-border hover:bg-white/5 transition-colors group">
              <ChevronLeft className="w-4 h-4 text-muted-foreground group-hover:text-foreground" />
            </button>
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <FlaskConical className="w-4 h-4 text-purple-500" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-purple-500 px-2 py-0.5 border border-purple-500/30 bg-purple-500/10">
                Counterfactual Engine
              </span>
            </div>
            <h1 className="text-xl font-bold font-mono uppercase tracking-wide">Simulation: {incident.title}</h1>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: Original Reality */}
        <div className="w-1/2 border-r border-border bg-sidebar/30 flex flex-col relative">
          <div className="absolute inset-0 bg-grid opacity-5 pointer-events-none" />
          <div className="p-4 border-b border-border bg-black/40 text-center relative z-10">
            <span className="font-mono text-sm uppercase tracking-widest text-muted-foreground">Original Timeline</span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-8 relative z-10 flex flex-col items-center">
            <RiskGauge value={incident.riskScore} size={160} label="Actual Peak Risk" />
            
            <div className="w-full max-w-md mt-12 space-y-4">
              {timeline.map(event => (
                <div key={event.id} className="border border-border/50 bg-black/40 p-3 rounded-sm opacity-70">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-mono text-xs text-muted-foreground">{event.time.split('T')[1].substring(0, 5)}</span>
                    <span className="font-mono text-[10px] text-red-500">{event.riskDelta > 0 ? '+' : ''}{event.riskDelta}%</span>
                  </div>
                  <div className="font-mono text-xs uppercase">{event.title}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Simulation Controls & Results */}
        <div className="w-1/2 bg-black/60 flex flex-col relative">
          <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none" />
          <div className="p-4 border-b border-border bg-purple-500/5 text-center border-purple-500/20 relative z-10">
            <span className="font-mono text-sm uppercase tracking-widest text-purple-400 font-bold">Alternate Reality</span>
          </div>

          <div className="flex-1 overflow-y-auto p-8 relative z-10">
            {/* Controls */}
            <div className="bg-black/80 border border-border p-6 mb-8 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-primary opacity-50" />
              <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-6">Simulation Parameters</h3>
              
              <div className="space-y-4 mb-8">
                {VARIABLES.map(v => (
                  <label key={v.id} className="flex items-center gap-4 cursor-pointer p-3 border border-border hover:bg-white/5 transition-colors">
                    <input 
                      type="radio" 
                      name="variable" 
                      className="form-radio text-purple-500 bg-transparent border-border focus:ring-purple-500 focus:ring-offset-0"
                      checked={selectedVar.id === v.id}
                      onChange={() => { setSelectedVar(v); setValue(v.default); }}
                    />
                    <div className="flex-1">
                      <div className="font-mono text-sm uppercase text-foreground">{v.label}</div>
                      <div className="text-[10px] text-muted-foreground">{v.unit}</div>
                    </div>
                    {selectedVar.id === v.id && (
                      <div className="w-32 flex items-center gap-2">
                        <input 
                          type="range" 
                          min={v.min} 
                          max={v.max} 
                          value={value}
                          onChange={(e) => setValue(Number(e.target.value))}
                          className="flex-1 h-1 bg-secondary rounded-lg appearance-none cursor-pointer"
                        />
                        <span className="font-mono text-xs text-primary font-bold w-8 text-right">{value}</span>
                      </div>
                    )}
                  </label>
                ))}
              </div>

              <button 
                onClick={handleSimulate}
                disabled={simulateMutation.isPending}
                className="w-full py-4 bg-purple-500/20 text-purple-400 border border-purple-500/50 hover:bg-purple-500/30 transition-colors font-mono uppercase tracking-widest font-bold flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {simulateMutation.isPending ? (
                  <Activity className="w-5 h-5 animate-spin" />
                ) : (
                  <Play className="w-5 h-5" />
                )}
                Run Simulation
              </button>
            </div>

            {/* Results */}
            {result && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="border border-purple-500/30 bg-purple-500/5 p-6"
              >
                <div className="flex justify-between items-start mb-8">
                  <div>
                    <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1">Outcome</h3>
                    <div className={`font-mono text-2xl font-bold uppercase tracking-widest ${
                      result.outcome === 'PREVENTED' ? 'text-green-500' :
                      result.outcome === 'MITIGATED' ? 'text-primary' :
                      result.outcome === 'WORSENED' ? 'text-orange-500' :
                      result.outcome === 'CATASTROPHIC' ? 'text-red-500' : 'text-muted-foreground'
                    }`}>
                      {result.outcome}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <div className="text-[10px] font-mono text-muted-foreground uppercase mb-1">Original Risk</div>
                      <div className="font-mono text-xl">{result.originalRisk}%</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                    <div className="text-center">
                      <div className="text-[10px] font-mono text-purple-400 uppercase mb-1">Simulated Risk</div>
                      <div className="font-mono text-2xl font-bold text-purple-400">{result.simulatedRisk}%</div>
                    </div>
                  </div>
                </div>

                <div className="mb-8">
                  <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                    <Zap className="w-3 h-3 text-purple-500" /> AI Narrative
                  </h3>
                  <p className="text-sm text-foreground/80 leading-relaxed font-mono">
                    {result.narrative}
                  </p>
                </div>

                <div>
                  <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-3">Revised Timeline Diff</h3>
                  <div className="space-y-2">
                    {result.revisedTimeline.map(event => {
                      const originalEvent = timeline.find(e => e.id === event.id);
                      const isDiff = originalEvent && originalEvent.time !== event.time;
                      const isNew = !originalEvent;
                      
                      return (
                        <div key={event.id} className={`p-2 border font-mono text-xs flex justify-between ${
                          isDiff || isNew ? 'border-purple-500/50 bg-purple-500/10' : 'border-border/50 bg-black/40 opacity-60'
                        }`}>
                          <div className="flex items-center gap-3">
                            <span className="text-muted-foreground">{event.time.split('T')[1].substring(0, 5)}</span>
                            <span className="uppercase">{event.title}</span>
                          </div>
                          <span className={event.riskDelta > 0 ? 'text-red-500' : 'text-green-500'}>
                            {event.riskDelta > 0 ? '+' : ''}{event.riskDelta}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
