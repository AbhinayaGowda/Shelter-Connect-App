"use client";

import { BarChart, WifiOff, Database } from 'lucide-react';

export default function DataUsageMonitor() {
    return (
        <div className="bg-black/20 rounded-lg p-3 w-full md:w-64 text-sm">
            <div className="flex items-center gap-2 mb-2">
                <BarChart className="h-4 w-4" />
                <h3 className="font-bold">Data Usage</h3>
            </div>
            <div className="space-y-1">
                <div className="flex items-center gap-2">
                    <WifiOff className="h-4 w-4" />
                    <p>Offline - <span className="font-bold">0 KB used</span></p>
                </div>
                <div className="flex items-center gap-2">
                    <Database className="h-4 w-4" />
                    <p>Running on local data</p>
                </div>
                 <p className="text-xs text-gray-300">Last updated: a few moments ago</p>
            </div>
        </div>
    );
}
