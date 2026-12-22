import fragment from './atmosphere.frag?raw'
import { createCanvasScheduler } from './canvasScheduler'

const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(corner.x, 1. - corner.y);
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
}`

const load = async (src) => {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

function createScene(gl, images) {
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program)
    gl.deleteProgram(program)
    throw new Error(message)
  }
  gl.useProgram(program)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  const textures = images.map((image, i) => {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.uniform1i(gl.getUniformLocation(program, i ? 'sculpture' : 'mist'), i)
    return texture
  })
  const screen = gl.getUniformLocation(program, 'screen')
  const time = gl.getUniformLocation(program, 'time')
  const dark = gl.getUniformLocation(program, 'dark')
  return {
    resize(width, height) {
      // Diffuse light has no pixel-scale detail. Keep the sharp grain in CSS.
      const scale = Math.min(.4, 640 / Math.max(width, height))
      gl.canvas.width = Math.round(width * scale)
      gl.canvas.height = Math.round(height * scale)
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height)
      gl.uniform2f(screen, width, height)
    },
    draw(seconds) {
      gl.uniform1f(time, seconds)
      gl.uniform1f(dark, document.documentElement.classList.contains('dark') ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      textures.forEach(texture => gl.deleteTexture(texture))
      gl.deleteProgram(program)
    }
  }
}

// Keep the CSS scene visible until the first frame, and on graphics context loss.
export function mountAtmosphere(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, depth: false, antialias: false, powerPreference: 'low-power'
  })
  if (!gl) return

  let disposed = false
  let stop
  let seconds = 0
  const images = Promise.all([load('/media/fog/mist.webp'), load('/media/wavefunction/main/mobile/000.avif')])
  const start = async () => {
    try {
      const sources = await images
      if (disposed || gl.isContextLost() || stop) return
      const scene = createScene(gl, sources)
      let last = 0
      let interval
      const draw = () => scene.draw(seconds)
      const resize = () => {
        const { clientWidth: width, clientHeight: height } = canvas
        if (!width || !height) return
        interval = 1000 / (window.innerWidth <= 860 ? 15 : 24)
        scene.resize(width, height)
        draw()
      }
      resize()
      const size = new ResizeObserver(resize)
      size.observe(canvas)
      const theme = new MutationObserver(draw)
      theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
      const cancel = createCanvasScheduler(canvas, {
        still: draw,
        resume: () => { last = performance.now() },
        frame(now) {
          if (now - last < interval - 1) return
          seconds += Math.min(now - last, 150) / 1000
          last = now
          draw()
        }
      })
      canvas.classList.add('is-ready')
      stop = () => {
        cancel()
        size.disconnect()
        theme.disconnect()
        scene.dispose()
      }
    } catch (error) {
      if (import.meta.env.DEV) console.warn('Using the CSS atmosphere', error)
    }
  }
  const reset = (event) => {
    event?.preventDefault()
    canvas.classList.remove('is-ready')
    stop?.()
    stop = null
  }
  canvas.addEventListener('webglcontextlost', reset)
  canvas.addEventListener('webglcontextrestored', start)
  start()
  return () => {
    disposed = true
    canvas.removeEventListener('webglcontextlost', reset)
    canvas.removeEventListener('webglcontextrestored', start)
    reset()
  }
}
