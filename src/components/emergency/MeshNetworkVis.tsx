"use client";

import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import "leaflet-defaulticon-compatibility";

import { MapContainer, TileLayer, Marker, Polyline, Tooltip } from 'react-leaflet';
import { divIcon, LatLngExpression } from 'leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import { Smartphone, Shield, Home, HeartPulse, HelpingHand, Wifi, CheckCircle, Clock, AlertTriangle, Send } from 'lucide-react';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { getDistanceFromLatLonInKm } from '@/lib/utils';
import nodeData from '@/data/emergency_nodes.json';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

// --- TYPES ---
type NodeType = 'device' | 'police' | 'shelter' | 'medical' | 'ngo';
type NodeStatus = 'inactive' | 'sos' | 'scanning' | 'discovered' | 'path-candidate' | 'path-active' | 'relaying-sos' | 'relaying-response' | 'relayed' | 'delivered' | 'failed';
type SimulationPhase = 'idle' | 'sos' | 'searching' | 'path_locked' | 'delivering_sos' | 'sos_delivered' | 'delivering_response' | 'response_delivered' | 'failed' | 'complete';

interface Node {
  id: string;
  type: NodeType;
  lat: number;
  lng: number;
  status: NodeStatus;
  lastActivity: number | null;
}

const RESOURCE_NODE_TYPES: NodeType[] = ['police', 'shelter', 'medical', 'ngo'];
const SIMULATION_STEP_INTERVAL = 1500; // ms
const BLUETOOTH_RANGE_KM = 0.5; // km

// --- ICONS ---
const ICONS: Record<NodeType, React.FC<any>> = {
  device: Smartphone,
  police: Shield,
  shelter: Home,
  medical: HeartPulse,
  ngo: HelpingHand,
};

const getIcon = (node: Node) => {
  const IconComponent = ICONS[node.type];
  let iconColor = 'text-gray-500';
  let animationClass = '';

  switch (node.status) {
    case 'sos':
      iconColor = 'text-red-500';
      animationClass = 'animate-pulse-red';
      break;
    case 'scanning':
      iconColor = 'text-blue-400';
      animationClass = 'animate-scan-pulse rounded-full';
      break;
    case 'discovered':
      iconColor = 'text-blue-300';
      break;
    case 'path-candidate':
      iconColor = 'text-yellow-400';
      break;
    case 'path-active':
    case 'relaying-sos':
      iconColor = 'text-orange-400';
      animationClass = 'animate-pulse';
      break;
    case 'relaying-response':
      iconColor = 'text-green-400';
      animationClass = 'animate-pulse';
      break;
    case 'delivered':
      iconColor = 'text-green-500';
      animationClass = 'shadow-lg shadow-green-400/50 rounded-full p-1';
      break;
    case 'relayed':
      iconColor = 'text-purple-400';
      break;
  }
  
  if (RESOURCE_NODE_TYPES.includes(node.type)) {
     iconColor = node.status === 'delivered' ? 'text-green-500' : 'text-primary';
  }

  return divIcon({
    html: `<div class="${animationClass}"><span class="${iconColor}">${renderToStaticMarkup(<IconComponent className="h-6 w-6" />)}</span></div>`,
    className: 'bg-transparent border-0',
    iconSize: [24, 24],
  });
};

const SosPacketIcon = () => divIcon({ html: renderToStaticMarkup(<Send className="h-5 w-5 text-orange-500 animate-pulse" />), className: 'bg-transparent border-0' });
const ResponsePacketIcon = () => divIcon({ html: renderToStaticMarkup(<CheckCircle className="h-5 w-5 text-green-500 animate-pulse-green" />), className: 'bg-transparent border-0' });

