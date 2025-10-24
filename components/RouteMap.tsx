"use client";
import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

interface Route {
  vehicle_id: string;
  route_id: string;
  start_time: string;
  end_time: string;
  start_location: { lat: number; lon: number };
  end_location: { lat: number; lon: number };
  path: Array<{ lat: number; lon: number; ts: string; speed: number }>;
  idle_points: Array<{ lat: number; lon: number; ts: string; duration_estimate: number }>;
  total_distance_km: number;
  duration_min: number;
}

interface RouteMapProps {
  routes: Route[];
  selectedVehicles?: string[];
}

export function RouteMap({ routes, selectedVehicles = [] }: RouteMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    // Calculate center from all routes
    const allPoints = routes.flatMap(r => r.path);
    const avgLat = allPoints.reduce((sum, p) => sum + p.lat, 0) / (allPoints.length || 1);
    const avgLon = allPoints.reduce((sum, p) => sum + p.lon, 0) / (allPoints.length || 1);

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

    map.current.on('load', () => {
      drawRoutes(routes);
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map.current || !map.current.isStyleLoaded()) return;
    const routesToShow = selectedVehicles.length > 0 
      ? routes.filter(r => selectedVehicles.includes(r.vehicle_id))
      : routes;
    drawRoutes(routesToShow);
  }, [selectedVehicles]);

  const drawRoutes = (routesToDraw: Route[]) => {
    if (!map.current || !map.current.isStyleLoaded()) return;

    const mapInstance = map.current;
    
    // Remove old layers and sources safely
    try {
      if (mapInstance.getLayer('routes')) mapInstance.removeLayer('routes');
      if (mapInstance.getLayer('idle-points')) mapInstance.removeLayer('idle-points');
      if (mapInstance.getSource('routes')) mapInstance.removeSource('routes');
      if (mapInstance.getSource('idle-points')) mapInstance.removeSource('idle-points');
    } catch (e) {
      // Ignore errors if layers/sources don't exist
    }

    // Define color pool - same as in page.tsx
    const colorPool = [
      'hsl(0, 70%, 50%)',     // Red
      'hsl(30, 70%, 50%)',    // Orange
      'hsl(60, 70%, 50%)',    // Yellow
      'hsl(120, 70%, 50%)',   // Green
      'hsl(180, 70%, 50%)',   // Cyan
      'hsl(210, 70%, 50%)',   // Blue
      'hsl(270, 70%, 50%)',   // Purple
      'hsl(300, 70%, 50%)',   // Magenta
      'hsl(15, 70%, 50%)',    // Red-Orange
      'hsl(45, 70%, 50%)',    // Gold
      'hsl(90, 70%, 50%)',    // Lime
      'hsl(150, 70%, 50%)',   // Spring Green
      'hsl(195, 70%, 50%)',   // Sky Blue
      'hsl(240, 70%, 50%)',   // Indigo
      'hsl(285, 70%, 50%)',   // Violet
      'hsl(330, 70%, 50%)',   // Pink
    ];

    // Assign colors to vehicles based on selection order
    const vehicleColors: { [key: string]: string } = {};
    selectedVehicles.forEach((vehicleId, index) => {
      vehicleColors[vehicleId] = colorPool[index % colorPool.length];
    });

    // Use the same colors for routes that are shown
    routesToDraw.forEach(route => {
      if (!vehicleColors[route.vehicle_id]) {
        // Fallback for any routes not in selectedVehicles
        const index = Object.keys(vehicleColors).length;
        vehicleColors[route.vehicle_id] = colorPool[index % colorPool.length];
      }
    });

    // Prepare route lines GeoJSON
    const routeLines = {
      type: 'FeatureCollection' as const,
      features: routesToDraw.map(route => ({
        type: 'Feature' as const,
        geometry: {
          type: 'LineString' as const,
          coordinates: route.path.map(p => [p.lon, p.lat])
        },
        properties: {
          vehicle_id: route.vehicle_id,
          route_id: route.route_id,
          color: vehicleColors[route.vehicle_id],
          start_time: route.start_time,
          distance: route.total_distance_km,
          duration: route.duration_min
        }
      }))
    };

    // Add route lines
    mapInstance.addSource('routes', {
      type: 'geojson',
      data: routeLines
    });

    mapInstance.addLayer({
      id: 'routes',
      type: 'line',
      source: 'routes',
      paint: {
        'line-color': ['get', 'color'],
        'line-width': 3,
        'line-opacity': 0.8
      }
    });

    // Prepare idle points GeoJSON
    const idlePoints = {
      type: 'FeatureCollection' as const,
      features: routesToDraw.flatMap(route =>
        route.idle_points.map(idle => ({
          type: 'Feature' as const,
          geometry: {
            type: 'Point' as const,
            coordinates: [idle.lon, idle.lat]
          },
          properties: {
            vehicle_id: route.vehicle_id,
            timestamp: idle.ts
          }
        }))
      )
    };

    // Add idle point markers
    mapInstance.addSource('idle-points', {
      type: 'geojson',
      data: idlePoints
    });

    mapInstance.addLayer({
      id: 'idle-points',
      type: 'circle',
      source: 'idle-points',
      paint: {
        'circle-radius': 8,
        'circle-color': '#ef4444',
        'circle-stroke-color': '#fff',
        'circle-stroke-width': 2,
        'circle-opacity': 0.8
      }
    });

    // Add click handlers for routes
    mapInstance.on('click', 'routes', (e) => {
      if (!e.features || !e.features[0]) return;
      const props = e.features[0].properties;
      new maplibregl.Popup()
        .setLngLat(e.lngLat)
        .setHTML(`
          <div style="color: #000; padding: 8px;">
            <strong>${props?.vehicle_id}</strong><br/>
            Route: ${new Date(props?.start_time).toLocaleString()}<br/>
            Distance: ${props?.distance?.toFixed(1)} km<br/>
            Duration: ${props?.duration?.toFixed(0)} min
          </div>
        `)
        .addTo(mapInstance);
    });

    // Add click handlers for idle points
    mapInstance.on('click', 'idle-points', (e) => {
      if (!e.features || !e.features[0]) return;
      const props = e.features[0].properties;
      const coords = e.lngLat;
      const googleMapsUrl = `https://www.google.com/maps?q=${coords.lat},${coords.lng}`;
      
      new maplibregl.Popup()
        .setLngLat(e.lngLat)
        .setHTML(`
          <div style="color: #000; padding: 8px;">
            <strong>🛑 Idle Point</strong><br/>
            Vehicle: ${props?.vehicle_id}<br/>
            Time: ${new Date(props?.timestamp).toLocaleString()}<br/>
            <a href="${googleMapsUrl}" target="_blank" rel="noopener noreferrer" 
               style="color: #1a73e8; text-decoration: none; font-weight: 600; margin-top: 4px; display: inline-block;">
              📍 View in Google Maps →
            </a>
          </div>
        `)
        .addTo(mapInstance);
    });

    // Change cursor on hover
    mapInstance.on('mouseenter', 'routes', () => {
      mapInstance.getCanvas().style.cursor = 'pointer';
    });
    mapInstance.on('mouseleave', 'routes', () => {
      mapInstance.getCanvas().style.cursor = '';
    });

    // Store vehicle colors for legend
    return vehicleColors;
  };

  // Color pool - same as in page.tsx
  const colorPool = [
    'hsl(0, 70%, 50%)',     // Red
    'hsl(30, 70%, 50%)',    // Orange
    'hsl(60, 70%, 50%)',    // Yellow
    'hsl(120, 70%, 50%)',   // Green
    'hsl(180, 70%, 50%)',   // Cyan
    'hsl(210, 70%, 50%)',   // Blue
    'hsl(270, 70%, 50%)',   // Purple
    'hsl(300, 70%, 50%)',   // Magenta
    'hsl(15, 70%, 50%)',    // Red-Orange
    'hsl(45, 70%, 50%)',    // Gold
    'hsl(90, 70%, 50%)',    // Lime
    'hsl(150, 70%, 50%)',   // Spring Green
    'hsl(195, 70%, 50%)',   // Sky Blue
    'hsl(240, 70%, 50%)',   // Indigo
    'hsl(285, 70%, 50%)',   // Violet
    'hsl(330, 70%, 50%)',   // Pink
  ];

  // Helper function to get vehicle color based on selection order
  const getVehicleColor = (vehicleId: string) => {
    const index = selectedVehicles.indexOf(vehicleId);
    if (index === -1) return 'transparent';
    return colorPool[index % colorPool.length];
  };

  // Get colors for selected vehicles
  const selectedRoutesToShow = selectedVehicles.length > 0 
    ? routes.filter(r => selectedVehicles.includes(r.vehicle_id))
    : routes;
  
  const uniqueSelectedVehicles = [...new Set(selectedRoutesToShow.map(r => r.vehicle_id))];

  return (
    <div className="relative">
      {/* Vehicle Color Legend - Show only when vehicles are selected */}
      {uniqueSelectedVehicles.length > 0 && uniqueSelectedVehicles.length <= 10 && (
        <div className="absolute top-4 right-4 z-10 bg-white/95 backdrop-blur-sm rounded-lg p-3 shadow-lg border border-slate-200 max-w-xs">
          <div className="text-xs space-y-1.5 text-slate-700">
            <div className="font-semibold mb-2">Selected Vehicles</div>
            {uniqueSelectedVehicles.map(vehicleId => (
              <div key={vehicleId} className="flex items-center gap-2">
                <div 
                  className="w-6 h-1 rounded"
                  style={{ background: getVehicleColor(vehicleId) }}
                ></div>
                <span className="font-mono text-[11px]">{vehicleId}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Map Legend */}
      <div className="absolute bottom-4 right-4 z-10 bg-white/95 backdrop-blur-sm rounded-lg p-3 shadow-lg border border-slate-200">
        <div className="text-xs space-y-2 text-slate-700">
          <div className="font-semibold mb-2">Map Legend</div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-1 bg-blue-500"></div>
            <span>Vehicle Route</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500 border-2 border-white"></div>
            <span>Idle Point</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-2 pt-2 border-t border-slate-200">
            {selectedVehicles.length > 0 ? `Showing ${selectedVehicles.length} vehicle(s)` : 'Select vehicles below'}
          </div>
        </div>
      </div>

      <div ref={mapContainer} className="w-full h-full min-h-[600px] rounded-lg" />
    </div>
  );
}
