import { Link, useLocation } from "wouter";
import { Activity, ShieldAlert, Shield, Map, Search, Cpu } from "lucide-react";
import { ReactNode } from "react";
import { motion } from "framer-motion";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Mission Control", icon: Activity },
    { href: "/incidents", label: "Incidents", icon: ShieldAlert },
    { href: "/permits", label: "Permits", icon: Shield },
  ];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-16 lg:w-64 border-r border-border bg-sidebar flex flex-col justify-between transition-all duration-300 z-10 shrink-0">
        <div>
          <div className="h-16 flex items-center justify-center lg:justify-start lg:px-6 border-b border-border">
            <Link href="/" className="flex items-center gap-3 cursor-pointer group">
              <div className="relative flex items-center justify-center h-8 w-8 rounded bg-primary/10 border border-primary/30 group-hover:border-primary/60 transition-colors">
                <Cpu className="h-5 w-5 text-primary group-hover:text-primary-foreground transition-colors relative z-10" />
                <div className="absolute inset-0 bg-primary/20 blur-md opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <span className="hidden lg:block font-bold text-lg tracking-widest uppercase text-foreground">
                S-OS
              </span>
            </Link>
          </div>
          
          <nav className="p-2 lg:p-4 space-y-2 mt-4">
            {navItems.map((item) => {
              const isActive = location === item.href || 
                               (item.href !== '/' && location.startsWith(item.href));
              const Icon = item.icon;
              
              return (
                <Link key={item.href} href={item.href}>
                  <div className={`flex items-center gap-3 px-3 py-3 rounded-sm cursor-pointer transition-all ${
                    isActive 
                      ? "bg-primary/10 border border-primary/30 text-primary" 
                      : "text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent"
                  }`}>
                    <Icon className={`h-5 w-5 ${isActive ? "drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]" : ""}`} />
                    <span className="hidden lg:block font-mono text-sm tracking-wide">
                      {item.label}
                    </span>
                    {isActive && (
                      <motion.div 
                        layoutId="sidebar-active-indicator" 
                        className="absolute left-0 w-1 h-8 bg-primary rounded-r"
                      />
                    )}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
        
        <div className="p-4 border-t border-border flex flex-col items-center lg:items-start">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.8)] mb-2" />
          <div className="hidden lg:block text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
            System Online
            <br/>Node: Alpha-7
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <div className="scan-line" />
        {children}
      </main>
    </div>
  );
}
