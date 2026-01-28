"use client";

import { useState } from "react";
import { useAppContext } from "@/contexts/AppContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import PendingArrivals from "./PendingArrivals";
import ActivityLog from "./ActivityLog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Progress } from "../ui/progress";
import { Building, Users, Clock, PlusCircle } from "lucide-react";
import AddShelterDialog from "./AddShelterDialog";
import { Button } from "../ui/button";

export default function ShelterView() {
    const { shelters, otcTokens } = useAppContext();
    const [isAddShelterOpen, setIsAddShelterOpen] = useState(false);
    
    const allPending = otcTokens.filter(t => t.status === 'pending');
    const allHistory = otcTokens.filter(t => t.status !== 'pending');

    const totalCapacity = shelters.reduce((acc, s) => acc + s.capacity.total, 0);
    const totalOccupied = shelters.reduce((acc, s) => acc + s.capacity.occupied, 0);
    const overallCapacityPercentage = totalCapacity > 0 ? (totalOccupied / totalCapacity) * 100 : 0;

    return (
        <>
            <AddShelterDialog open={isAddShelterOpen} onOpenChange={setIsAddShelterOpen} />
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                            <div>
                                <CardTitle className="font-headline text-2xl">Shelter Coordination Dashboard</CardTitle>
                                <CardDescription>A unified view of all shelters in the network.</CardDescription>
                            </div>
                            <Button onClick={() => setIsAddShelterOpen(true)} className="w-full sm:w-auto">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Add New Shelter
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-3">
                        <div className="p-4 border rounded-lg">
                            <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Building className="h-4 w-4"/>Total Shelters</h3>
                            <p className="text-2xl font-bold">{shelters.length}</p>
                        </div>
                         <div className="p-4 border rounded-lg">
                            <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Users className="h-4 w-4" />Network Occupancy</h3>
                            <p className="text-2xl font-bold">{totalOccupied} / {totalCapacity}</p>
                             <Progress value={overallCapacityPercentage} className="mt-2 h-2.5" />
                        </div>
                         <div className="p-4 border rounded-lg">
                            <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Clock className="h-4 w-4" />Total Pending Arrivals</h3>
                            <p className="text-2xl font-bold">{allPending.length}</p>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Shelter Network Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                         <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Shelter</TableHead>
                                        <TableHead>Area</TableHead>
                                        <TableHead className="w-[200px]">Occupancy</TableHead>
                                        <TableHead className="text-right">Pending</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {shelters.map(shelter => {
                                        const capacityPercentage = (shelter.capacity.occupied / shelter.capacity.total) * 100;
                                        const pendingCount = allPending.filter(t => t.shelterId === shelter.id).length;
                                        return (
                                            <TableRow key={shelter.id}>
                                                <TableCell className="font-medium">{shelter.name}</TableCell>
                                                <TableCell>{shelter.location.area}</TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <span>{shelter.capacity.occupied}/{shelter.capacity.total}</span>
                                                        <Progress value={capacityPercentage} className="w-24 h-2" />
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right font-medium">{pendingCount}</TableCell>
                                            </TableRow>
                                        )
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid md:grid-cols-2 gap-6">
                    <PendingArrivals arrivals={allPending} />
                    <ActivityLog tokens={allHistory} />
                </div>
            </div>
        </>
    );
}

    
