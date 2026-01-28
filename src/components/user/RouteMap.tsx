"use client";

import { useEffect } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L, { LatLngExpression } from 'leaflet';
import 'leaflet-routing-machine';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import "leaflet-defaulticon-compatibility";

interface RouteMapProps {
  userLocation: LatLngExpression;
  shelterLocation: LatLngExpression;
}

const Routing = ({ userLocation, shelterLocation }: RouteMapProps) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    const routingControl = L.Routing.control({
      waypoints: [
        L.latLng(userLocation),
        L.latLng(shelterLocation)
      ],
      routeWhileDragging: true,
      lineOptions: {
        styles: [{ color: 'hsl(var(--primary))', opacity: 0.8, weight: 6 }]
      },
      show: true,
      addWaypoints: false,
      draggableWaypoints: false,
      fitSelectedRoutes: true,
      createMarker: function(i: number, waypoint: any, n: number) {
        const marker = L.marker(waypoint.latLng, {
          draggable: false,
          icon: L.divIcon({
              className: 'bg-transparent border-0',
              html: `<div class="h-8 w-8 rounded-full flex items-center justify-center ${i === 0 ? 'bg-primary' : 'bg-accent'} text-primary-foreground font-bold shadow-lg"> ${i === 0 ? 'You' : 'S'} </div>`
          })
        });
        return marker;
      }
    }).addTo(map);

    return () => {
      // Workaround for a bug in leaflet-routing-machine:
      // An async route request can complete after the control has been removed,
      // causing an error. By nullifying the internal router, we prevent the
      // callback from executing.
      if (routingControl && (routingControl as any)._router) {
        (routingControl as any)._router = null;
      }
      map.removeControl(routingControl);
    };
  }, [map, userLocation, shelterLocation]);

  return null;
};

export default function RouteMap({ userLocation, shelterLocation }: RouteMapProps) {
  return (
    <MapContainer center={userLocation} zoom={13} scrollWheelZoom={true} className="w-full h-full">
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <Routing userLocation={userLocation} shelterLocation={shelterLocation} />
    </MapContainer>
  );
}
