"use client";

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
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAppContext } from '@/contexts/AppContext';

const formSchema = z.object({
  name: z.string().min(3, { message: "Name must be at least 3 characters." }),
  area: z.string().min(3, { message: "Area must be at least 3 characters." }),
  landmark: z.string().min(3, { message: "Landmark must be at least 3 characters." }),
  totalCapacity: z.coerce.number().min(1, { message: "Capacity must be at least 1." }),
});

type FormData = z.infer<typeof formSchema>;

interface AddShelterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AddShelterDialog({ open, onOpenChange }: AddShelterDialogProps) {
  const { addShelter } = useAppContext();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      area: "",
      landmark: "",
      totalCapacity: 10,
    },
  });

  const onSubmit: SubmitHandler<FormData> = (data) => {
    addShelter(data);
    onOpenChange(false);
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) form.reset();
      onOpenChange(isOpen);
    }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Shelter</DialogTitle>
          <DialogDescription>
            Add a new temporary shelter or relief point to the network.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Shelter Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Azad Maidan Relief Camp" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="area"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Area / Suburb</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Fort" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="landmark"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nearby Landmark</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Near CST Station" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="totalCapacity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total Capacity</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">Cancel</Button>
              </DialogClose>
              <Button type="submit">Add Shelter</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
