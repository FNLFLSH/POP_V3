import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { GridHelper } from 'three'

export default function InfiniteGrid() {
  const gridRef = useRef<GridHelper>(null)

  useFrame((state) => {
    if (gridRef.current) {
      // Subtle movement for depth
      gridRef.current.position.x = Math.sin(state.clock.elapsedTime * 0.1) * 0.5
      gridRef.current.position.z = Math.cos(state.clock.elapsedTime * 0.1) * 0.5
    }
  })

  return (
    <gridHelper
      ref={gridRef}
      args={[200, 200, '#cccccc', '#999999']}
      position={[0, -0.1, 0]}
    />
  )
}
