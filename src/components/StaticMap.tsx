"use client";

import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import "leaflet-defaulticon-compatibility";

import { MapContainer, TileLayer, Marker, Tooltip, useMap, Polyline } from 'react-leaflet';
import type { Shelter } from "@/lib/types";
import { LatLngExpression, divIcon } from 'leaflet';
import { Building } from 'lucide-react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useEffect } from 'react';

interface InteractiveMapProps {
  shelters: (Shelter & {distance: number})[];
  selectedShelter?: Shelter | null;
  center: LatLngExpression;
  userLocation: LatLngExpression | null;
}

function ChangeView({ center, zoom }: { center: LatLngExpression, zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [map, center, zoom]);
  return null;
}

export default function StaticMap({ shelters, selectedShelter, center, userLocation }: InteractiveMapProps) {
  
  const createIcon = (shelter: Shelter) => {
    const isSelected = selectedShelter?.id === shelter.id;
    const iconMarkup = renderToStaticMarkup(
      <Building className={`h-6 w-6 transition-all duration-300 ${isSelected ? 'text-accent scale-150' : 'text-primary'} drop-shadow-md`}/>
    );
    return divIcon({
      html: iconMarkup,
      className: 'bg-transparent border-0'
    });
  };
  
  const pathOptions = { color: 'var(--primary)', dashArray: '5, 10', weight: 3 };

  return (
    <MapContainer center={center} zoom={13} scrollWheelZoom={true} className="w-full h-full rounded-lg shadow-lg">
      <ChangeView center={center} zoom={13} />
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {userLocation && (
        <Marker position={userLocation}>
            <Tooltip>Your Location</Tooltip>
        </Marker>
      )}
      {shelters.map(shelter => (
        <Marker 
          key={shelter.id} 
          position={[shelter.location.lat, shelter.location.lng]}
          icon={createIcon(shelter)}
        >
          <Tooltip>
            <p className="font-bold">{shelter.name}</p>
            <p className="text-sm text-muted-foreground">{shelter.location.area}</p>
            <p className="text-sm">{shelter.distance.toFixed(1)} km away</p>
          </Tooltip>
        </Marker>
      ))}
      {selectedShelter && userLocation && (
        <Polyline 
            pathOptions={pathOptions}
            positions={[userLocation, [selectedShelter.location.lat, selectedShelter.location.lng]]} 
        />
      )}
    </MapContainer>
  );
}
