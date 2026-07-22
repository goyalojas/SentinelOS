import { Link } from "wouter";
import { AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function NotFound() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="bg-grid absolute inset-0 opacity-10 pointer-events-none" />
      
      <div className="relative z-10 flex flex-col items-center max-w-md text-center">
        <div className="relative w-48 h-48 mb-8 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-destructive/30 radar-sweep" />
          <div className="absolute inset-4 rounded-full border border-destructive/20" />
          <div className="absolute inset-12 rounded-full border border-destructive/10" />
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", bounce: 0.5 }}
            className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center border border-destructive/50"
          >
            <AlertCircle className="w-8 h-8 text-destructive animate-pulse" />
          </motion.div>
        </div>
        
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <h1 className="text-4xl font-bold font-mono text-destructive mb-2 tracking-widest uppercase">
            Signal Lost
          </h1>
          <p className="text-muted-foreground font-mono mb-8 uppercase tracking-wider text-sm">
            Node coordinates unrecognized or disconnected
          </p>
          
          <Link href="/">
            <button className="px-6 py-3 border border-primary/50 text-primary font-mono hover:bg-primary/10 transition-colors uppercase tracking-widest text-sm relative overflow-hidden group">
              <span className="relative z-10">Return to Mission Control</span>
              <div className="absolute inset-0 bg-primary/10 transform translate-y-full group-hover:translate-y-0 transition-transform" />
            </button>
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
