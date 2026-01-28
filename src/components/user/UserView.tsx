"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useAppContext } from "@/contexts/AppContext";
import type { Shelter } from "@/lib/types";

import ShelterFilters from "./ShelterFilters";
import ShelterCard from "./ShelterCard";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { LocateFixed, Locate } from "lucide-react";
import { Button } from "../ui/button";
import dynamic from 'next/dynamic';
import { LatLngExpression } from "leaflet";
import BluetoothShareDialog from "./BluetoothShareDialog";

const ShelterMap = dynamic(() => import('../StaticMap'), {
    ssr: false,
    loading: () => <div className="w-full h-full rounded-lg bg-muted animate-pulse" />
});

function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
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

export default function UserView() {
    const { shelters, userFilters, isEmergencyMode, userLocation, fetchUserLocation, sharingShelter, setSharingShelter } = useAppContext();
    const [selectedShelter, setSelectedShelter] = useState<Shelter | null>(null);
    const [mapCenter, setMapCenter] = useState<LatLngExpression>(userLocation || [19.07, 72.88]);

    useEffect(() => {
        fetchUserLocation();
    }, [fetchUserLocation]);

    useEffect(() => {
        if(userLocation) {
            setMapCenter(userLocation);
        }
    }, [userLocation]);


    const filteredShelters = useMemo(() => {
        if (!userLocation) return [];
        let availableShelters = shelters.map(s => ({
            ...s,
            distance: getDistanceFromLatLonInKm(userLocation[0], userLocation[1], s.location.lat, s.location.lng)
        })).sort((a,b) => a.distance - b.distance);

        if (isEmergencyMode) {
            return availableShelters
                .filter(s => s.distance < 4) 
                .sort((a, b) => (b.isEmergencyShelter ? 1 : -1) - (a.isEmergencyShelter ? 1 : -1) || a.distance - b.distance)
                .slice(0, 5);
        }

        return availableShelters.filter(shelter => {
            const { gender, ageGroup, pets, accessibility } = userFilters;
            if (gender !== 'any' && !shelter.eligibility.gender.includes('any') && !shelter.eligibility.gender.includes(gender)) return false;
            if (ageGroup !== 'any' && !shelter.eligibility.ageGroup.includes('any') && !shelter.eligibility.ageGroup.includes(ageGroup)) return false;
            if (pets && !shelter.eligibility.pets) return false;
            if (accessibility.length > 0 && !accessibility.every(need => shelter.eligibility.accessibility.includes(need))) return false;
            return true;
        });
    }, [shelters, userFilters, isEmergencyMode, userLocation]);

    const handleCardHover = useCallback((shelter: Shelter | null) => {
        setSelectedShelter(shelter);
    }, []);
    
    const handleCardSelection = useCallback((shelter: Shelter) => {
        setSelectedShelter(shelter);
        setMapCenter([shelter.location.lat, shelter.location.lng]);
    }, []);

    return (
        <>
        {sharingShelter && (
            <BluetoothShareDialog shelter={sharingShelter} onClose={() => setSharingShelter(null)} />
        )}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
            <div className="flex flex-col gap-4">
                {!isEmergencyMode && <ShelterFilters />}
                <div className="lg:hidden h-64">
                    <ShelterMap key={JSON.stringify(mapCenter)} shelters={filteredShelters} selectedShelter={selectedShelter} center={mapCenter} userLocation={userLocation} />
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
                <div className="flex justify-between items-center">
                    <h2 className="font-headline text-2xl font-bold tracking-tight">
                        {isEmergencyMode ? "Emergency Shelters Near You" : "Available Shelters"}
                    </h2>
                    <Button variant="outline" size="sm" onClick={() => userLocation && setMapCenter(userLocation)}>
                        <Locate className="mr-2 h-4 w-4" />
                        My Location
                    </Button>
                </div>
                <ScrollArea className="flex-1 pr-4 -mr-4" style={{ height: 'calc(100vh - 400px)'}}>
                    <div className="space-y-4">
                        {filteredShelters.map(shelter => (
                            <div 
                                key={shelter.id}
                                onMouseEnter={() => handleCardHover(shelter)}
                                onMouseLeave={() => handleCardHover(null)}
                            >
                                <ShelterCard 
                                    shelter={shelter} 
                                    distance={shelter.distance} 
                                    isEmergencyMode={isEmergencyMode}
                                    onSelect={() => handleCardSelection(shelter)}
                                    onShare={() => setSharingShelter(shelter)}
                                />
                            </div>
                        ))}
                         {filteredShelters.length === 0 && userLocation &&(
                            <Alert>
                                <AlertTitle>No Shelters Found</AlertTitle>
                                <AlertDescription>
                                    No shelters match your current filter criteria. Try adjusting your filters.
                                </AlertDescription>
                            </Alert>
                         )}
                         {!userLocation && (
                             <Alert>
                                <AlertTitle>Fetching location...</AlertTitle>
                                <AlertDescription>
                                    Please allow location access to find shelters near you.
                                </AlertDescription>
                            </Alert>
                         )}
                    </div>
                </ScrollArea>
            </div>
            <div className="hidden lg:block sticky top-24 h-[calc(100vh-12rem)]">
                <ShelterMap key={JSON.stringify(mapCenter)} shelters={filteredShelters} selectedShelter={selectedShelter} center={mapCenter} userLocation={userLocation} />
            </div>
        </div>
        </>
    );
}
