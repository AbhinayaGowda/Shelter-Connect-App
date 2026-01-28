"use client";

import { useState, useEffect } from 'react';
import { Wifi } from 'lucide-react';
import { useAppContext } from '@/contexts/AppContext';

export default function DataUsageMonitor() {
    const { isOnline } = useAppContext();
    const [dataUsed, setDataUsed] = useState(0); // Start at 0 to avoid hydration mismatch

    useEffect(() => {
        // Set initial value only on client
        // This avoids hydration error with Math.random()
        setDataUsed(10 + Math.random() * 5);

        const interval = setInterval(() => {
            setDataUsed(prev => {
                if (!isOnline) {
                    return prev;
                }
                const increment = Math.random() * 0.5;
                let newValue = prev + increment;
                if (newValue > 48) {
                    newValue = 45 + Math.random() * 2; // fluctuate near the cap
                }
                return newValue;
            });
        }, 3000);

        return () => clearInterval(interval);
    }, [isOnline]);

    // Don't render anything on the server or on initial client render
    // to prevent hydration errors from Math.random()
    if (dataUsed === 0) {
        return null;
    }

    return (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Wifi className="h-4 w-4" />
            <span className="font-medium whitespace-nowrap">{dataUsed.toFixed(1)} KB</span>
        </div>
    );
}
