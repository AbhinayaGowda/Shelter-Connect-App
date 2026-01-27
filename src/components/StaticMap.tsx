"use client";

import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import type { Shelter } from "@/lib/types";
import { Building } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface StaticMapProps {
  shelters: Shelter[];
  selectedShelter?: Shelter;
}

const mumbaiBounds = {
  lat: { min: 18.8, max: 19.3 },
  lng: { min: 72.75, max: 73.0 },
};

export default function StaticMap({ shelters, selectedShelter }: StaticMapProps) {
  const mapImage = PlaceHolderImages.find(img => img.id === 'mumbai-map');

  if (!mapImage) return null;

  const getPosition = (lat: number, lng: number) => {
    const top = ((mumbaiBounds.lat.max - lat) / (mumbaiBounds.lat.max - mumbaiBounds.lat.min)) * 100;
    const left = ((lng - mumbaiBounds.lng.min) / (mumbaiBounds.lng.max - mumbaiBounds.lng.min)) * 100;
    return { top: `${top}%`, left: `${left}%` };
  };

  return (
    <div className="w-full h-64 md:h-96 rounded-lg overflow-hidden relative border shadow-lg">
      <TooltipProvider>
        <Image
          src={mapImage.imageUrl}
          alt={mapImage.description}
          data-ai-hint={mapImage.imageHint}
          fill
          style={{ objectFit: 'cover' }}
          priority
        />
        {shelters.map(shelter => {
          const { top, left } = getPosition(shelter.location.lat, shelter.location.lng);
          const isSelected = selectedShelter?.id === shelter.id;
          return (
            <Tooltip key={shelter.id}>
              <TooltipTrigger asChild>
                <div
                  className="absolute transform -translate-x-1/2 -translate-y-1/2"
                  style={{ top, left }}
                >
                  <Building className={`h-6 w-6 transition-all duration-300 ${isSelected ? 'text-accent scale-150' : 'text-primary'} drop-shadow-md`}/>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="font-bold">{shelter.name}</p>
                <p className="text-sm text-muted-foreground">{shelter.location.area}</p>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </TooltipProvider>
    </div>
  );
}
