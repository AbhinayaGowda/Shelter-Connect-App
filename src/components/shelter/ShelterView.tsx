"use client";

import { useAppContext } from "@/contexts/AppContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import PendingArrivals from "./PendingArrivals";
import ActivityLog from "./ActivityLog";

export default function ShelterView() {
    const { shelters, otcTokens } = useAppContext();
    const shelterIdForThisView = "shelter001"; // Mocking as if this is the view for one shelter
    
    const thisShelter = shelters.find(s => s.id === shelterIdForThisView);
    const arrivalsForThisShelter = otcTokens.filter(t => t.shelterId === shelterIdForThisView);
    const pending = arrivalsForThisShelter.filter(t => t.status === 'pending');
    const arrived = arrivalsForThisShelter.filter(t => t.status === 'arrived');

    if (!thisShelter) return <p>Shelter not found</p>;

    const capacityPercentage = (thisShelter.capacity.occupied / thisShelter.capacity.total) * 100;
    const emergencyCapacityPercentage = (arrived.filter(t=>t.priority).length / thisShelter.capacity.total) * 100;

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">Dashboard: {thisShelter.name}</CardTitle>
                    <CardDescription>{thisShelter.location.area}</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-3">
                    <div className="p-4 border rounded-lg">
                        <h3 className="text-sm font-medium text-muted-foreground">Total Occupancy</h3>
                        <p className="text-2xl font-bold">{thisShelter.capacity.occupied} / {thisShelter.capacity.total}</p>
                         <div className="w-full bg-secondary rounded-full h-2.5 mt-2">
                            <div className={`h-2.5 rounded-full ${capacityPercentage > 90 ? 'bg-destructive' : 'bg-primary'}`} style={{ width: `${capacityPercentage}%` }}></div>
                        </div>
                    </div>
                     <div className="p-4 border rounded-lg">
                        <h3 className="text-sm font-medium text-muted-foreground">Pending Arrivals</h3>
                        <p className="text-2xl font-bold">{pending.length}</p>
                    </div>
                     <div className="p-4 border rounded-lg bg-destructive/10 text-destructive">
                        <h3 className="text-sm font-medium">Emergency Occupancy</h3>
                        <p className="text-2xl font-bold">{arrived.filter(t=>t.priority).length} ({emergencyCapacityPercentage.toFixed(0)}%)</p>
                    </div>
                </CardContent>
            </Card>
            <div className="grid md:grid-cols-2 gap-6">
                <PendingArrivals arrivals={arrivalsForThisShelter.filter(t => t.status === 'pending')} />
                <ActivityLog tokens={arrivalsForThisShelter.filter(t => t.status !== 'pending')} />
            </div>
        </div>
    );
}
