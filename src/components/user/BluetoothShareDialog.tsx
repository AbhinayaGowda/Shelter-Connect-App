"use client";

import { useState } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Shelter } from '@/lib/types';
import { Rss } from 'lucide-react';
import BluetoothShareSimulation from './BluetoothShareSimulation';

const formSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  numPeople: z.coerce.number().min(1, { message: "Must be at least 1 person." }),
  needs: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface BluetoothShareDialogProps {
  shelter: Shelter;
  onClose: () => void;
}

export default function BluetoothShareDialog({ shelter, onClose }: BluetoothShareDialogProps) {
  const [shareData, setShareData] = useState<FormData | null>(null);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      numPeople: 1,
      needs: "",
    },
  });

  const onSubmit: SubmitHandler<FormData> = (data) => {
    setShareData(data);
  };
  
  const handleSimulationDone = () => {
    onClose();
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rss className="h-5 w-5" />
            Share Shelter Info via Bluetooth
          </DialogTitle>
          <DialogDescription>
            {shareData 
                ? 'Simulating sending shelter information to a nearby device.'
                : 'Briefly provide some info to send along with the shelter details.'
            }
          </DialogDescription>
        </DialogHeader>

        {!shareData ? (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Your Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Priya Singh" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="numPeople"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Number of People</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="needs"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Specific Needs (Optional)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="e.g., traveling with an infant, need medical attention..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
                <Button type="submit">Share via Bluetooth</Button>
              </DialogFooter>
            </form>
          </Form>
        ) : (
            <BluetoothShareSimulation shelter={shelter} shareData={shareData} onDone={handleSimulationDone} />
        )}
      </DialogContent>
    </Dialog>
  );
}
