'use client';

import React, { useMemo } from 'react';
import ReactFlow, { Background, Controls } from 'reactflow';
import 'reactflow/dist/style.css';

interface CloudFlowDiagramProps {
  activeStep: number;
  serversCount: number;
}

export default function CloudFlowDiagram({ activeStep, serversCount }: CloudFlowDiagramProps) {
  // Define layout node data dynamically
  const nodes = useMemo(() => {
    const defaultStyle = {
      background: '#0f172a',
      border: '1px solid #334155',
      color: '#94a3b8',
      borderRadius: '12px',
      fontSize: '10px',
      fontWeight: 'bold',
      padding: '8px 12px',
      width: 140,
      textAlign: 'center' as const,
      boxShadow: 'none',
      transition: 'all 0.3s ease',
    };

    // Highlight styles
    const highlightCdn = activeStep === 0 ? { border: '2px solid #06b6d4', color: '#06b6d4', boxShadow: '0 0 15px rgba(6, 182, 212, 0.25)', background: '#0e242f' } : {};
    const highlightAlb = activeStep === 1 ? { border: '2px solid #a855f7', color: '#a855f7', boxShadow: '0 0 15px rgba(168, 85, 247, 0.25)', background: '#1e1630' } : {};
    const highlightScale = activeStep === 2 ? { border: '2.5px solid #6366f1', color: '#6366f1', boxShadow: '0 0 20px rgba(99, 102, 241, 0.3)', background: '#161935' } : {};
    const highlightDbS3 = activeStep === 3 ? { border: '2px solid #10b981', color: '#10b981', boxShadow: '0 0 15px rgba(16, 185, 129, 0.25)', background: '#0c221a' } : {};

    return [
      {
        id: 'client',
        type: 'input',
        data: { label: '💻 Client Browser' },
        position: { x: 20, y: 110 },
        style: {
          ...defaultStyle,
          border: '1px solid #6366f1',
          color: '#fff',
          background: '#1e1b4b',
        },
      },
      {
        id: 'cdn',
        data: { label: '⚡ CDN Edge Cache' },
        position: { x: 200, y: 30 },
        style: {
          ...defaultStyle,
          ...highlightCdn,
        },
      },
      {
        id: 'alb',
        data: { label: '🚦 Load Balancer' },
        position: { x: 200, y: 190 },
        style: {
          ...defaultStyle,
          ...highlightAlb,
        },
      },
      {
        id: 'servers',
        data: { label: `⚙️ App Instances (${serversCount} Active)` },
        position: { x: 380, y: 190 },
        style: {
          ...defaultStyle,
          ...highlightScale,
          width: 160,
        },
      },
      {
        id: 'db',
        type: 'output',
        data: { label: '🛢️ SQL DB Cluster' },
        position: { x: 580, y: 130 },
        style: {
          ...defaultStyle,
          ...highlightDbS3,
        },
      },
      {
        id: 's3',
        type: 'output',
        data: { label: '📦 S3 Object Store' },
        position: { x: 580, y: 250 },
        style: {
          ...defaultStyle,
          ...(activeStep === 3 ? { border: '2px solid #f59e0b', color: '#f59e0b', boxShadow: '0 0 15px rgba(245, 158, 11, 0.25)', background: '#241a0b' } : {}),
        },
      },
    ];
  }, [activeStep, serversCount]);

  // Edges connecting topology
  const edges = useMemo(() => {
    const defaultEdgeStyle = { stroke: '#475569', strokeWidth: 1.5 };
    const activeEdgeStyle = (color: string) => ({
      stroke: color,
      strokeWidth: 2.5,
    });

    return [
      {
        id: 'e-client-cdn',
        source: 'client',
        target: 'cdn',
        animated: activeStep === 0,
        style: activeStep === 0 ? activeEdgeStyle('#06b6d4') : defaultEdgeStyle,
      },
      {
        id: 'e-client-alb',
        source: 'client',
        target: 'alb',
        animated: activeStep === 1,
        style: activeStep === 1 ? activeEdgeStyle('#a855f7') : defaultEdgeStyle,
      },
      {
        id: 'e-alb-servers',
        source: 'alb',
        target: 'servers',
        animated: activeStep === 2,
        style: activeStep === 2 ? activeEdgeStyle('#6366f1') : defaultEdgeStyle,
      },
      {
        id: 'e-servers-db',
        source: 'servers',
        target: 'db',
        animated: activeStep === 3,
        style: activeStep === 3 ? activeEdgeStyle('#10b981') : defaultEdgeStyle,
      },
      {
        id: 'e-servers-s3',
        source: 'servers',
        target: 's3',
        animated: activeStep === 3,
        style: activeStep === 3 ? activeEdgeStyle('#f59e0b') : defaultEdgeStyle,
      },
    ];
  }, [activeStep]);

  return (
    <div className="h-[280px] sm:h-[320px] w-full bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-inner">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        nodesConnectable={false}
        nodesDraggable={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        panOnDrag={false}
        preventScrolling={true}
      >
        <Background color="#334155" gap={12} size={1} />
      </ReactFlow>
    </div>
  );
}
