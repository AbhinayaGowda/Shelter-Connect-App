"use client";

import { OTCToken } from "@/lib/types";
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Check, Copy, Printer, Share2 } from "lucide-react";
import { useState } from "react";
import { useAppContext } from "@/contexts/AppContext";

interface OTCCardProps {
    token: OTCToken;
    onDone: () => void;
}

export default function OTCCard({ token, onDone }: OTCCardProps) {
    const [copied, setCopied] = useState(false);
    const { isEmergencyMode } = useAppContext();

    const handleCopy = () => {
        navigator.clipboard.writeText(token.id);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleShare = async () => {
        const message = `Shelter Allocation Code: ${token.id}\nShelter: ${token.shelterName}\nAddress: ${token.shelterAddress}\nThis code expires in ${isEmergencyMode ? 4 : 2} hours.`;
        const shareData = {
            title: 'Shelter Allocation Code',
            text: message,
        };

        const fallback = () => {
            const smsUrl = `sms:?&body=${encodeURIComponent(message)}`;
            window.location.href = smsUrl;
        };
        
        if (navigator.share) {
            try {
                await navigator.share(shareData);
            } catch (error) {
                console.error("Share API failed, falling back to SMS:", error);
                fallback();
            }
        } else {
            fallback();
        }
    };
    
    return (
        <div className="max-w-lg mx-auto">
            <Card className="text-center">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl text-green-600">Allocation Successful!</CardTitle>
                    <CardDescription>Provide this code to the person for check-in.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="bg-primary text-primary-foreground p-8 rounded-lg">
                        <p className="text-lg font-semibold">One-Time Code (OTC)</p>
                        <div className="flex items-center justify-center gap-4">
                            <p className="text-6xl font-bold tracking-widest font-mono">{token.id}</p>
                            <Button size="icon" variant="secondary" onClick={handleCopy}>
                                {copied ? <Check className="h-6 w-6"/> : <Copy className="h-6 w-6" />}
                            </Button>
                        </div>
                    </div>
                    
                    <div className="text-left p-4 border rounded-lg space-y-2">
                        <h3 className="font-bold">{token.shelterName}</h3>
                        <p className="text-sm text-muted-foreground">{token.shelterAddress}</p>
                        <p className="text-sm">Expires: <strong>{new Date(token.expiresAt).toLocaleTimeString()}</strong></p>
                    </div>

                    {isEmergencyMode && (
                        <div className="p-4 bg-destructive/10 border border-destructive rounded-lg text-destructive">
                            <p className="font-bold">Verbal Instructions (Hindi):</p>
                            <p className="text-sm">"यह आपका कोड है: {token.id}. '{token.shelterName}' पर जाएं। पता है: {token.shelterAddress}. यह कोड {isEmergencyMode ? '4' : '2'} घंटे में समाप्त हो जाएगा।"</p>
                        </div>
                    )}
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Button onClick={handleShare} size="lg" className="h-14"><Share2 className="mr-2"/>Share Code</Button>
                        <Button onClick={() => window.print()} variant="outline" size="lg" className="h-14"><Printer className="mr-2" />Print/Save</Button>
                    </div>

                    <Button onClick={onDone} className="w-full">Done / New Allocation</Button>
                </CardContent>
            </Card>
        </div>
    );
}
