"use client";
import React from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { computeAvoidable, type DashboardData } from '@/lib/data'
import { HourOfWeekHeatmap } from '@/components/HourOfWeekHeatmap'
import { VehicleIdleChart } from '@/components/VehicleIdleChart'
import { HourOfWeekChart } from '@/components/HourOfWeekChart'
import { RouteMap } from '@/components/RouteMap'
import { ThemeToggle } from '@/components/ThemeToggle'
import Link from 'next/link'
import 'maplibre-gl/dist/maplibre-gl.css'

export default function Page(){
  const [data, setData] = React.useState<DashboardData>({
    episodes: [],
    vehicle_summary: [],
    location_summary: [],
    hour_of_week_counts: Array(168).fill(0)
  })
  const [loading, setLoading] = React.useState(true)
  const [cap, setCap] = React.useState(5)
  const [selectedVehicles, setSelectedVehicles] = React.useState<string[]>([])
  
  // Define a pool of distinct colors for selected vehicles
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

  // Map selected vehicles to colors (assign colors based on selection order)
  const getVehicleColor = (vehicleId: string): string => {
    const index = selectedVehicles.indexOf(vehicleId);
    if (index === -1) return 'transparent';
    return colorPool[index % colorPool.length];
  };
  
  const toggleVehicle = (vehicleId: string) => {
    setSelectedVehicles(prev => 
      prev.includes(vehicleId) 
        ? prev.filter(v => v !== vehicleId)
        : [...prev, vehicleId]
    );
  };
  
  React.useEffect(() => {
    fetch('/idle_data.json')
      .then(res => res.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(err => { console.error(err); setLoading(false); })
  }, [])
  
  if (loading) return <div className="text-center py-12 text-muted">Loading real vehicle data...</div>
  
  const avoid = computeAvoidable(data, cap)

  const totalIdleMin = Math.round(data.vehicle_summary.reduce((s,v)=>s+v.idle_min,0))
  const totalIdleHours = Math.round(totalIdleMin / 60)
  const totalCost = Math.round(data.vehicle_summary.reduce((s,v)=>s+v.idle_cost_myr,0))
  const totalEpisodes = data.episodes.length

  return (
    <div className="space-y-6">
      {/* Navigation */}
      <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'var(--border-secondary)' }}>
        <div className="flex flex-col leading-tight font-bold" style={{ color: 'var(--text-primary)' }}>
          <span className="text-4xl tracking-wide">SAVE</span>
          <span className="text-4xl ml-4 tracking-wide">TRUCKS</span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link 
            href="/hotspots" 
            className="text-sm px-4 py-2 rounded transition font-semibold text-white"
            style={{ background: 'var(--accent-orange)' }}
          >
            🔥 View Idle Hotspots →
          </Link>
        </div>
      </div>

      {/* Hero Message */}
      <div className="rounded-lg p-6 border" style={{ 
        background: 'var(--bg-accent)',
        borderColor: 'var(--border-secondary)'
      }}>
        <h2 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
          💰 Your Fleet Wasted MYR {totalCost.toLocaleString()} in Idle Fuel
        </h2>
        <p className="text-lg" style={{ color: 'var(--text-secondary)' }}>
          {totalIdleHours.toLocaleString()} hours of engine idling detected across {data.vehicle_summary.length} vehicles with {totalEpisodes} idle incidents.
        </p>
      </div>

      <section className="grid md:grid-cols-4 gap-4">
        <div className="kpi">
          <div className="label">Total Wasted Hours</div>
          <div className="value">{totalIdleHours.toLocaleString()}</div>
          <div className="text-xs text-muted mt-1">Engine running while parked</div>
        </div>
        <div className="kpi">
          <div className="label">Fuel Cost Wasted</div>
          <div className="value">MYR {totalCost.toLocaleString()}</div>
          <div className="text-xs text-muted mt-1">@ MYR 3.50/litre</div>
        </div>
        <div className="kpi">
          <div className="label">Idle Incidents</div>
          <div className="value">{totalEpisodes}</div>
          <div className="text-xs text-muted mt-1">Total events detected</div>
        </div>
        <div className="kpi">
          <div className="label">Problem Locations</div>
          <div className="value">{data.location_summary.length}</div>
          <div className="text-xs text-muted mt-1">Hotspots identified</div>
        </div>
      </section>

      <section>
        <Card>
          <CardHeader>🗺️ Vehicle Routes & Idle Points Map</CardHeader>
          <CardContent>
            <div className="rounded p-3 mb-3 border" style={{ 
              background: 'var(--bg-tertiary)',
              borderColor: 'var(--border-secondary)'
            }}>
              <p className="text-sm mb-2" style={{ color: 'var(--text-primary)' }}><strong>Understanding the Map</strong></p>
              <p className="text-xs mb-2" style={{ color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--accent-red)' }}>Red dots (🔴)</strong> show locations where vehicles had their engines running while stationary (speed ≈ 0 km/h). 
                Each red dot represents wasted fuel. Select vehicles below to display their routes - each gets a unique color.
              </p>
              <p className="text-xs" style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                📊 <strong>Data Sampling:</strong> The dashboard analyzes all <strong>{totalEpisodes.toLocaleString()} idle incidents</strong> for statistics and costs. 
                The map displays a representative sample (2 routes per vehicle, max 10 idle markers per route) for performance. 
                All {data.location_summary.length} problem locations are identified in the full dataset.
              </p>
            </div>
            <div style={{ height: '600px', borderRadius: '8px', overflow: 'hidden' }}>
              {data.routes && data.routes.length > 0 ? (
                <RouteMap 
                  routes={data.routes} 
                  selectedVehicles={selectedVehicles}
                />
              ) : (
                <div className="flex items-center justify-center h-full bg-slate-800/50 rounded">
                  <p className="text-muted">No route data available</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      <section>
        <Card>
          <CardHeader>🚛 All Vehicles - Select to Display on Map</CardHeader>
          <CardContent>
            <p className="text-sm text-muted mb-4">
              Check the boxes to add vehicles to the map. <strong>Selected vehicles are assigned distinct colors</strong> automatically - the color bar shows each vehicle's route color on the map.
            </p>
            <div className="space-y-3">
              <div className="flex items-center gap-3 pb-2 border-b" style={{ borderColor: 'var(--border-primary)' }}>
                <button
                  onClick={() => setSelectedVehicles(selectedVehicles.length === data.vehicle_summary.length ? [] : data.vehicle_summary.map(v => v.vehicle_id))}
                  className="text-xs px-3 py-1 rounded text-white"
                  style={{ background: 'var(--text-muted)' }}
                >
                  {selectedVehicles.length === data.vehicle_summary.length ? 'Deselect All' : 'Select All'}
                </button>
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {selectedVehicles.length} of {data.vehicle_summary.length} vehicles selected
                </span>
              </div>
              
              {/* Table Header */}
              <div className="grid grid-cols-[40px_10px_110px_1fr_1fr_1fr_1fr_80px] gap-3 px-3 py-2 text-xs font-semibold border-b" style={{ 
                color: 'var(--text-secondary)',
                borderColor: 'var(--border-secondary)'
              }}>
                <div></div>
                <div></div>
                <div>Vehicle ID</div>
                <div>Idle Time</div>
                <div>Cost Wasted</div>
                <div>Idle Events</div>
                <div>Routes</div>
                <div className="text-center">Status</div>
              </div>

              {/* Vehicle Rows */}
              <div className="space-y-1 max-h-[500px] overflow-y-auto pr-2">
                {data.vehicle_summary.map((vehicle) => {
                  const episodeCount = data.episodes.filter(e => e.vehicle_id === vehicle.vehicle_id).length;
                  const routeCount = data.routes?.filter(r => r.vehicle_id === vehicle.vehicle_id).length || 0;
                  const isSelected = selectedVehicles.includes(vehicle.vehicle_id);
                  const vehicleColor = getVehicleColor(vehicle.vehicle_id);
                  
                  return (
                    <div
                      key={vehicle.vehicle_id}
                      className="grid grid-cols-[40px_10px_110px_1fr_1fr_1fr_1fr_80px] gap-3 items-center px-3 py-2.5 rounded border transition-all cursor-pointer hover:shadow-sm"
                      style={{
                        background: isSelected ? 'var(--bg-accent)' : 'var(--bg-secondary)',
                        borderColor: isSelected ? vehicleColor : 'var(--border-primary)',
                        borderWidth: isSelected ? '2px' : '1px'
                      }}
                      onClick={() => toggleVehicle(vehicle.vehicle_id)}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleVehicle(vehicle.vehicle_id)}
                        onClick={(e) => e.stopPropagation()}
                        className="w-4 h-4 cursor-pointer"
                      />
                      
                      {/* Color indicator bar - only visible when selected */}
                      {isSelected ? (
                        <div 
                          className="w-2 h-10 rounded-sm"
                          style={{ background: vehicleColor }}
                          title={`${vehicle.vehicle_id} route color`}
                        ></div>
                      ) : (
                        <div className="w-2"></div>
                      )}
                      
                      <div className="font-mono text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                        {vehicle.vehicle_id}
                      </div>
                      
                      <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {Math.round(vehicle.idle_min)} min
                      </div>
                      
                      <div className="text-sm font-semibold" style={{ color: 'var(--accent-red)' }}>
                        MYR {vehicle.idle_cost_myr.toFixed(2)}
                      </div>
                      
                      <div className="text-sm" style={{ color: 'var(--text-primary)' }}>
                        {episodeCount}
                      </div>
                      
                      <div className="text-sm" style={{ color: 'var(--text-primary)' }}>
                        {routeCount}
                      </div>
                      
                      <div className="text-center">
                        {isSelected ? (
                          <span className="text-xs px-2 py-1 rounded" style={{ 
                            background: 'var(--accent-orange)',
                            color: 'white'
                          }}>
                            ON MAP
                          </span>
                        ) : (
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            —
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>📅 When Does Idling Happen?</CardHeader>
          <CardContent>
            <p className="text-sm text-muted mb-3">Idle events throughout the week. Look for patterns in specific days/times.</p>
            <HourOfWeekChart hourOfWeek={data.hour_of_week_counts} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>🚛 Worst Offending Vehicles</CardHeader>
          <CardContent>
            <p className="text-sm text-muted mb-3">Blue bars = total idle time.</p>
            <VehicleIdleChart vehicles={data.vehicle_summary} />
          </CardContent>
        </Card>
      </section>

      <section className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>💰 Savings Calculator</CardHeader>
          <CardContent>
            <p className="text-sm text-muted mb-4">If drivers shut off engines after a few minutes instead of leaving them idle, how much could you save?</p>
            <div className="flex items-center gap-3 mb-4">
              <label className="text-sm">Idle time limit:</label>
              <input type="range" min={1} max={15} value={cap} onChange={e=>setCap(parseInt(e.target.value))} className="flex-1"/>
              <div className="text-sm font-semibold">{cap} min</div>
            </div>
            <div className="bg-green-900/20 border border-green-900/30 rounded p-4">
              <div className="text-sm text-muted mb-1">Potential Monthly Savings:</div>
              <div className="text-2xl font-bold text-green-400">MYR {avoid.avoidCost.toLocaleString()}</div>
              <div className="text-sm text-muted mt-1">{avoid.avoidLitres} litres saved</div>
            </div>
          </CardContent>
        </Card>
      </section>

      <div className="text-xs text-muted text-center">Dashboard showing real vehicle data from {data.vehicle_summary.length} vehicles.</div>
    </div>
  )
}
