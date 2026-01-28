
"use client";

import { useState } from 'react';
import { useAppContext } from "@/contexts/AppContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Checkbox } from "../ui/checkbox";
import { Separator } from "../ui/separator";
import OTCCard from "./OTCCard";
import type { OTCToken, Shelter } from "@/lib/types";
import { AlertTriangle, MapPin, Bot } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

const allocationEngine = (shelters: Shelter[], isEmergency: boolean): Shelter | null => {
    const getDistanceFromLatLonInKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 6371; // Radius of the earth in km
        const dLat = (lat2 - lat1) * (Math.PI/180);
        const dLon = (lon2 - lon1) * (Math.PI/180); 
        const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * (Math.PI/180)) * Math.cos(lat2 * (Math.PI/180)) * 
        Math.sin(dLon/2) * Math.sin(dLon/2)
        ; 
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
        const d = R * c; // Distance in km
        return d;
    }
    const userLocation = { lat: 19.07, lng: 72.88 };

    const sheltersWithDistance = [...shelters]
        .map(s => ({
            ...s,
            distance: getDistanceFromLatLonInKm(userLocation.lat, userLocation.lng, s.location.lat, s.location.lng)
        }));

    let candidateShelters: (Shelter & {distance: number})[];

    if (isEmergency) {
        candidateShelters = sheltersWithDistance.filter(s => s.isEmergencyShelter && s.capacity.occupied < s.capacity.total && s.distance < 10);
    } else {
        candidateShelters = sheltersWithDistance.filter(s => {
            if (s.capacity.occupied / s.capacity.total > 0.95) return false;
            if (s.distance > 7) return false; // slightly larger radius
            return true;
        });
    }

    if (candidateShelters.length > 0) {
        const randomIndex = Math.floor(Math.random() * candidateShelters.length);
        return candidateShelters[randomIndex];
    }

    // Fallback: if no candidates, find the absolute closest shelter with any capacity.
    const sortedShelters = sheltersWithDistance.sort((a,b) => a.distance - b.distance);
    return sortedShelters.find(s => s.capacity.occupied < s.capacity.total) || null;
};


export default function AgentView() {
    const { shelters, generateOTC, isEmergencyMode } = useAppContext();
    const [personType, setPersonType] = useState<OTCToken['personType']>('man');
    const [specialNeeds, setSpecialNeeds] = useState<OTCToken['specialNeeds']>([]);
    const [generatedToken, setGeneratedToken] = useState<OTCToken | null>(null);
    const [isAllocating, setIsAllocating] = useState(false);
    const [allocationLog, setAllocationLog] = useState<string[]>([]);

    const handleNeedChange = (need: 'wheelchair' | 'children' | 'pets' | 'medical') => {
        setSpecialNeeds(prev => prev.includes(need) ? prev.filter(n => n !== need) : [...prev, need]);
    };
    
    const runAllocationSimulation = (isEmergency: boolean) => {
        setIsAllocating(true);
        setAllocationLog([]);
        const log = (msg: string) => setAllocationLog(prev => [...prev, msg]);

        const steps = [
            { msg: "Initializing AI allocation protocol...", delay: 500 },
            { msg: `Parsing requirements: ${personType}, Needs: ${specialNeeds.join(', ') || 'none'}`, delay: 800 },
            { msg: "Accessing real-time shelter network data...", delay: 1000 },
            { msg: "Scanning nearby shelters for suitability and capacity...", delay: 1500 },
            { msg: "Balancing distribution to prevent congestion...", delay: 1200 },
            { msg: isEmergency ? "Applying emergency priority filters..." : "Identifying pool of suitable shelters...", delay: 800 },
            { msg: "Finalizing fair and optimal assignment...", delay: 500 },
        ];

        let cumulativeDelay = 0;
        steps.forEach(step => {
            cumulativeDelay += step.delay;
            setTimeout(() => log(step.msg), cumulativeDelay);
        });

        setTimeout(() => {
            const bestShelter = allocationEngine(shelters, isEmergency);
            if (bestShelter) {
                log(`✅ Success: Allocated to ${bestShelter.name}. Generating OTC...`);
                const token = generateOTC(bestShelter, personType, specialNeeds);
                setTimeout(() => {
                    setGeneratedToken(token);
                    setIsAllocating(false);
                }, 1000);
            } else {
                log("❌ Failure: No suitable shelter found matching the criteria.");
                setTimeout(() => {
                    alert("No suitable shelter found.");
                    setIsAllocating(false);
                }, 1500);
            }
        }, cumulativeDelay + 500);
    };

    const handleAllocate = (isEmergency: boolean) => {
        runAllocationSimulation(isEmergency);
    };
    
    if (isAllocating) {
        return (
            <div className="max-w-lg mx-auto">
                <Card>
                    <CardHeader>
                        <CardTitle className="font-headline text-2xl flex items-center gap-2">
                            <Bot className="animate-pulse" /> AI Allocation in Progress
                        </CardTitle>
                        <CardDescription>Our AI is finding the best available shelter based on your inputs.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="bg-black text-green-400 font-mono text-xs rounded-lg p-4 h-64 overflow-y-auto">
                            {allocationLog.map((line, index) => (
                                <p key={index} className="whitespace-pre-wrap">
                                    <span className="text-gray-500 mr-2">{`> `}</span>{line}
                                </p>
                            ))}
                            {allocationLog.length < 7 && <div className="w-2 h-4 bg-green-400 animate-pulse mt-1"></div>}
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }
    
    if (generatedToken) {
        return <OTCCard token={generatedToken} onDone={() => setGeneratedToken(null)} />;
    }

    return (
        <div className="max-w-lg mx-auto">
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">Assist a Person</CardTitle>
                    <CardDescription>Quickly find a safe space for someone in need. No personal data is stored.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="person-type">Person or Group Type</Label>
                        <Select value={personType} onValueChange={(v) => setPersonType(v as OTCToken['personType'])}>
                            <SelectTrigger id="person-type">
                                <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="man">Man</SelectItem>
                                <SelectItem value="woman">Woman</SelectItem>
                                <SelectItem value="family">Family</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Special Needs (if any)</Label>
                        <div className="grid grid-cols-2 gap-2">
                            {(['wheelchair', 'children', 'pets', 'medical'] as const).map(need => (
                                <div key={need} className="flex items-center space-x-2">
                                    <Checkbox id={need} checked={specialNeeds.includes(need)} onCheckedChange={() => handleNeedChange(need)} />
                                    <Label htmlFor={need} className="capitalize font-normal">{need}</Label>
                                </div>
                            ))}
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-2 p-3 rounded-md bg-secondary text-secondary-foreground">
                        <MapPin className="h-5 w-5"/>
                        <p className="text-sm">Location approximated to: <strong>Andheri East</strong></p>
                    </div>

                    <Separator />

                    <div className="flex flex-col gap-2">
                        <Button onClick={() => handleAllocate(false)} size="lg" className="h-12">Find and Allocate Shelter</Button>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant={isEmergencyMode ? "default" : "destructive"} size="lg" className="h-16 text-base font-bold">
                                    <AlertTriangle className="mr-2 h-5 w-5"/>
                                    Emergency Allocation
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Confirm Emergency Allocation?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This will bypass standard filters and immediately find the closest available emergency shelter. Use only in critical situations.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleAllocate(true)}>Proceed</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
