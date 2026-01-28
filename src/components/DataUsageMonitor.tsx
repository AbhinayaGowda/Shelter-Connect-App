"use client";

import { BarChart, Wifi, WifiOff, Database } from 'lucide-react';
import { useAppContext } from '@/contexts/AppContext';
import { useState, useEffect } from 'react';

export default function DataUsageMonitor() {
    const { isOnline, isEmergencyMode } = useAppContext();
    const [dataUsed, setDataUsed] = useState(0);

    useEffect(() => {
        if (isOnline && !isEmergencyMode) {
            const interval = setInterval(() => {
                setDataUsed(prev => prev + Math.random() * 10);
            }, 3000);
            return () => clearInterval(interval);
        } else {
            setDataUsed(0);
        }
    }, [isOnline, isEmergencyMode]);

    return (
        <div className="bg-black/20 rounded-lg p-3 w-full md:w-64 text-sm">
            <div className="flex items-center gap-2 mb-2">
                <BarChart className="h-4 w-4" />
                <h3 className="font-bold">Data Usage</h3>
            </div>
            <div className="space-y-1">
                <div className="flex items-center gap-2">
                    {isOnline && !isEmergencyMode ? <Wifi className="h-4 w-4 text-green-400" /> : <WifiOff className="h-4 w-4" />}
                    <p>{isOnline && !isEmergencyMode ? "Online" : "Offline"} - <span className="font-bold">{dataUsed.toFixed(2)} KB used</span></p>
                </div>
                <div className="flex items-center gap-2">
                    <Database className="h-4 w-4" />
                    <p>{isOnline && !isEmergencyMode ? "Syncing with cloud" : "Running on local data"}</p>
                </div>
                 <p className="text-xs text-gray-300">Last updated: a few moments ago</p>
            </div>
        </div>
    );
}
