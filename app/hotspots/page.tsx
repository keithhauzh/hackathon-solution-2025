"use client";
import React from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { IdleHotspotMap } from '@/components/IdleHotspotMap'
import { ThemeToggle } from '@/components/ThemeToggle'
import Link from 'next/link'
import type { DashboardData } from '@/lib/data'
import 'maplibre-gl/dist/maplibre-gl.css'

export default function HotspotsPage() {
  const [data, setData] = React.useState<DashboardData>({
    episodes: [],
    vehicle_summary: [],
    location_summary: [],
    hour_of_week_counts: Array(168).fill(0)
  })
  const [loading, setLoading] = React.useState(true)
  const [selectedLocation, setSelectedLocation] = React.useState<string | null>(null)
  
  // Scalability features
  const [minVehicles, setMinVehicles] = React.useState(4)
  const [sortBy, setSortBy] = React.useState<'idle_time' | 'vehicles' | 'cost'>('idle_time')
  const [searchQuery, setSearchQuery] = React.useState('')
  const [currentPage, setCurrentPage] = React.useState(1)
  const itemsPerPage = 20
  
  React.useEffect(() => {
    fetch('/idle_data.json')
      .then(res => res.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(err => { console.error(err); setLoading(false); })
  }, [])
  
  if (loading) return <div className="text-center py-12 text-muted">Loading hotspot data...</div>
  
  // Filter and sort hotspots with scalability features
  let filteredHotspots = data.location_summary.filter(loc => loc.unique_vehicles >= minVehicles)
  
  // Search filter (by coordinates or cell_id)
  if (searchQuery) {
    filteredHotspots = filteredHotspots.filter(loc => 
      loc.cell_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.lat.toFixed(5).includes(searchQuery) ||
      loc.lon.toFixed(5).includes(searchQuery)
    )
  }
  
  // Sort
  filteredHotspots.sort((a, b) => {
    switch (sortBy) {
      case 'vehicles':
        return b.unique_vehicles - a.unique_vehicles
      case 'cost':
        const costA = a.idle_min * 2.5 * 3.5 / 60
        const costB = b.idle_min * 2.5 * 3.5 / 60
        return costB - costA
      case 'idle_time':
      default:
        return b.idle_min - a.idle_min
    }
  })
  
  // Pagination
  const totalPages = Math.ceil(filteredHotspots.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedHotspots = filteredHotspots.slice(startIndex, startIndex + itemsPerPage)
  
  const totalIdleCost = Math.round(filteredHotspots.reduce((s,loc)=>s+loc.idle_min,0) * 2.5 * 3.5 / 60)
  
  // Get vehicle details for selected location
  const getVehiclesAtLocation = (cellId: string) => {
    const episodes = data.episodes.filter(e => e.cell_id === cellId)
    const vehicleMap = new Map<string, number>()
    
    episodes.forEach(ep => {
      const current = vehicleMap.get(ep.vehicle_id) || 0
      vehicleMap.set(ep.vehicle_id, current + ep.duration_min)
    })
    
    return Array.from(vehicleMap.entries())
      .map(([vehicle_id, idle_min]) => ({ vehicle_id, idle_min }))
      .sort((a, b) => b.idle_min - a.idle_min)
  }
  
  return (
    <div className="space-y-6">
      {/* Vehicle Details Modal */}
      {selectedLocation && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={() => setSelectedLocation(null)}
        >
          <div 
            className="rounded-lg p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto border"
            style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-secondary)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>🚛 Vehicles at This Hotspot</h3>
              <button 
                onClick={() => setSelectedLocation(null)}
                className="text-2xl transition"
                style={{ color: 'var(--accent-red)' }}
              >
                ×
              </button>
            </div>
            
            <div className="space-y-2">
              {getVehiclesAtLocation(selectedLocation).length === 0 ? (
                <div className="text-center py-8" style={{ color: 'var(--text-secondary)' }}>
                  <p className="text-lg mb-2">No vehicle data found</p>
                  <p className="text-sm">Cell ID: {selectedLocation}</p>
                  <p className="text-xs mt-2">Total episodes in data: {data.episodes.length}</p>
                </div>
              ) : (
                getVehiclesAtLocation(selectedLocation).map(({ vehicle_id, idle_min }) => (
                  <div 
                    key={vehicle_id}
                    className="flex items-center justify-between p-3 rounded border"
                    style={{ background: 'var(--bg-tertiary)', borderColor: 'var(--border-primary)' }}
                  >
                    <div className="font-mono font-bold" style={{ color: 'var(--text-primary)' }}>{vehicle_id}</div>
                    <div className="flex items-center gap-4">
                      <div className="text-sm">
                        <span style={{ color: 'var(--text-secondary)' }}>Idle Time:</span>{' '}
                        <span className="font-semibold" style={{ color: 'var(--accent-orange)' }}>{Math.round(idle_min)} min</span>
                      </div>
                      <div className="text-sm">
                        <span style={{ color: 'var(--text-secondary)' }}>Cost:</span>{' '}
                        <span className="font-semibold" style={{ color: 'var(--accent-red)' }}>
                          MYR {Math.round(idle_min * 2.5 * 3.5 / 60)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div className="mt-4 pt-4 border-t text-sm" style={{ 
              borderColor: 'var(--border-primary)',
              color: 'var(--text-secondary)' 
            }}>
              Total: {getVehiclesAtLocation(selectedLocation).length} vehicle(s) idled at this location
            </div>
          </div>
        </div>
      )}
      
      {/* Navigation */}
      <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'var(--border-secondary)' }}>
        <div className="flex flex-col leading-tight font-bold" style={{ color: 'var(--text-primary)' }}>
          <span className="text-4xl tracking-wide">SAVE</span>
          <span className="text-4xl ml-4 tracking-wide">TRUCKS</span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link href="/" className="text-sm px-4 py-2 rounded transition text-white" style={{ background: 'var(--text-muted)' }}>
            ← Back to Dashboard
          </Link>
        </div>
      </div>

      {/* Hero */}
      <div className="rounded-lg p-6 border" style={{ 
        background: 'var(--bg-accent)',
        borderColor: 'var(--border-secondary)'
      }}>
        <h2 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
          🎯 {filteredHotspots.length} Critical Problem Locations Detected
        </h2>
        <p className="text-lg" style={{ color: 'var(--text-secondary)' }}>
          Showing locations where <strong>{minVehicles} or more vehicles</strong> repeatedly idle. These are systemic issues requiring immediate attention.
        </p>
      </div>

      {/* Stats */}
      <section className="grid md:grid-cols-3 gap-4">
        <div className="kpi">
          <div className="label">Critical Locations</div>
          <div className="value">{filteredHotspots.length}</div>
          <div className="text-xs text-muted mt-1">{minVehicles}+ vehicles affected</div>
        </div>
        <div className="kpi">
          <div className="label">Total Waste at Hotspots</div>
          <div className="value">MYR {totalIdleCost.toLocaleString()}</div>
          <div className="text-xs text-muted mt-1">Fuel wasted at these locations</div>
        </div>
        <div className="kpi">
          <div className="label">Worst Location</div>
          <div className="value">{Math.round(filteredHotspots[0]?.idle_min || 0)} min</div>
          <div className="text-xs text-muted mt-1">Most idle time at single spot</div>
        </div>
      </section>

      {/* Map */}
      <section>
        <Card>
          <CardHeader>🗺️ Idle Hotspot Clusters</CardHeader>
          <CardContent>
            {/* Filters and Controls */}
            <div className="grid md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="text-sm font-semibold mb-2 block" style={{ color: 'var(--text-primary)' }}>
                  Minimum Vehicles
                </label>
                <select
                  value={minVehicles}
                  onChange={(e) => {
                    setMinVehicles(parseInt(e.target.value))
                    setCurrentPage(1) // Reset to first page
                  }}
                  className="w-full px-3 py-2 rounded border text-sm"
                  style={{ 
                    background: 'var(--bg-secondary)',
                    borderColor: 'var(--border-primary)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <option value="2">2+ vehicles</option>
                  <option value="3">3+ vehicles</option>
                  <option value="4">4+ vehicles</option>
                  <option value="5">5+ vehicles</option>
                  <option value="8">8+ vehicles</option>
                  <option value="10">10+ vehicles</option>
                </select>
              </div>
              
              <div>
                <label className="text-sm font-semibold mb-2 block" style={{ color: 'var(--text-primary)' }}>
                  Sort By
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'idle_time' | 'vehicles' | 'cost')}
                  className="w-full px-3 py-2 rounded border text-sm"
                  style={{ 
                    background: 'var(--bg-secondary)',
                    borderColor: 'var(--border-primary)',
                    color: 'var(--text-primary)'
                  }}
                >
                  <option value="idle_time">Total Idle Time</option>
                  <option value="vehicles">Number of Vehicles</option>
                  <option value="cost">Estimated Cost</option>
                </select>
              </div>
              
              <div>
                <label className="text-sm font-semibold mb-2 block" style={{ color: 'var(--text-primary)' }}>
                  Search Coordinates
                </label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setCurrentPage(1) // Reset to first page
                  }}
                  placeholder="e.g., 1.538 or 103.74"
                  className="w-full px-3 py-2 rounded border text-sm"
                  style={{ 
                    background: 'var(--bg-secondary)',
                    borderColor: 'var(--border-primary)',
                    color: 'var(--text-primary)'
                  }}
                />
              </div>
            </div>
            
            <div className="rounded p-3 mb-3 border" style={{ 
              background: 'var(--bg-tertiary)',
              borderColor: 'var(--border-secondary)'
            }}>
              <p className="text-sm mb-2" style={{ color: 'var(--text-primary)' }}><strong>How to read this map:</strong></p>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Showing only locations where <strong>{minVehicles}+ vehicles</strong> have idled (critical hotspots).
                <strong style={{ color: 'var(--accent-orange)' }}> Larger circles</strong> = more idle time wasted. 
                <strong style={{ color: 'var(--accent-red)' }}> Redder circles</strong> = higher severity.
                Click any circle to see which vehicles idle there and when.
              </p>
            </div>
            <div style={{ height: '600px', borderRadius: '8px', overflow: 'hidden' }}>
              <IdleHotspotMap 
                locations={filteredHotspots} 
                onLocationClick={(cellId) => setSelectedLocation(cellId)}
              />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Hotspot Table */}
      <section>
        <Card>
          <CardHeader>📍 Critical Hotspots ({filteredHotspots.length} locations)</CardHeader>
          <CardContent>
            <p className="text-sm text-muted mb-4">
              Sorted by {sortBy === 'idle_time' ? 'total idle time' : sortBy === 'vehicles' ? 'number of vehicles' : 'estimated cost'}. 
              Showing {minVehicles}+ vehicles. Click <strong>"View 🚛"</strong> to see which vehicles idle at each location, or click coordinates to open in Google Maps.
            </p>
            
            {filteredHotspots.length === 0 ? (
              <div className="text-center py-12" style={{ color: 'var(--text-muted)' }}>
                <p className="text-lg mb-2">No hotspots match your filters</p>
                <p className="text-sm">Try adjusting the minimum vehicles or search query</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b" style={{ borderColor: 'var(--border-secondary)' }}>
                      <tr className="text-left">
                        <th className="p-3" style={{ color: 'var(--text-secondary)' }}>Rank</th>
                        <th className="p-3" style={{ color: 'var(--text-secondary)' }}>Location</th>
                        <th className="p-3" style={{ color: 'var(--text-secondary)' }}>Total Idle Time</th>
                        <th className="p-3" style={{ color: 'var(--text-secondary)' }}>Vehicles Affected</th>
                        <th className="p-3" style={{ color: 'var(--text-secondary)' }}>Estimated Cost</th>
                        <th className="p-3" style={{ color: 'var(--text-secondary)' }}>Peak Times</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedHotspots.map((loc, idx) => {
                        const globalIdx = startIndex + idx
                        const cost = Math.round(loc.idle_min * 2.5 * 3.5 / 60);
                        const googleMapsUrl = `https://www.google.com/maps?q=${loc.lat},${loc.lon}`;
                        const peakHours = loc.top_hours.slice(0, 3).map(h => {
                          const day = Math.floor(h / 24);
                          const hour = h % 24;
                          const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                          return `${days[day]} ${hour}:00`;
                        });
                        
                        return (
                          <tr 
                            key={loc.cell_id} 
                            className="border-b transition"
                            style={{ borderColor: 'var(--border-secondary)' }}
                          >
                            <td className="p-3 font-bold" style={{ color: 'var(--text-primary)' }}>#{globalIdx + 1}</td>
                            <td className="p-3">
                              <a 
                                href={googleMapsUrl} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="font-mono text-xs hover:underline"
                                style={{ color: 'var(--accent-orange)' }}
                              >
                                {loc.lat.toFixed(5)}°N, {loc.lon.toFixed(5)}°E →
                              </a>
                            </td>
                            <td className="p-3 font-semibold" style={{ color: 'var(--accent-orange)' }}>{Math.round(loc.idle_min)} min</td>
                            <td className="p-3">
                              <div className="flex items-center gap-2">
                                <span style={{ color: 'var(--text-primary)' }}>{loc.unique_vehicles} vehicle(s)</span>
                                <button
                                  onClick={() => setSelectedLocation(loc.cell_id)}
                                  className="text-xs px-2 py-1 rounded transition hover:opacity-80"
                                  style={{
                                    background: 'var(--accent-orange)',
                                    color: 'white',
                                    fontWeight: '600'
                                  }}
                                  title="View vehicle details"
                                >
                                  View 🚛
                                </button>
                              </div>
                            </td>
                            <td className="p-3 font-semibold" style={{ color: 'var(--accent-red)' }}>MYR {cost}</td>
                            <td className="p-3 text-xs" style={{ color: 'var(--text-muted)' }}>{peakHours.join(', ')}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                
                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4 pt-4 border-t" style={{ borderColor: 'var(--border-secondary)' }}>
                    <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                      Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredHotspots.length)} of {filteredHotspots.length} hotspots
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="px-3 py-1 rounded text-sm transition"
                        style={{
                          background: currentPage === 1 ? 'var(--bg-tertiary)' : 'var(--accent-orange)',
                          color: currentPage === 1 ? 'var(--text-muted)' : 'white',
                          cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
                        }}
                      >
                        ← Previous
                      </button>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          let pageNum
                          if (totalPages <= 5) {
                            pageNum = i + 1
                          } else if (currentPage <= 3) {
                            pageNum = i + 1
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i
                          } else {
                            pageNum = currentPage - 2 + i
                          }
                          
                          return (
                            <button
                              key={pageNum}
                              onClick={() => setCurrentPage(pageNum)}
                              className="px-3 py-1 rounded text-sm transition"
                              style={{
                                background: currentPage === pageNum ? 'var(--accent-orange)' : 'var(--bg-tertiary)',
                                color: currentPage === pageNum ? 'white' : 'var(--text-primary)',
                                fontWeight: currentPage === pageNum ? 'bold' : 'normal'
                              }}
                            >
                              {pageNum}
                            </button>
                          )
                        })}
                      </div>
                      <button
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                        className="px-3 py-1 rounded text-sm transition"
                        style={{
                          background: currentPage === totalPages ? 'var(--bg-tertiary)' : 'var(--accent-orange)',
                          color: currentPage === totalPages ? 'var(--text-muted)' : 'white',
                          cursor: currentPage === totalPages ? 'not-allowed' : 'pointer'
                        }}
                      >
                        Next →
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
