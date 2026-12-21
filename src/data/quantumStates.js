// Each research area has its own harmonic-oscillator state |n l m⟩, rendered in glass with the
// Quantum Volume Blender add-on. |1 2 0⟩ and |1 4 2⟩ are the objects 120 and 142 in PORTFOLIO.blend
// (scripts/blender/render-object.py); the others are built by scripts/blender/render-state.py.
// Home, Research and Beyond the lab share this pairing.
export const areaStates = {
  quantum: { key: 's020', ket: '|0 2 0⟩', caption: 'Two polar lobes around a ring, from angular momentum l = 2.' },
  resonance: { key: 's120', ket: '|1 2 0⟩', caption: 'A radial node splits it into inner and outer layers: lobes stacked along the axis, with a ring at the middle.' },
  dynamics: { key: 's142', ket: '|1 4 2⟩', caption: 'One radial node and four angular nodes: structure builds quickly.' },
  structure: { key: 's200', ket: '|2 0 0⟩', caption: 'Two radial nodes: spherical shells nested inside one another.' },
  hybrid: { key: 's111', ket: '|1 1 1⟩', caption: 'A radial node splits each lobe into an inner and an outer part.' }
}

export const stateFrameUrl = (key, set, index) => `/media/wavefunction/${key}/${set}/${String(index).padStart(3, '0')}.avif`
