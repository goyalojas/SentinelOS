import React from 'react';
import { motion } from 'framer-motion';

interface RiskGaugeProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  showValue?: boolean;
}

export function RiskGauge({ 
  value, 
  size = 120, 
  strokeWidth = 10,
  label,
  showValue = true
}: RiskGaugeProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const dashoffset = circumference - (value / 100) * circumference;

  let color = 'hsl(var(--primary))'; // Cyan < 30
  let glowColor = 'rgba(6, 182, 212, 0.4)';
  let isCritical = false;

  if (value >= 80) {
    color = 'hsl(var(--destructive))'; // Red
    glowColor = 'rgba(239, 68, 68, 0.6)';
    isCritical = true;
  } else if (value >= 60) {
    color = 'hsl(14, 90%, 55%)'; // Orange-red
    glowColor = 'rgba(249, 115, 22, 0.4)';
  } else if (value >= 30) {
    color = 'hsl(var(--accent))'; // Amber
    glowColor = 'rgba(245, 158, 11, 0.4)';
  }

  return (
    <div className="relative flex flex-col items-center justify-center font-mono">
      <div className={`relative ${isCritical ? 'animate-pulse' : ''}`} style={{ width: size, height: size }}>
        {/* Background Circle */}
        <svg width={size} height={size} className="transform -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="hsl(var(--muted))"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Progress Circle */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashoffset }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            style={{ 
              strokeDasharray: circumference,
              filter: `drop-shadow(0 0 6px ${glowColor})`
            }}
          />
        </svg>
        
        {/* Value Text */}
        {showValue && (
          <div className="absolute inset-0 flex items-center justify-center flex-col">
            <span className="text-2xl font-bold" style={{ color: value >= 80 ? 'hsl(var(--destructive))' : 'hsl(var(--foreground))' }}>
              {Math.round(value)}<span className="text-sm opacity-50">%</span>
            </span>
          </div>
        )}
      </div>
      
      {label && (
        <div className="mt-2 text-xs uppercase tracking-widest text-muted-foreground text-center">
          {label}
        </div>
      )}
    </div>
  );
}
