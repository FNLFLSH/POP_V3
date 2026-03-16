import { ObjectType, useSpatialStore } from '../store/spatialStore'
import './ObjectPalette.css'

export default function ObjectPalette() {
  const addObject = useSpatialStore((state) => state.addObject)

  const handleAddObject = (type: ObjectType) => {
    addObject(type)
  }

  return (
    <div className="object-palette">
      <h2>Object Palette</h2>
      <div className="palette-buttons">
        <button
          className="palette-button bartender"
          onClick={() => handleAddObject('bartender')}
        >
          Add Bartender Station
        </button>
        <button
          className="palette-button vendor"
          onClick={() => handleAddObject('vendor')}
        >
          Add Vendor Booth
        </button>
        <button
          className="palette-button ticketing"
          onClick={() => handleAddObject('ticketing')}
        >
          Add Ticketing Station
        </button>
      </div>
    </div>
  )
}
