"use client";

import { useAppContext } from "@/contexts/AppContext";
import { Rss, CheckCircle, AlertCircle } from 'lucide-react';

export default function BluetoothHoppingVis() {
  const { bluetoothQueue } = useAppContext();
  const activePacket = bluetoothQueue.find(p => p.status === 'hopping' || p.status === 'queued');

  return (
    <div className="bg-black/20 rounded-lg p-3 w-full md:w-64 text-sm">
      <div className="flex items-center gap-2 mb-2">
        <Rss className="h-4 w-4" />
        <h3 className="font-bold">Bluetooth Relay Status</h3>
      </div>
      {activePacket ? (
        <div className="space-y-1">
          <p>Packet: <span className="font-mono">{activePacket.token.id}</span></p>
          <p>Status: <span className="capitalize font-semibold">{activePacket.status}</span></p>
          <div className="flex items-center gap-2">
            <span>Progress:</span>
            <div className="w-full bg-destructive/50 rounded-full h-2.5">
              <div 
                className="bg-accent h-2.5 rounded-full transition-all duration-500" 
                style={{ width: `${(activePacket.hopCount / 3) * 100}%` }}>
              </div>
            </div>
          </div>
          <p className="text-xs">
            {activePacket.token.priority && <span className="font-bold text-red-400">EMERGENCY </span>}
            Hop {activePacket.hopCount} of ~3. Est time: { (3 - activePacket.hopCount) * 5}s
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
            <span>A packet failed to deliver.</span>
        </div>
       )}
    </div>
  );
}
