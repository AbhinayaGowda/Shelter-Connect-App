"use client";

import { TriangleAlert } from 'lucide-react';

export default function EmergencyBanner() {
  return (
    <div className="bg-destructive text-destructive-foreground">
      <div className="container px-4 py-3">
        <div className="flex items-center gap-3">
            <TriangleAlert className="h-6 w-6" />
            <div>
              <h2 className="font-headline font-bold text-lg">Emergency Mode - Network Offline</h2>
              <p className="text-sm">Switched to Bluetooth mesh relay for communication.</p>
            </div>
        </div>
      </div>
    </div>
  );
}
