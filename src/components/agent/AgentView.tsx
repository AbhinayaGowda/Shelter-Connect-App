"use client";

import { useState, useMemo } from 'react';
import { useAppContext } from "@/contexts/AppContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Checkbox } from "../ui/checkbox";
import { Separator } from "../ui/separator";
import OTCCard from "./OTCCard";
import type { OTCToken, Shelter } from "@/lib/types";
import { AlertTriangle, MapPin } from 'lucide-react';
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

// Mocked functions for this component
const getDistanceFromLatLonInKm = (lat1, lon1, lat2, lon2) => Math.abs(lat1-lat2)*111;
const userLocation = { lat: 19.07, lng: 72.88 };

export default function AgentView() {
    const { shelters, generateOTC, isEmergencyMode } = useAppContext();
    const [personType, setPersonType] = useState<OTCToken['personType']>('man');
    const [specialNeeds, setSpecialNeeds] = useState<OTCToken['specialNeeds']>([]);
    const [generatedToken, setGeneratedToken] = useState<OTCToken | null>(null);

    const handleNeedChange = (need: 'wheelchair' | 'children' | 'pets' | 'medical') => {
        setSpecialNeeds(prev => prev.includes(need) ? prev.filter(n => n !== need) : [...prev, need]);
    };
    
    const allocationEngine = (isEmergency: boolean): Shelter | null => {
        const sortedShelters = [...shelters]
            .map(s => ({
                ...s,
                distance: getDistanceFromLatLonInKm(userLocation.lat, userLocation.lng, s.location.lat, s.location.lng)
            }))
            .sort((a,b) => a.distance - b.distance);
        
        if (isEmergency) {
            return sortedShelters.find(s => s.isEmergencyShelter && s.capacity.occupied < s.capacity.total) || null;
        }

        return sortedShelters.find(s => {
            if (s.capacity.occupied / s.capacity.total > 0.9) return false;
            if (s.distance > 2) return false;
            // More complex eligibility can be added here
            return true;
        }) || null;
    }

    const handleAllocate = (isEmergency: boolean) => {
        const bestShelter = allocationEngine(isEmergency);
        if (bestShelter) {
            const token = generateOTC(bestShelter, personType, specialNeeds);
            setGeneratedToken(token);
        } else {
            alert("No suitable shelter found.");
        }
    };
    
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
