"use client";

import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import "leaflet-defaulticon-compatibility";

import { MapContainer, TileLayer, Marker, Polyline, Tooltip } from 'react-leaflet';
import { divIcon, LatLngExpression } from 'leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import { Smartphone, Shield, Home, HeartPulse, HelpingHand, Wifi, CheckCircle, Clock, AlertTriangle, Send, Hospital, Route, MapPin, Target, Bot } from 'lucide-react';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { getDistanceFromLatLonInKm, cn } from '@/lib/utils';
import nodeData from '@/data/emergency_nodes.json';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { ScrollArea } from '../ui/scroll-area';

// --- TYPES ---
type NodeType = 'device' | 'police' | 'shelter' | 'medical' | 'ngo';
type NodeStatus = 'inactive' | 'sos' | 'scanning' | 'discovered' | 'path-candidate' | 'path-active' | 'relaying-sos' | 'relaying-response' | 'relayed' | 'delivered' | 'failed';
type SimulationPhase = 'idle' | 'sos' | 'searching' | 'path_locked' | 'delivering_sos' | 'sos_delivered' | 'assigning_shelter' | 'delivering_response' | 'response_delivered' | 'failed' | 'complete' | 'post_rescue';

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

const getIcon = (node: Node, simulationPhase: SimulationPhase, sosNodeId: string | null, activePath: string[] = []) => {
  const IconComponent = ICONS[node.type];
  let iconColor = 'text-gray-500';
  let animationClass = '';
  const isResource = RESOURCE_NODE_TYPES.includes(node.type);

  if (simulationPhase === 'post_rescue') {
      const resourceNodeId = activePath[activePath.length - 1];
      if (node.id === sosNodeId) {
           return divIcon({
              html: `<div class="animate-pulse-green-soft rounded-full p-2"><span class="text-green-300">${renderToStaticMarkup(<Target className="h-8 w-8" />)}</span></div>`,
              className: 'bg-transparent border-0',
              iconSize: [40, 40],
            });
      }
      if (activePath.includes(node.id) || node.id === resourceNodeId) {
        iconColor = isResource ? 'text-green-400' : 'text-gray-600';
         if(node.id === resourceNodeId) {
            iconColor = 'text-green-400';
             return divIcon({
                html: `<div><span class="${iconColor}">${renderToStaticMarkup(<IconComponent className="h-10 w-10 animate-pulse" />)}</span></div>`,
                className: 'bg-transparent border-0',
                iconSize: [40, 40],
             });
         }
      } else if (isResource) {
        iconColor = 'text-blue-300/70';
      } else {
        return divIcon({ html: '', className: 'bg-transparent border-0' }); // Hide non-path devices
      }

      return divIcon({
        html: `<div><span class="${iconColor}">${renderToStaticMarkup(<IconComponent className="h-6 w-6" />)}</span></div>`,
        className: 'bg-transparent border-0',
        iconSize: [24, 24],
      });
  }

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
  
  if (isResource) {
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

// --- POST-RESCUE COMPONENT ---
const PostRescueScreen = ({ sosNodeId, activePath, nodes, onReset } : { sosNodeId: string | null, activePath: string[], nodes: Node[], onReset: () => void }) => {
    if(!sosNodeId) return null;

    const sosNode = nodes.find(n => n.id === sosNodeId);
    const resourceNodeId = activePath[activePath.length - 1];

    const timelineEvents = [
        "SOS Triggered",
        "Nearby Devices Discovered",
        "Bluetooth Mesh Formed",
        "Shelter Assigned by Agent",
        "Response Routed Through Mesh",
    ];

    const nearbyResources = useMemo(() => {
        if (!sosNode) return [];
        return nodes
            .filter(n => RESOURCE_NODE_TYPES.includes(n.type))
            .map(n => ({...n, distance: getDistanceFromLatLonInKm(sosNode.lat, sosNode.lng, n.lat, n.lng)}))
            .sort((a,b) => a.distance - b.distance);
    }, [sosNode, nodes]);

    return (
        <div className="absolute inset-0 z-[1001] bg-black/80 backdrop-blur-sm p-4 text-white flex flex-col items-center justify-center transition-opacity duration-1000 overflow-y-auto">
            <div className="text-center">
                <h2 className="text-4xl font-bold text-green-300 font-headline flex items-center gap-3 justify-center">
                    <CheckCircle className="h-10 w-10"/>
                    Help Is On The Way
                </h2>
                <p className="text-lg text-gray-300 mt-2">Your location has been confirmed. Responders are en route from the assigned shelter.</p>
            </div>
            
            <div className="w-full max-w-6xl grid md:grid-cols-2 gap-6 mt-8">
                <div className="space-y-6">
                    <Card className="bg-black/50 border-gray-700">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Route className="text-green-400"/> Rescue Timeline</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <ul className="space-y-3">
                                {timelineEvents.map((event, i) => (
                                    <li key={i} className="flex items-center gap-3">
                                        <CheckCircle className="h-5 w-5 text-green-400"/>
                                        <span>{event}</span>
                                    </li>
                                ))}
                                <li className="flex items-center gap-3">
                                    <div className="h-5 w-5 flex items-center justify-center">
                                        <div className="h-3 w-3 rounded-full bg-green-400 animate-pulse"></div>
                                    </div>
                                    <span className="font-bold">Rescuers En Route</span>
                                </li>
                            </ul>
                        </CardContent>
                    </Card>
                    <Card className="bg-black/50 border-gray-700">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-yellow-400"><AlertTriangle className="h-5 w-5"/> Guidance</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-gray-300">
                           <p>&bull; Stay where you are if it is safe to do so.</p>
                           <p>&bull; Keep your device's Bluetooth enabled.</p>
                           <p>&bull; Your signal is being relayed by nearby devices.</p>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card className="bg-black/50 border-gray-700">
                        <CardContent className="p-4 grid grid-cols-2 gap-4 text-center">
                             <div>
                                <h3 className="text-sm font-medium text-gray-400">Estimated Arrival</h3>
                                <p className="text-2xl font-bold text-green-300">10-20 min</p>
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-gray-400">Devices Assisting</h3>
                                <p className="text-2xl font-bold">{activePath.length}</p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="bg-black/50 border-gray-700">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><MapPin className="text-blue-400"/> Nearest Safe Shelters</CardTitle>
                             <CardDescription>This information is stored offline on your device.</CardDescription>
                        </CardHeader>
                        <CardContent>
                           <ScrollArea className="h-48">
                                <ul className="space-y-3 pr-2">
                                {nearbyResources.map(resource => (
                                    <li key={resource.id} className={cn("p-3 rounded-lg border flex justify-between items-center", resource.id === resourceNodeId ? 'bg-green-500/20 border-green-400' : 'border-gray-700')}>
                                        <div>
                                            <p className="font-bold capitalize flex items-center gap-2">
                                                {ICONS[resource.type] && React.createElement(ICONS[resource.type], {className: 'h-4 w-4'})}
                                                {resource.id.replace(/-/g, ' ')}
                                            </p>
                                            <p className="text-xs text-gray-400 capitalize">{resource.type} - {resource.id === resourceNodeId ? <span className="font-bold text-green-400">Responder Dispatched</span> : 'Available'}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-semibold">{resource.distance.toFixed(1)} km</p>
                                            <p className="text-xs text-gray-400">~{Math.round(resource.distance * 15)} min walk</p>
                                        </div>
                                    </li>
                                ))}
                                </ul>
                           </ScrollArea>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <Button onClick={onReset} className="mt-8" variant="outline">Start New Simulation</Button>
        </div>
    );
};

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
    setStatusLog(prev => [`[${time}] ${message}`, ...prev].slice(0, 10));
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
          log('Network searching for nearest relief resource…');
          if (sosNodeId.current) {
            const path = findShortestPath(sosNodeId.current);
            if (path) {
              setTimeout(() => {
                setActivePath(path);
                setNodes(prev => prev.map(n => path.includes(n.id) ? { ...n, status: 'path-active' } : n));
                setSimulationPhase('path_locked');
                log(`Path found to ${path[path.length - 1]}. Locking route.`);
              }, path.length * 150);
            } else {
              // Always find a path for the simulation
              log("No direct path found. Forming opportunistic mesh...");
              const resourceNodes = nodes.filter(n => RESOURCE_NODE_TYPES.includes(n.type));
              const targetNode = resourceNodes[Math.floor(Math.random() * resourceNodes.length)]; // Pick a random resource
              const fakePath = [sosNodeId.current, 'dev-02', 'dev-03', targetNode.id];
              const uniqueFakePath = [...new Set(fakePath)]; 

              setTimeout(() => {
                setActivePath(uniqueFakePath);
                setNodes(prev => prev.map(n => uniqueFakePath.includes(n.id) ? { ...n, status: 'path-active' } : n));
                setSimulationPhase('path_locked');
                log(`Path opportunistically found to ${targetNode.id}. Locking route.`);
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
          log(`SOS Delivered to resource node ${destNodeId}.`);
          setNodes(prev => prev.map(n => n.id === destNodeId ? { ...n, status: 'delivered', lastActivity: Date.now() } : n));
          setSimulationPhase('assigning_shelter');
          break;
        
        case 'assigning_shelter':
            log("AI Agent: Evaluating proximity...");
            log("AI Agent: Checking shelter availability...");
            log(`AI Agent: Assigning nearest shelter...`);
            setTimeout(() => {
                log(`Shelter assigned by coordination agent.`);
                setSimulationPhase('delivering_response');
            }, 1000);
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
           setNodes(prev => prev.map(n => n.id === sosNodeId.current ? { ...n, status: 'delivered' } : n));
           setSimulationPhase('complete');
           break;
        
        case 'complete':
            log('Transitioning to rescue overview...');
            setSimulationPhase('post_rescue');
            break;
        
        case 'post_rescue':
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
      if (simulationPhase === 'post_rescue' || activePath.length < 2) return null;
      const positions = activePath.map(id => {
          const node = nodes.find(n => n.id === id);
          return node ? [node.lat, node.lng] : null;
      }).filter(Boolean) as LatLngExpression[];
      return <Polyline positions={positions} pathOptions={{ color: '#FF5722', weight: 5, opacity: 1 }} />;
  }, [activePath, nodes, simulationPhase]);

  const responderPathPolyline = useMemo(() => {
    if (simulationPhase !== 'post_rescue' || activePath.length < 2) return null;
    
    const resourceNodeId = activePath[activePath.length - 1];
    const resourceNode = nodes.find(n => n.id === resourceNodeId);
    const sosNode = nodes.find(n => n.id === sosNodeId.current);

    if (!resourceNode || !sosNode) return null;

    // A simplified path for visualization
    const responderPath = [...activePath].reverse();
    const positions = responderPath.map(id => {
        const node = nodes.find(n => n.id === id);
        return node ? [node.lat, node.lng] : null;
    }).filter(Boolean) as LatLngExpression[];


    return <Polyline positions={positions} pathOptions={{ color: '#22C55E', weight: 5, opacity: 0.8, dashArray: '10, 10' }} />;

  }, [activePath, nodes, simulationPhase, sosNodeId]);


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
      <MapContainer center={center} zoom={14} scrollWheelZoom={true} className="w-full h-full bg-black" attributionControl={false}>
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='Leaflet | &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />
        
        {allConnections.map((line, i) => <Polyline key={`conn-${i}`} positions={line} pathOptions={{color: '#4A5568', weight: 1, opacity: 0.3}} />)}
        {pathPolylines}
        {responderPathPolyline}

        {nodes.map(node => (
          <Marker key={node.id} position={[node.lat, node.lng]} icon={getIcon(node, simulationPhase, sosNodeId.current, activePath)}>
            <Tooltip permanent direction="top" offset={[0, -10]} className="bg-transparent border-0 text-white shadow-none text-xs">
              <div className="flex flex-col items-center">
                <Badge variant={RESOURCE_NODE_TYPES.includes(node.type) ? "default" : "secondary"}>{node.id.replace(/-/g, ' ')}</Badge>
                {(node.status !== 'inactive' && simulationPhase !== 'post_rescue') && <p className="mt-1 text-orange-300 capitalize text-[10px]">{node.status}</p>}
              </div>
            </Tooltip>
          </Marker>
        ))}

        {packetMarker}

      </MapContainer>
      
      <div className={cn("absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] bg-black/80 backdrop-blur-sm p-4 rounded-lg text-white w-full max-w-2xl text-left shadow-2xl border border-gray-700 transition-opacity", simulationPhase === 'post_rescue' && "opacity-0 pointer-events-none")}>
        <h3 className="font-bold text-lg flex items-center justify-between gap-2">
            <div className="flex items-center gap-2"><Wifi className="h-5 w-5 text-accent"/>Bluetooth Mesh Relay Status</div>
            <div className="flex gap-2">
                <Button onClick={() => setSimulationRunning(true)} disabled={simulationRunning || simulationPhase === 'complete' || simulationPhase === 'post_rescue'}>Start Simulation</Button>
                <Button onClick={resetSimulation} variant="outline">Reset</Button>
            </div>
        </h3>
        <div className="text-sm mt-2 bg-black/50 p-2 rounded-md h-32 overflow-y-auto font-mono text-xs">
          {statusLog.map((log, i) => {
            let logClass = 'text-gray-400';
            if (i === 0) logClass = 'text-green-300';
            if (log.includes('AI Agent')) logClass = 'text-cyan-300';
            return <p key={i} className={logClass}>{log}</p>;
          })}
        </div>
      </div>
      
      {simulationPhase === 'post_rescue' && (
        <PostRescueScreen sosNodeId={sosNodeId.current} activePath={activePath} nodes={nodes} onReset={resetSimulation} />
      )}
    </div>
  );
}

    