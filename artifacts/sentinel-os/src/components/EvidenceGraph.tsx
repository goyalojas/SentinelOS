import React from 'react';
import { motion } from 'framer-motion';
import { GraphNode, GraphEdge, GraphNodeType } from '@workspace/api-client-react/src/generated/api.schemas';

interface EvidenceGraphProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  width?: number | string;
  height?: number | string;
}

const TYPE_COLORS: Record<GraphNodeType, string> = {
  SENSOR: '#06b6d4',      // cyan
  WORKER: '#f59e0b',      // amber
  PERMIT: '#a855f7',      // purple
  EQUIPMENT: '#64748b',   // slate
  INCIDENT: '#ef4444',    // red
  ZONE: '#22c55e',        // green
  AGENT: '#3b82f6',       // blue
};

export function EvidenceGraph({ nodes, edges, width = '100%', height = 400 }: EvidenceGraphProps) {
  // Normalize coordinates to fit in 0-100 box for viewBox
  const minX = Math.min(...nodes.map(n => n.x)) - 10;
  const maxX = Math.max(...nodes.map(n => n.x)) + 10;
  const minY = Math.min(...nodes.map(n => n.y)) - 10;
  const maxY = Math.max(...nodes.map(n => n.y)) + 10;
  
  const vBox = `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;

  return (
    <div className="relative bg-black/40 border border-border rounded-sm overflow-hidden" style={{ width, height }}>
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      
      <svg width="100%" height="100%" viewBox={vBox} className="absolute inset-0">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="20" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="hsl(var(--muted-foreground))" opacity={0.5} />
          </marker>
          {nodes.map(n => (
            <filter id={`glow-${n.id}`} key={n.id}>
              <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          ))}
        </defs>

        {/* Edges */}
        {edges.map((edge, i) => {
          const source = nodes.find(n => n.id === edge.source);
          const target = nodes.find(n => n.id === edge.target);
          if (!source || !target) return null;

          return (
            <motion.line
              key={edge.id}
              x1={source.x}
              y1={source.y}
              x2={target.x}
              y2={target.y}
              stroke="hsl(var(--muted-foreground))"
              strokeWidth={edge.weight}
              strokeOpacity={0.3 + (edge.riskPropagation * 0.5)}
              markerEnd="url(#arrow)"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1, delay: i * 0.1 }}
            />
          );
        })}

        {/* Nodes */}
        {nodes.map((node, i) => {
          const color = TYPE_COLORS[node.type];
          const radius = Math.max(3, 2 + (node.riskScore / 10));
          
          return (
            <motion.g 
              key={node.id}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', delay: edges.length * 0.05 + i * 0.05, bounce: 0.4 }}
            >
              <circle
                cx={node.x}
                cy={node.y}
                r={radius}
                fill={color}
                filter={`url(#glow-${node.id})`}
                className={node.type === 'INCIDENT' || node.riskScore > 80 ? 'animate-pulse' : ''}
              />
              <text
                x={node.x}
                y={node.y + radius + 4}
                fontSize="4"
                fill="hsl(var(--foreground))"
                textAnchor="middle"
                className="font-mono"
              >
                {node.label}
              </text>
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}
