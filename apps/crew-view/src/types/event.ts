export interface Event {
  id: string
  name: string
  start_time: Date
  end_time?: Date
  location?: string
  spatial_layout: SpatialLayout
  status: 'draft' | 'active' | 'completed'
  created_at: Date
}

export interface SpatialLayout {
  venue_footprint: VenueConfig
  objects: string[] // Object IDs
  zones: Zone[]
}

export interface VenueConfig {
  size: number
  wall_height: number
  wall_thickness: number
}

export interface Zone {
  id: string
  name: string
  bounds: ZoneBounds
  role_ids: string[] // Roles that can access this zone
}

export interface ZoneBounds {
  min_x: number
  max_x: number
  min_z: number
  max_z: number
}
