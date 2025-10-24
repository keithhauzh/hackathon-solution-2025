"use client";
import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapProps {
  locations: Array<{ lat: number; lon: number; idle_min: number; cell_id: string; unique_vehicles: number }>;
  onLocationClick?: (cellId: string) => void;
}

export function IdleHotspotMap({ locations, onLocationClick }: MapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    // Make callback available globally for popup buttons
    if (onLocationClick) {
      (window as any).showVehicleDetails = onLocationClick;
    }

    // Calculate center from locations
    const avgLat = locations.reduce((sum, l) => sum + l.lat, 0) / (locations.length || 1);
    const avgLon = locations.reduce((sum, l) => sum + l.lon, 0) / (locations.length || 1);

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          }
        },
        layers: [
          {
            id: 'osm',
            type: 'raster',
            source: 'osm',
            minzoom: 0,
            maxzoom: 19
          }
        ]
      },
      center: [avgLon, avgLat],
      zoom: 11
    });

    // Add markers for each location
    locations.forEach(loc => {
      const size = Math.min(80, 30 + loc.idle_min / 3); // scale by idle time
      const opacity = Math.min(0.7, 0.3 + loc.idle_min / 400);
      const googleMapsUrl = `https://www.google.com/maps?q=${loc.lat},${loc.lon}`;
      
      const el = document.createElement('div');
      el.className = 'idle-marker';
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.borderRadius = '50%';
      el.style.background = `rgba(239, 68, 68, ${opacity})`;
      el.style.border = '3px solid rgba(255, 255, 255, 0.8)';
      el.style.cursor = 'pointer';
      el.style.boxShadow = '0 4px 6px rgba(0,0,0,0.3)';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';
      el.style.color = 'white';
      el.style.fontSize = '12px';
      el.style.fontWeight = 'bold';
      el.innerHTML = loc.unique_vehicles.toString();
      el.title = `${Math.round(loc.idle_min)} min idle, ${loc.unique_vehicles} vehicles`;

      const popup = new maplibregl.Popup({ offset: 25 }).setHTML(
        `<div style="color: #000; padding: 8px;">
          <strong>🔥 Idle Hotspot</strong><br/>
          <strong style="color: #dc2626; font-size: 18px;">${Math.round(loc.idle_min)} minutes</strong> wasted<br/>
          ${loc.unique_vehicles} vehicle${loc.unique_vehicles > 1 ? 's' : ''} affected<br/>
          <span style="font-size: 11px; color: #666;">
            ${loc.lat.toFixed(5)}°N, ${loc.lon.toFixed(5)}°E
          </span><br/>
          <div style="margin-top: 8px; display: flex; gap: 8px;">
            <a href="${googleMapsUrl}" target="_blank" rel="noopener noreferrer" 
               style="color: #1a73e8; text-decoration: none; font-weight: 600; font-size: 12px;">
              📍 Google Maps
            </a>
            <button 
              onclick="window.showVehicleDetails('${loc.cell_id}')"
              style="color: #fff; background: #ea580c; border: none; padding: 4px 8px; border-radius: 4px; font-weight: 600; cursor: pointer; font-size: 12px;"
            >
              � View Vehicles
            </button>
          </div>
        </div>`
      );

      new maplibregl.Marker({ element: el })
        .setLngLat([loc.lon, loc.lat])
        .setPopup(popup)
        .addTo(map.current!);
    });

    return () => {
      map.current?.remove();
      map.current = null;
      // Clean up global callback
      if ((window as any).showVehicleDetails) {
        delete (window as any).showVehicleDetails;
      }
    };
  }, [locations, onLocationClick]);

  return <div ref={mapContainer} className="w-full h-full min-h-[400px] rounded-lg" />;
}
