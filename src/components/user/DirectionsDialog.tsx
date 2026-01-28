"use client";

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Shelter } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { CheckCircle, Route, ShieldAlert, Navigation } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useAppContext } from '@/contexts/AppContext';

const RouteMap = dynamic(() => import('./RouteMap'), {
  ssr: false,
  loading: () => <div className="h-96 w-full bg-muted animate-pulse rounded-lg" />
});


interface DirectionsDialogProps {
  shelter: Shelter;
  onClose: () => void;
}

export default function DirectionsDialog({ shelter, onClose }: DirectionsDialogProps) {
  const { userLocation } = useAppContext();
  const [confirmed, setConfirmed] = useState(false);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Route className="h-6 w-6 text-primary" />
            Directions to {shelter.name}
          </DialogTitle>
          <DialogDescription>
            Review the route and confirm if you will proceed to this shelter.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {!confirmed ? (
            <>
              <div className="h-96 w-full rounded-lg overflow-hidden border">
                {userLocation && <RouteMap userLocation={userLocation} shelterLocation={[shelter.location.lat, shelter.location.lng]} />}
              </div>
              <Alert>
                <ShieldAlert className="h-4 w-4" />
                <AlertTitle>Safety First!</AlertTitle>
                <AlertDescription>
                  Only travel if it is safe to do so. If you are in immediate danger, please stay where you are and wait for emergency services.
                </AlertDescription>
              </Alert>
            </>
          ) : (
            <div className="text-center p-8 bg-green-50 rounded-lg">
                <CheckCircle className="h-16 w-16 text-green-600 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-green-800">Great! We've logged your intent.</h3>
                <p className="text-green-700 mt-2">
                    Please proceed to the shelter safely. If your situation changes, please let the authorities know.
                </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          {!confirmed && (
            <Button onClick={() => setConfirmed(true)}>
              <Navigation className="mr-2" /> I Will Go to This Shelter
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
