import { mkdir, readdir, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

// Turn a Blender PNG sequence (transparent background) into the AVIF sets the home page loads.
// Usage: node scripts/encode-wavefunction.mjs <folder of f_000.png …> <name> [main|state|card]
//   main  — the large hero-chapter state (96 frames on desktop)
//   state — a research-area state shown on Home (48 frames), plus the small Research-card set
//   card  — only the small Research-card set
const [source, name, profile = 'state'] = process.argv.slice(2)
if (!source || !name) {
  console.error('Usage: node scripts/encode-wavefunction.mjs <png-folder> <name> [main|state|card]')
  process.exit(1)
}

const profiles = {
  main: [
    { device: 'desktop', size: 800, every: 1, quality: 42 },
    { device: 'mobile', size: 600, every: 2, quality: 44 }
  ],
  state: [
    { device: 'desktop', size: 640, every: 1, quality: 42 },
    { device: 'mobile', size: 400, every: 1, quality: 44 },
    { device: 'card', size: 320, every: 1, quality: 46 }
  ],
  card: [
    { device: 'card', size: 320, every: 1, quality: 46 }
  ]
}
const sets = profiles[profile]
if (!sets) throw new Error(`Unknown profile "${profile}"`)

const files = (await readdir(source)).filter((file) => /^f_\d+\.png$/.test(file)).sort()
if (!files.length) throw new Error(`No f_###.png frames in ${source}`)

for (const set of sets) {
  const outDir = path.join('public/media/wavefunction', name, set.device)
  await rm(outDir, { recursive: true, force: true })
  await mkdir(outDir, { recursive: true })
  const chosen = files.filter((_, index) => index % set.every === 0)
  let bytes = 0
  for (const [index, file] of chosen.entries()) {
    const target = path.join(outDir, `${String(index).padStart(3, '0')}.avif`)
    await sharp(path.join(source, file))
      .resize(set.size, set.size)
      .avif({ quality: set.quality, effort: 5 })
      .toFile(target)
    bytes += (await stat(target)).size
  }
  console.log(`[wavefunction] ${name}/${set.device}: ${chosen.length} frames, ${(bytes / 1024 / 1024).toFixed(2)} MB`)
}