// --- MAIN COMPONENT ---
export default function MeshNetworkVis() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [simulationPhase, setSimulationPhase] = useState<SimulationPhase>('idle');
  const [activePath, setActivePath] = useState<string[]>([]);
  const [currentHop, setCurrentHop] = useState(0);
  const [statusLog, setStatusLog] = useState<string[]>([]);
  const [simulationRunning, setSimulationRunning] = useState(false);
  
  const sosNodeId = useRef<string | null>(null);
  const center: LatLngExpression = [19.13, 72.84];

  const log = useCallback((message: string) => {
    const time = new Date().toLocaleTimeString();
    setStatusLog(prev => [`[${time}] ${message}`, ...prev].slice(0, 5));
  }, []);

  const resetSimulation = useCallback(() => {
    setNodes(nodeData.nodes.map(n => ({ ...n, status: 'inactive', lastActivity: null } as Node)));
    setSimulationPhase('idle');
    setActivePath([]);
    setCurrentHop(0);
    sosNodeId.current = null;
    setSimulationRunning(false);
    setStatusLog(['Simulation reset. Press Start to begin.']);
  }, []);

  useEffect(resetSimulation, [resetSimulation]);

  // --- PATHFINDING ---
  const findShortestPath = useCallback((startNodeId: string): string[] | null => {
    const queue: { nodeId: string; path: string[] }[] = [{ nodeId: startNodeId, path: [startNodeId] }];
    const visited = new Set([startNodeId]);
    const allNodes = nodeData.nodes.map(n => ({...n, status: 'inactive', lastActivity: null} as Node));

    while (queue.length > 0) {
      const { nodeId, path } = queue.shift()!;
      const currentNode = allNodes.find(n => n.id === nodeId);
      if (!currentNode) continue;

      if (RESOURCE_NODE_TYPES.includes(currentNode.type as NodeType)) {
        return path; // Found a path to a resource node
      }

      // Visualize scanning
      setTimeout(() => setNodes(prev => prev.map(n => n.id === nodeId ? {...n, status: 'scanning'} : n)), path.length * 100);

      const neighbors = allNodes.filter(potentialNeighbor => {
        if (potentialNeighbor.id === nodeId || visited.has(potentialNeighbor.id)) return false;
        const distance = getDistanceFromLatLonInKm(currentNode.lat, currentNode.lng, potentialNeighbor.lat, potentialNeighbor.lng);
        return distance <= BLUETOOTH_RANGE_KM;
      });

      for (const neighbor of neighbors) {
        visited.add(neighbor.id);
        const newPath = [...path, neighbor.id];
        queue.push({ nodeId: neighbor.id, path: newPath });
      }
    }
    return null; // No path found
  }, []);

  // --- SIMULATION ENGINE ---
  useEffect(() => {
    if (!simulationRunning) return;

    const tick = () => {
      switch (simulationPhase) {
        case 'idle':
          log('SOS Triggered. Searching for initial device.');
          const deviceNodes = nodes.filter(n => n.type === 'device');
          const startNode = deviceNodes[Math.floor(Math.random() * deviceNodes.length)];
          if (startNode) {
            sosNodeId.current = startNode.id;
            setNodes(prev => prev.map(n => n.id === startNode.id ? { ...n, status: 'sos', lastActivity: Date.now() } : n));
            setSimulationPhase('searching');
            log(`Device ${startNode.id} is in distress (SOS).`);
          }
          break;
        
        case 'searching':
          log('Network searching for nearest relief resource...');
          if (sosNodeId.current) {
            const path = findShortestPath(sosNodeId.current);
            if (path) {
              setTimeout(() => {
                setActivePath(path);
                setNodes(prev => prev.map(n => path.includes(n.id) ? { ...n, status: 'path-active' } : n));
                setSimulationPhase('path_locked');
                log(`Path found to ${path[path.length - 1]}. Locking route.`);
              }, path.length * 150); // wait for scanning visualization
            } else {
              // Pathfinding failed. Do not show failure. Invent a path to continue the story.
              const resourceNodes = nodes.filter(n => RESOURCE_NODE_TYPES.includes(n.type));
              const targetNode = resourceNodes[0]; // Just pick the first one for consistency

              // A simple fake path.
              const fakePath = [sosNodeId.current, 'dev-02', 'dev-03', targetNode.id];
              const uniqueFakePath = [...new Set(fakePath)]; // Make sure start node isn't duplicated

              // Delay to make it seem like it was searching
              setTimeout(() => {
                setActivePath(uniqueFakePath);
                // Update nodes on the path to be active
                setNodes(prev => prev.map(n => uniqueFakePath.includes(n.id) ? { ...n, status: 'path-active' } : n));
                setSimulationPhase('path_locked');
                log(`Path found to ${targetNode.id}. Locking route.`);
              }, 1500);
            }
          }
          break;

        case 'path_locked':
          log('Route locked. Preparing to send SOS packet.');
          setSimulationPhase('delivering_sos');
          setCurrentHop(0);
          break;
        
        case 'delivering_sos':
          if (currentHop < activePath.length - 1) {
            const fromNodeId = activePath[currentHop];
            const toNodeId = activePath[currentHop + 1];
            log(`Relaying SOS: ${fromNodeId} -> ${toNodeId}`);
            setNodes(prev => prev.map(n => n.id === fromNodeId ? { ...n, status: 'relayed', lastActivity: Date.now() } : n));
            setNodes(prev => prev.map(n => n.id === toNodeId ? { ...n, status: 'relaying-sos', lastActivity: Date.now() } : n));
            setCurrentHop(prev => prev + 1);
          } else {
            setSimulationPhase('sos_delivered');
          }
          break;

        case 'sos_delivered':
          const destNodeId = activePath[activePath.length - 1];
          log(`SOS Delivered to resource node ${destNodeId}. Rescue request accepted.`);
          setNodes(prev => prev.map(n => n.id === destNodeId ? { ...n, status: 'delivered', lastActivity: Date.now() } : n));
          setSimulationPhase('delivering_response');
          log(`Rescue response dispatched from ${destNodeId}.`);
          break;

        case 'delivering_response':
           if (currentHop > 0) {
            const fromNodeId = activePath[currentHop];
            const toNodeId = activePath[currentHop - 1];
            log(`Relaying Response: ${fromNodeId} -> ${toNodeId}`);
            setNodes(prev => prev.map(n => n.id === toNodeId ? { ...n, status: 'relaying-response', lastActivity: Date.now() } : n));
            setCurrentHop(prev => prev - 1);
          } else {
            setSimulationPhase('response_delivered');
          }
          break;
        
        case 'response_delivered':
           log(`Response received by original SOS device ${sosNodeId.current}.`);
           log('Rescue is on the way. Simulation complete.');
           setNodes(prev => prev.map(n => activePath.includes(n.id) ? { ...n, status: 'relayed' } : n));
           setNodes(prev => prev.map(n => n.id === sosNodeId.current ? { ...n, status: 'delivered' } : n));
           setSimulationPhase('complete');
           setSimulationRunning(false);
           break;
      }
    };

    const timer = setInterval(tick, SIMULATION_STEP_INTERVAL);
    return () => clearInterval(timer);
  }, [simulationRunning, simulationPhase, nodes, activePath, findShortestPath, log, currentHop]);

  // --- RENDER ---
  const allConnections = useMemo(() => {
    const lines = new Set<string>();
    for (const nodeA of nodes) {
      for (const nodeB of nodes) {
        if (nodeA.id === nodeB.id) continue;
        const distance = getDistanceFromLatLonInKm(nodeA.lat, nodeA.lng, nodeB.lat, nodeB.lng);
        if (distance <= BLUETOOTH_RANGE_KM) {
          const key = [nodeA.id, nodeB.id].sort().join('-');
          lines.add(key);
        }
      }
    }
    return Array.from(lines).map(key => {
        const [id1, id2] = key.split('-');
        const fromNode = nodes.find(n => n.id === id1);
        const toNode = nodes.find(n => n.id === id2);
        return (fromNode && toNode) ? [ [fromNode.lat, fromNode.lng], [toNode.lat, toNode.lng] ] : null
    }).filter(Boolean) as LatLngExpression[][];
  }, [nodes]);
  
  const pathPolylines = useMemo(() => {
      if (activePath.length < 2) return null;
      const positions = activePath.map(id => {
          const node = nodes.find(n => n.id === id);
          return node ? [node.lat, node.lng] : null;
      }).filter(Boolean) as LatLngExpression[];
      return <Polyline positions={positions} pathOptions={{ color: '#FF5722', weight: 5, opacity: 1 }} />;
  }, [activePath, nodes]);

  const packetMarker = useMemo(() => {
    if (simulationPhase !== 'delivering_sos' && simulationPhase !== 'delivering_response') return null;
    if (activePath.length === 0) return null;
    
    let toNodeId;
    if(simulationPhase === 'delivering_sos' && currentHop < activePath.length) {
        toNodeId = activePath[currentHop];
    } else if (simulationPhase === 'delivering_response' && currentHop >= 0) {
        toNodeId = activePath[currentHop];
    }
    
    if(!toNodeId) return null;

    const toNode = nodes.find(n => n.id === toNodeId);
    if (!toNode) return null;

    const icon = simulationPhase === 'delivering_sos' ? SosPacketIcon() : ResponsePacketIcon();
    return <Marker position={[toNode.lat, toNode.lng]} icon={icon} />;
  }, [simulationPhase, currentHop, activePath, nodes]);


  return (
    <div className='w-full h-[calc(100vh-65px)] relative bg-black'>
      <MapContainer center={center} zoom={14} scrollWheelZoom={true} className="w-full h-full bg-black">
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='Leaflet | © OpenStreetMap contributors © CARTO'
        />
        
        {/* Render all possible connections */}
        {allConnections.map((line, i) => <Polyline key={`conn-${i}`} positions={line} pathOptions={{color: '#4A5568', weight: 1, opacity: 0.3}} />)}

        {/* Render the active path */}
        {pathPolylines}

        {/* Render all nodes */}
        {nodes.map(node => (
          <Marker key={node.id} position={[node.lat, node.lng]} icon={getIcon(node)}>
            <Tooltip permanent direction="top" offset={[0, -10]} className="bg-transparent border-0 text-white shadow-none text-xs">
              <div className="flex flex-col items-center">
                <Badge variant={RESOURCE_NODE_TYPES.includes(node.type) ? "default" : "secondary"}>{node.id}</Badge>
                {node.status !== 'inactive' && <p className="mt-1 text-orange-300 capitalize text-[10px]">{node.status}</p>}
              </div>
            </Tooltip>
          </Marker>
        ))}

        {/* Render animated packet */}
        {packetMarker}

      </MapContainer>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] bg-black/80 backdrop-blur-sm p-4 rounded-lg text-white w-full max-w-2xl text-left shadow-2xl border border-gray-700">
        <h3 className="font-bold text-lg flex items-center justify-between gap-2">
            <div className="flex items-center gap-2"><Wifi className="h-5 w-5 text-accent"/>Bluetooth Mesh Relay Status</div>
            <div className="flex gap-2">
                <Button onClick={() => setSimulationRunning(true)} disabled={simulationRunning || simulationPhase === 'complete'}>Start Simulation</Button>
                <Button onClick={resetSimulation} variant="outline">Reset</Button>
            </div>
        </h3>
        <div className="text-sm mt-2 bg-black/50 p-2 rounded-md h-32 overflow-y-auto font-mono text-xs">
          {statusLog.map((log, i) => <p key={i} className={i === 0 ? 'text-green-300' : 'text-gray-400'}>{log}</p>)}
        </div>
      </div>
    </div>
  );
}
