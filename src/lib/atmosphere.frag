#version 300 es
precision highp float;

in vec2 uv;
out vec4 color;
uniform sampler2D mist;
uniform sampler2D sculpture;
uniform vec2 screen;
uniform float time;
uniform float dark;

// Sample the seamless mist at different scales and orientations. The flow
// field evolves more slowly than the wisps it carries.
float cloud(vec2 p) {
  return texture(mist, p).a;
}

vec2 flow(vec2 p, float t) {
  return vec2(cloud(p + vec2(.005, -.003) * t),
              cloud(p.yx + vec2(.27, .53) - vec2(.002, .004) * t)) - .25;
}

float lamp(vec2 d) {
  return exp(-dot(d, d));
}

void main() {
  float unit = clamp(max(screen.x, screen.y) * .76, 620., 1500.);
  // Both fog layers and the sculpture sit behind the same stationary glass.
  vec2 surface = uv * screen / unit;
  vec2 grain = flow(surface * 3.8, 0.) + .28 * flow(surface * 15., 0.);
  vec2 ray = uv + grain * .023 * unit / screen;
  vec2 p = ray * screen / unit;
  vec2 wind = vec2(.009, -.002) * time;
  vec2 current = flow(p * .63, time);
  float farFog = cloud(p * .76 - wind * .54 + current * .18 + .38);
  vec2 nearUV = p * vec2(.93, 1.22) - wind + current * .13;
  nearUV += flow(nearUV * 1.6, -time * .65) * .042;
  float nearFog = cloud(nearUV);
  float wisps = cloud(nearUV * 2.1 + vec2(.36, .24) - wind * .32);

  float portrait = 1. - smoothstep(.65, 1.1, screen.x / screen.y);
  vec2 centre = mix(vec2(.91, .24), vec2(.78, .185), portrait);
  float diameter = mix(max(screen.x * .68, screen.y * .94), screen.x * 1.16, portrait);
  vec2 objectUV = (ray - centre) * screen / diameter + .5;
  float blur = 4.1 + 1.35 * farFog + .85 * grain.x;
  vec4 glass = textureLod(sculpture, objectUV, blur);
  // Mip levels use premultiplied alpha, keeping clear edges free of dark fringes.
  glass *= 1. - smoothstep(.41, .52, max(abs(objectUV.x - .5), abs(objectUV.y - .5)));

  float skylight = lamp((ray - vec2(.82, .36)) * vec2(3.1, 2.35));
  float warmth = lamp((ray - vec2(.36, .91)) * vec2(2.6, 3.6));
  vec3 day = mix(vec3(.90,.93,.96), vec3(.51,.69,.91), skylight);
  day = mix(day, vec3(1.,.955,.875), warmth * .87);
  vec3 night = mix(vec3(.014,.034,.074), vec3(.10,.235,.43), skylight);
  night += vec3(.025,.038,.055) * warmth;
  vec3 scene = mix(day, night, dark);
  float weight = mix(.27, .43, dark);
  scene = scene * (1. - glass.a * weight) + glass.rgb * weight;

  // Transmittance falls exponentially with optical depth. The far bank
  // scatters cool light, the closer, thinner layer picks up a silver rim.
  float density = nearFog * (.84 + .92 * wisps);
  float transmission = exp(-1.55 * farFog - 1.9 * density);
  vec3 haze = mix(vec3(1.,.999,.984), vec3(.19,.29,.425), dark);
  haze += dark * (skylight + .32) * vec3(.09,.11,.13) * (wisps + nearFog);
  color = vec4(mix(haze, scene, transmission), 1.);
}
