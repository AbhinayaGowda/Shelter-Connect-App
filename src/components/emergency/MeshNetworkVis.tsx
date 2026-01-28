"use client";

import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import "leaflet-defaulticon-compatibility";

import { MapContainer, TileLayer, Marker, Polyline, Tooltip } from 'react-leaflet';
import { divIcon, LatLngExpression } from 'leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import { Smartphone, ShieldCheck, Wifi, Rss } from 'lucide-react';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { getDistanceFromLatLonInKm } from '@/lib/utils';
import nodeData from '@/data/emergency_nodes.json';
import { Button } from '../ui/button';

type NodeType = 'device' | 'authority';
type NodeStatus = 'inactive' | 'sos' | 'discovered' | 'relaying' | 'relayed' | 'delivered' | 'failed';

interface Node {
  id: string;
  type: NodeType;
  lat: number;
  lng: number;
  status: NodeStatus;
}

interface Message {
  path: string[];
  status: 'sending' | 'delivered' | 'failed';
  currentNode: string;
}

const SIMULATION_STEP_INTERVAL = 2000; // ms
const BLUETOOTH_RANGE_KM = 0.5; // km

const getIcon = (node: Node) => {
  const iconProps = {
    className: `transition-all duration-500`
  };
  let containerClasses = "transition-all duration-500 ";

  switch (node.status) {
    case 'sos':
      iconProps.className += ' text-red-500 animate-pulse-red';
      break;
    case 'discovered':
      iconProps.className += ' text-blue-400';
      break;
    case 'relaying':
      iconProps.className += ' text-yellow-400';
      break;
    case 'relayed':
      iconProps.className += ' text-green-500';
      break;
    case 'delivered':
      iconProps.className += ' text-green-300';
      containerClasses += ' shadow-lg shadow-green-400/50';
      break;
    case 'inactive':
    default:
      iconProps.className += ' text-gray-500';
      break;
  }

  const icon = node.type === 'authority' 
    ? <ShieldCheck {...iconProps} /> 
    : <Smartphone {...iconProps} />;

  return divIcon({
    html: `<div class="${containerClasses}">${renderToStaticMarkup(icon)}</div>`,
    className: 'bg-transparent border-0',
    iconSize: [24, 24],
  });
};

const PacketIcon = () => divIcon({
    html: renderToStaticMarkup(<Rss className="h-5 w-5 text-accent animate-pulse" />),
    className: 'bg-transparent border-0',
    iconSize: [20, 20],
});


