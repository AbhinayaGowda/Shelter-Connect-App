"use client";

import type { Shelter } from "@/lib/types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { PersonStanding, Clock, Phone, Utensils, ShowerHead, BedDouble, Power, ShieldAlert, Languages, Star, MapPin, Share2, Route } from 'lucide-react';

interface ShelterCardProps {
    shelter: Shelter;
    distance: number;
    isEmergencyMode: boolean;
    onSelect: () => void;
    onShare: () => void;
    onGetDirections: () => void;
}

const amenityIcons = {
    food: Utensils,
    shower: ShowerHead,
    blankets: BedDouble,
    charging: Power,
    medical: ShieldAlert,
};

const languageMap = {
    en: "English",
    hi: "Hindi",
    mr: "Marathi",
};

export default function ShelterCard({ shelter, distance, isEmergencyMode, onSelect, onShare, onGetDirections }: ShelterCardProps) {
    const walkingTime = Math.round(distance * 15); // 15 mins per km
    const capacityPercentage = (shelter.capacity.occupied / shelter.capacity.total) * 100;

    const handleEmergencyShare = () => {
        const text = `URGENT - Shelter Found:\nName: ${shelter.name}\nAddress: ${shelter.location.landmark}, ${shelter.location.area}\nDirections: From ${shelter.location.landmark}, it's a short walk.`;
        const smsUrl = `sms:?&body=${encodeURIComponent(text)}`;
        window.location.href = smsUrl;
    };

    return (
        <Card className="w-full shadow-md hover:shadow-xl transition-shadow duration-300">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="font-headline text-xl">{shelter.name}</CardTitle>
                        <CardDescription>{shelter.location.area} &bull; {shelter.location.landmark}</CardDescription>
                    </div>
                    <div className="text-right">
                        <p className="font-bold text-lg">{walkingTime} min walk</p>
                        <p className="text-sm text-muted-foreground">{distance.toFixed(1)} km away</p>
                    </div>
                </div>
                {shelter.isEmergencyShelter && <Badge variant="destructive" className="w-fit mt-2 flex items-center gap-1"><ShieldAlert className="h-3 w-3" /> Emergency Shelter</Badge>}
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex justify-between items-center text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <PersonStanding className="h-4 w-4 text-primary" />
                        <span>{shelter.capacity.occupied} / {shelter.capacity.total} Beds Occupied</span>
                    </div>
                     <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-primary" />
                        <span>{shelter.operatingHours}</span>
                    </div>
                </div>
                <div className="w-full bg-secondary rounded-full h-2.5">
                    <div 
                        className={`h-2.5 rounded-full ${capacityPercentage > 90 ? 'bg-destructive' : 'bg-primary'}`} 
                        style={{ width: `${capacityPercentage}%` }}
                    ></div>
                </div>
                
                <div className="flex flex-wrap gap-2">
                    {shelter.amenities.map(amenity => {
                        const Icon = amenityIcons[amenity];
                        return <Badge variant="secondary" key={amenity} className="flex items-center gap-1"><Icon className="h-3 w-3" /> {amenity}</Badge>;
                    })}
                </div>
                
                <Separator/>

                <div className="text-sm space-y-2">
                    <div className="flex items-center gap-2">
                       <Languages className="h-4 w-4 text-primary" />
                       <span className="font-semibold">Languages:</span> {shelter.languages.map(l => languageMap[l]).join(', ')}
                    </div>
                    <div className="flex items-center gap-2">
                       <Star className="h-4 w-4 text-primary" />
                       <span className="font-semibold">For:</span> {shelter.eligibility.gender.join(', ')}
                    </div>
                </div>

            </CardContent>
            <CardFooter className="flex justify-end gap-2">
                 <Button variant="outline" size="sm" onClick={onSelect}><MapPin className="mr-2"/>View on Map</Button>
                {isEmergencyMode ? (
                    <>
                        <Button onClick={handleEmergencyShare} className="h-12 flex-1" size="lg" variant="outline">Emergency Share (SMS)</Button>
                    </>
                ) : (
                    <>
                        <Button variant="outline" size="sm" asChild><a href={`tel:${shelter.contact.phone}`}><Phone className="mr-2"/>Call</a></Button>
                        <Button size="sm" onClick={onShare}><Share2 className="mr-2"/>Share</Button>
                        <Button size="sm" onClick={onGetDirections}><Route className="mr-2"/>Directions</Button>
                    </>
                )}
            </CardFooter>
        </Card>
    );
}
