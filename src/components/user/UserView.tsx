"use client";

import { useState, useMemo, useCallback } from "react";
import { useAppContext } from "@/contexts/AppContext";
import type { Shelter } from "@/lib/types";

import ShelterFilters from "./ShelterFilters";
import ShelterCard from "./ShelterCard";
import StaticMap from "../StaticMap";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { LocateFixed } from "lucide-react";
import { Button } from "../ui/button";

function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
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

const userLocation = { lat: 19.07, lng: 72.88 }; // Mock user location in Mumbai

export default function UserView() {
    const { shelters, userFilters, isEmergencyMode } = useAppContext();
    const [selectedShelter, setSelectedShelter] = useState<Shelter | null>(null);

    const filteredShelters = useMemo(() => {
        let availableShelters = shelters.map(s => ({
            ...s,
            distance: getDistanceFromLatLonInKm(userLocation.lat, userLocation.lng, s.location.lat, s.location.lng)
        })).sort((a,b) => a.distance - b.distance);

        if (isEmergencyMode) {
            return availableShelters
                .filter(s => s.distance * 15 < 30) // walking time < 30 mins (approx 4km/h)
                .sort((a, b) => (b.isEmergencyShelter ? 1 : -1) - (a.isEmergencyShelter ? 1 : -1) || a.distance - b.distance)
                .slice(0, 3);
        }

        return availableShelters.filter(shelter => {
            const { gender, ageGroup, pets, accessibility } = userFilters;
            if (gender !== 'any' && !shelter.eligibility.gender.includes('any') && !shelter.eligibility.gender.includes(gender)) return false;
            if (ageGroup !== 'any' && !shelter.eligibility.ageGroup.includes('any') && !shelter.eligibility.ageGroup.includes(ageGroup)) return false;
            if (pets && !shelter.eligibility.pets) return false;
            if (accessibility.length > 0 && !accessibility.every(need => shelter.eligibility.accessibility.includes(need))) return false;
            return true;
        });
    }, [shelters, userFilters, isEmergencyMode]);

    const handleCardHover = useCallback((shelter: Shelter | null) => {
        setSelectedShelter(shelter);
    }, []);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
            <div className="flex flex-col gap-4">
                {!isEmergencyMode && <ShelterFilters />}
                <div className="lg:hidden">
                    <StaticMap shelters={filteredShelters} selectedShelter={selectedShelter} />
                </div>
                {isEmergencyMode && (
                     <Alert variant="destructive">
                        <LocateFixed className="h-4 w-4" />
                        <AlertTitle>Nearest Shelters Displayed</AlertTitle>
                        <AlertDescription>
                            Only the closest emergency shelters are shown. All filters are disabled.
                        </AlertDescription>
                    </Alert>
                )}
                <h2 className="font-headline text-2xl font-bold tracking-tight">
                    {isEmergencyMode ? "Emergency Shelters Near You" : "Available Shelters"}
                </h2>
                <ScrollArea className="flex-1 pr-4 -mr-4" style={{ height: 'calc(100vh - 350px)'}}>
                    <div className="space-y-4">
                        {filteredShelters.map(shelter => (
                            <div 
                                key={shelter.id}
                                onMouseEnter={() => handleCardHover(shelter)}
                                onMouseLeave={() => handleCardHover(null)}
                            >
                                <ShelterCard shelter={shelter} distance={shelter.distance} isEmergencyMode={isEmergencyMode}/>
                            </div>
                        ))}
                    </div>
                </ScrollArea>
            </div>
            <div className="hidden lg:block sticky top-24 h-[calc(100vh-12rem)]">
                <StaticMap shelters={filteredShelters} selectedShelter={selectedShelter} />
            </div>
        </div>
    );
}
