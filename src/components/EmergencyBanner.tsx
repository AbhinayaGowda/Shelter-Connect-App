"use client";

import { TriangleAlert } from 'lucide-react';
import BluetoothHoppingVis from './BluetoothHoppingVis';
import DataUsageMonitor from './DataUsageMonitor';

export default function EmergencyBanner() {
  return (
    <div className="bg-destructive text-destructive-foreground animate-pulse-emergency">
      <div className="container px-4 py-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <TriangleAlert className="h-8 w-8" />
            <div className="text-center md:text-left">
              <h2 className="font-headline font-bold text-xl">Emergency Mode - Working Offline</h2>
              <p className="text-sm">UI simplified. Showing nearest help options first.</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
            <BluetoothHoppingVis />
            <DataUsageMonitor />
          </div>
        </div>
      </div>
    </div>
  );
}
