"use client";

import { useState } from 'react';
import type { OTCToken } from "@/lib/types";
import { useAppContext } from "@/contexts/AppContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from '../ui/input';
import { ShieldAlert, UserCheck, Clock } from 'lucide-radix';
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
} from "@/components/ui/alert-dialog";
import { cn } from '@/lib/utils';

interface PendingArrivalsProps {
    arrivals: OTCToken[];
}

export default function PendingArrivals({ arrivals }: PendingArrivalsProps) {
    const { updateTokenStatus, isEmergencyMode } = useAppContext();
    const [verificationCode, setVerificationCode] = useState("");

    const handleVerify = () => {
        const token = arrivals.find(t => t.id === verificationCode);
        if (token) {
            updateTokenStatus(token.id, 'arrived');
            setVerificationCode("");
        } else {
            alert("Invalid or expired code.");
        }
    };
    
    return (
        <Card>
            <CardHeader>
                <CardTitle className="font-headline text-2xl">Pending Arrivals</CardTitle>
                <CardDescription>Verify OTCs to check people in. Emergency arrivals are highlighted.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col sm:flex-row gap-2 mb-4">
                    <Input 
                        placeholder="Enter 4-digit OTC" 
                        className="h-12 text-lg font-mono tracking-widest"
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value)}
                        maxLength={4}
                    />
                    <Button onClick={handleVerify} size="lg" className="h-12 w-full sm:w-auto"><UserCheck className="mr-2"/>Verify & Check-in</Button>
                </div>
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>OTC</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Needs</TableHead>
                                <TableHead>Expires</TableHead>
                                <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {arrivals.length > 0 ? arrivals.map(token => (
                                <TableRow key={token.id} className={cn(token.priority && "bg-destructive/10")}>
                                    <TableCell className="font-mono font-medium">{token.id} {token.priority && <ShieldAlert className="h-4 w-4 inline text-destructive ml-1"/>}</TableCell>
                                    <TableCell className="capitalize">{token.personType}</TableCell>
                                    <TableCell>
                                        <div className="flex gap-1 flex-wrap">
                                            {token.specialNeeds.length > 0 ? token.specialNeeds.map(need => <Badge variant="outline" key={need}>{need}</Badge>) : 'None'}
                                        </div>
                                    </TableCell>
                                    <TableCell>{new Date(token.expiresAt).toLocaleTimeString()}</TableCell>
                                    <TableCell className="text-right">
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button size="sm" variant={token.priority ? "destructive" : "default"} className={cn(isEmergencyMode && token.priority && "h-10")}>
                                                    {isEmergencyMode && token.priority ? "Quick Accept" : "Check-in"}
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Confirm Arrival for OTC {token.id}?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This will mark the person as arrived and update the shelter's occupancy count. This action cannot be undone.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => updateTokenStatus(token.id, 'arrived')}>Confirm</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        No pending arrivals.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}
