"use client";
import { OTCToken } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { ScrollArea } from "../ui/scroll-area";
import { Check, Clock, X, CircleSlash } from "lucide-react";

interface ActivityLogProps {
    tokens: OTCToken[];
}

export default function ActivityLog({ tokens }: ActivityLogProps) {
    const sortedTokens = [...tokens].sort((a, b) => b.createdAt - a.createdAt);

    const getIcon = (status: OTCToken['status']) => {
        switch(status) {
            case 'arrived': return <Check className="h-4 w-4 text-green-500" />;
            case 'expired': return <Clock className="h-4 w-4 text-yellow-500" />;
            case 'cancelled': return <CircleSlash className="h-4 w-4 text-red-500" />;
            default: return null;
        }
    }
    
    return (
        <Card>
            <CardHeader>
                <CardTitle>Network Activity Log</CardTitle>
                <CardDescription>Recent check-ins, expirations, and cancellations.</CardDescription>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-96">
                    <div className="space-y-4 pr-4">
                        {sortedTokens.length > 0 ? sortedTokens.map(token => (
                            <div key={token.id} className="flex items-start">
                                {getIcon(token.status)}
                                <div className="ml-4 space-y-1">
                                    <p className="text-sm font-medium leading-none">
                                        Token <span className="font-mono">{token.id}</span> was <span className="font-semibold">{token.status}</span>.
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Assigned to <span className="font-semibold">{token.shelterName}</span> on {new Date(token.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>
                        )) : <p className="text-sm text-muted-foreground text-center">No activity yet.</p>}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>
    )
}

    