import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Plus, FileText } from 'lucide-react';
import { useListPermits } from '@workspace/api-client-react';

const STATUS_STYLES = {
  ACTIVE: 'border-primary bg-primary/10 text-primary',
  PENDING: 'border-amber-500 bg-amber-500/10 text-amber-500',
  SUSPENDED: 'border-orange-500 bg-orange-500/10 text-orange-500',
  COMPLETED: 'border-green-500 bg-green-500/10 text-green-500',
  CANCELLED: 'border-red-500 bg-red-500/10 text-red-500',
};

export default function Permits() {
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  
  const { data: permits } = useListPermits(
    filterStatus === 'ALL' ? undefined : { status: filterStatus },
    { query: { refetchInterval: 10000 } }
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-background overflow-hidden relative">
      <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none" />
      
      <div className="shrink-0 p-6 border-b border-border bg-sidebar/80 backdrop-blur-md relative z-10">
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-mono font-bold tracking-tight uppercase flex items-center gap-3">
              <Shield className="w-8 h-8 text-primary" />
              Permit Intelligence
            </h1>
            <p className="text-muted-foreground font-mono text-sm mt-2 tracking-wider">
              Active authorizations and personnel assignments
            </p>
          </div>
          
          <div className="flex gap-4">
            <div className="flex bg-black/40 border border-border rounded-sm overflow-hidden p-1 font-mono text-xs">
              {['ALL', 'ACTIVE', 'PENDING', 'SUSPENDED'].map(status => (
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
            
            <button className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-mono text-xs uppercase tracking-widest hover:bg-primary/90 transition-colors">
              <Plus className="w-4 h-4" />
              Issue Permit
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 relative z-10">
        {!permits || permits.length === 0 ? (
           <div className="flex flex-col items-center justify-center mt-20">
             <FileText className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
             <div className="font-mono text-sm text-muted-foreground uppercase tracking-widest">No permits found</div>
           </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            <AnimatePresence>
              {permits.map((permit, i) => (
                <motion.div
                  key={permit.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-black/60 border border-border p-5 flex flex-col relative overflow-hidden group hover:border-primary/50 transition-colors"
                >
                  <div className={`absolute top-0 right-0 p-2 text-[10px] font-mono font-bold uppercase tracking-widest border-l border-b ${STATUS_STYLES[permit.status as keyof typeof STATUS_STYLES]}`}>
                    {permit.status}
                  </div>
                  
                  <div className="text-[10px] font-mono text-muted-foreground mb-1 uppercase tracking-widest">
                    ID: PRM-{permit.id.toString().padStart(4, '0')}
                  </div>
                  <h3 className="font-mono text-lg font-bold uppercase mb-2 pr-16 group-hover:text-primary transition-colors">
                    {permit.title}
                  </h3>
                  
                  <div className="bg-white/5 border border-white/10 p-3 mb-4 mt-2">
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {permit.workDescription}
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mt-auto border-t border-border pt-4">
                    <div>
                      <div className="text-[9px] font-mono text-muted-foreground uppercase tracking-widest mb-1">Zone</div>
                      <div className="font-mono text-sm truncate">{permit.zoneName}</div>
                    </div>
                    <div>
                      <div className="text-[9px] font-mono text-muted-foreground uppercase tracking-widest mb-1">Valid Until</div>
                      <div className="font-mono text-sm text-primary">
                        {permit.validTo.replace('T', ' ').substring(0, 16)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-mono text-muted-foreground uppercase tracking-widest mb-1">Issued By</div>
                      <div className="font-mono text-sm truncate">{permit.issuedBy}</div>
                    </div>
                    <div>
                      <div className="text-[9px] font-mono text-muted-foreground uppercase tracking-widest mb-1">Personnel</div>
                      <div className="font-mono text-sm">{permit.workerIds?.length || 0} assigned</div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
