"use client";

import { useEffect } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L, { LatLngExpression } from 'leaflet';
import 'leaflet-routing-machine';

interface RouteMapProps {
  userLocation: LatLngExpression;
  shelterLocation: LatLngExpression;
}

const Routing = ({ userLocation, shelterLocation }: RouteMapProps) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    // A fix for the routing machine using old icons
    // @ts-ignore
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
    });


    const routingControl = L.Routing.control({
      waypoints: [
        L.latLng(userLocation),
        L.latLng(shelterLocation)
      ],
      routeWhileDragging: true,
      lineOptions: {
        styles: [{ color: '#2563eb', opacity: 0.8, weight: 6 }]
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
              html: `<div class="h-8 w-8 rounded-full flex items-center justify-center ${i === 0 ? 'bg-blue-500' : 'bg-green-500'} text-white font-bold shadow-lg"> ${i === 0 ? 'You' : 'S'} </div>`
          })
        });
        return marker;
      }
    }).addTo(map);

    return () => {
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
