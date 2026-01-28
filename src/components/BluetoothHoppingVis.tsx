"use client";

import { useAppContext } from "@/contexts/AppContext";
import { Rss, CheckCircle, AlertCircle, Smartphone, Server } from 'lucide-react';

export default function BluetoothHoppingVis() {
  const { bluetoothQueue } = useAppContext();
  const activePacket = bluetoothQueue.find(p => p.status === 'hopping' || p.status === 'queued');
  const totalHops = 3;

  return (
    <div className="bg-black/20 rounded-lg p-3 w-full md:w-64 text-sm">
      <div className="flex items-center gap-2 mb-2">
        <Rss className="h-4 w-4 animate-pulse" />
        <h3 className="font-bold">Bluetooth Mesh Relay</h3>
      </div>
      {activePacket ? (
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <p>Packet: <span className="font-mono">{activePacket.token.id}</span></p>
            <p className="capitalize font-semibold text-accent">{activePacket.status}...</p>
          </div>
          <div className="flex items-center justify-between text-xs px-1 text-gray-400">
            <Smartphone className="h-5 w-5" />
            <Smartphone className="h-5 w-5" />
            <Smartphone className="h-5 w-5" />
            <Server className="h-5 w-5" />
          </div>
          <div className="w-full bg-gray-600 rounded-full h-1.5 relative overflow-hidden">
              <div 
                className="bg-accent h-1.5 rounded-full absolute top-0 left-0 transition-all duration-500" 
                style={{ width: `${(activePacket.hopCount / totalHops) * 100}%` }}>
              </div>
          </div>
          <p className="text-xs text-center">
            {activePacket.token.priority && <span className="font-bold text-red-400">EMERGENCY </span>}
            Hop {activePacket.hopCount} of {totalHops}. Est. delivery in { (totalHops - activePacket.hopCount) * 5}s.
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-gray-300">
            <CheckCircle className="h-4 w-4 text-green-400" />
            <span>All packets delivered.</span>
        </div>
      )}
       {bluetoothQueue.find(p => p.status === 'failed') && (
        <div className="flex items-center gap-2 text-red-400 mt-2">
            <AlertCircle className="h-4 w-4"/>
            <span>A packet failed to deliver. Retrying...</span>
        </div>
       )}
    </div>
  );
}
