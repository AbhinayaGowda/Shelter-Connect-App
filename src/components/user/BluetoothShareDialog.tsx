"use client";

import { useState, useEffect } from 'react';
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
import { Progress } from '../ui/progress';
import { Smartphone, CheckCircle, Rss } from 'lucide-react';

interface BluetoothShareDialogProps {
  shelter: Shelter;
  onClose: () => void;
}

export default function BluetoothShareDialog({ shelter, onClose }: BluetoothShareDialogProps) {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('connecting'); // connecting, sending, sent

  useEffect(() => {
    if (status === 'connecting') {
      const timer = setTimeout(() => {
        setStatus('sending');
      }, 1500);
      return () => clearTimeout(timer);
    }
    if (status === 'sending') {
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setStatus('sent');
            return 100;
          }
          return prev + 10;
        });
      }, 300);
      return () => clearInterval(interval);
    }
  }, [status]);

  const getStatusMessage = () => {
    switch (status) {
      case 'connecting':
        return 'Searching for nearby device...';
      case 'sending':
        return `Sending shelter details... (${progress}%)`;
      case 'sent':
        return 'Shelter details sent successfully!';
      default:
        return '';
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rss className="h-5 w-5 animate-pulse" />
            Sharing via Bluetooth
          </DialogTitle>
          <DialogDescription>
            Simulating sending shelter information to a nearby device.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4 text-center">
            <div className="flex justify-center items-center gap-8 text-primary">
                <Smartphone className="h-16 w-16" />
                <div className="flex flex-col items-center">
                    <p className="text-sm font-bold text-muted-foreground">Sending Packet</p>
                    <div className="w-24 border-t-2 border-dashed border-primary my-2 animate-pulse"></div>
                    <p className="text-xs text-muted-foreground">{shelter.name}</p>
                </div>
                <Smartphone className="h-16 w-16" />
            </div>

            <div className='space-y-2'>
                 <Progress value={progress} className="w-full" />
                 <p className="text-sm font-medium text-muted-foreground">{getStatusMessage()}</p>
            </div>

            {status === 'sent' && (
                <div className='flex items-center justify-center gap-2 text-green-600'>
                    <CheckCircle className="h-6 w-6"/>
                    <p className="font-bold text-lg">Transfer Complete</p>
                </div>
            )}
        </div>
        <DialogFooter>
          <Button onClick={onClose} disabled={status !== 'sent'}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