export default function MeshNetworkVis() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [message, setMessage] = useState<Message | null>(null);
  const [simulationRunning, setSimulationRunning] = useState(false);
  
  const center: LatLngExpression = [19.13, 72.84];

  const resetSimulation = useCallback(() => {
    setNodes(nodeData.nodes.map(n => ({...n, status: 'inactive'} as Node)));
    setMessage(null);
    setSimulationRunning(false);
  }, []);

  useEffect(() => {
    resetSimulation();
  }, [resetSimulation]);
  
  useEffect(() => {
    if (!simulationRunning) return;

    const timer = setInterval(() => {
      setNodes(prevNodes => {
        let newNodes = [...prevNodes];
        
        // Step 1: Start SOS if not started
        if (!message) {
          const sosNodeIndex = Math.floor(Math.random() * newNodes.filter(n => n.type === 'device').length);
          const sosNode = newNodes[sosNodeIndex];
          if(sosNode){
            sosNode.status = 'sos';
            setMessage({ path: [sosNode.id], currentNode: sosNode.id, status: 'sending' });
          }
          return newNodes;
        }

        if (message.status !== 'sending') {
          clearInterval(timer);
          return prevNodes;
        }
        
        // Step 2: Discover new nodes
        const activeNodes = newNodes.filter(n => n.status === 'sos' || n.status === 'relaying');
        activeNodes.forEach(activeNode => {
          newNodes.forEach(potentialNode => {
            if (potentialNode.status === 'inactive') {
              const distance = getDistanceFromLatLonInKm(activeNode.lat, activeNode.lng, potentialNode.lat, potentialNode.lng);
              if (distance <= BLUETOOTH_RANGE_KM) {
                potentialNode.status = 'discovered';
              }
            }
          });
        });
        
        // Step 3: Find next hop and relay message
        const currentNode = newNodes.find(n => n.id === message.currentNode);
        if (!currentNode) return newNodes;

        // Find nearest discovered node not already in path
        const potentialNextHops = newNodes
          .filter(n => (n.status === 'discovered' || n.type === 'authority') && !message.path.includes(n.id))
          .map(n => ({
            ...n,
            distance: getDistanceFromLatLonInKm(currentNode.lat, currentNode.lng, n.lat, n.lng)
          }))
          .filter(n => n.distance < BLUETOOTH_RANGE_KM)
          .sort((a,b) => a.distance - b.distance);
        
        const nextHop = potentialNextHops[0];

        if (nextHop) {
          setMessage(prev => prev ? ({...prev, path: [...prev.path, nextHop.id], currentNode: nextHop.id}) : null);
          const currentRelayNode = newNodes.find(n => n.id === currentNode.id);
          if (currentRelayNode) currentRelayNode.status = 'relayed';

          const nextHopNode = newNodes.find(n => n.id === nextHop.id);
          if(nextHopNode) {
            if (nextHopNode.type === 'authority') {
              nextHopNode.status = 'delivered';
              setMessage(prev => prev ? ({ ...prev, status: 'delivered' }) : null);
            } else {
              nextHopNode.status = 'relaying';
            }
          }
        } else {
           setMessage(prev => prev ? ({ ...prev, status: 'failed' }) : null);
        }
        
        return newNodes;
      });
    }, SIMULATION_STEP_INTERVAL);

    return () => clearInterval(timer);
  }, [message, simulationRunning]);
  
  const pathLines = useMemo(() => {
    if (!message || message.path.length < 2) return [];
    const lines = [];
    for (let i = 0; i < message.path.length - 1; i++) {
      const fromNode = nodes.find(n => n.id === message.path[i]);
      const toNode = nodes.find(n => n.id === message.path[i+1]);
      if (fromNode && toNode) {
        lines.push({from: [fromNode.lat, fromNode.lng], to: [toNode.lat, toNode.lng]});
      }
    }
    return lines;
  }, [message, nodes]);

  const packetPosition = useMemo((): LatLngExpression | null => {
    if (!message || message.path.length < 2) return null;
    const fromNode = nodes.find(n => n.id === message.path[message.path.length - 2]);
    const toNode = nodes.find(n => n.id === message.path[message.path.length - 1]);
    if (fromNode && toNode) {
       return [toNode.lat, toNode.lng];
    }
    return null;
  }, [message, nodes]);

  const statusText = () => {
    if (!simulationRunning) return "Simulation paused. Press Start to begin.";
    if (!message) return "Starting SOS...";
    switch(message.status){
        case 'sending': return "SOS signal is being relayed through the mesh network...";
        case 'delivered': return "Success! Emergency message delivered to an authority node.";
        case 'failed': return "Failed: No nearby devices to relay the signal. Retrying...";
    }
  }

  return (
    <div className='w-full h-[calc(100vh-200px)] relative'>
      <MapContainer center={center} zoom={14} scrollWheelZoom={true} className="w-full h-full rounded-lg bg-black">
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />
        {nodes.map(node => (
          <Marker key={node.id} position={[node.lat, node.lng]} icon={getIcon(node)}>
            <Tooltip permanent direction="top" offset={[0, -10]} className="bg-transparent border-0 text-white shadow-none text-xs">
                {node.id}
            </Tooltip>
          </Marker>
        ))}
        {pathLines.map((line, i) => (
            <Polyline key={i} positions={[line.from, line.to]} pathOptions={{color: '#FF5722', weight: 2, dashArray: '5, 5' }} />
        ))}
         {packetPosition && message?.status === 'sending' && (
             <Marker position={packetPosition} icon={PacketIcon()} />
         )}
      </MapContainer>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] bg-black/70 p-4 rounded-lg text-white w-full max-w-md text-center shadow-2xl">
        <h3 className="font-bold text-lg flex items-center justify-center gap-2"><Wifi className="h-5 w-5"/>Bluetooth Mesh Relay Status</h3>
        <p className="text-sm mt-1">{statusText()}</p>
        <div className="flex gap-2 mt-4 justify-center">
            <Button onClick={() => setSimulationRunning(true)} disabled={simulationRunning}>Start Simulation</Button>
            <Button onClick={resetSimulation} variant="outline">Reset</Button>
        </div>
      </div>
    </div>
  );
}
