// WebGPU fragment stage. World units are half the width of the square brand tile.
const stage = /* wgsl */ `
struct Scene {
  camera: vec4f,
  hero: mat4x4f,
  ticket: mat4x4f,
  stub: mat4x4f,
  orbit: mat4x4f,
  stops: vec4f,
}
@group(0) @binding(0) var<uniform> scene: Scene;
@group(0) @binding(1) var ink: texture_2d<f32>;
@group(0) @binding(2) var linear: sampler;

const night = vec3f(22, 21, 29) / 255.;
const paper = vec3f(245, 242, 236) / 255.;
const ember = vec3f(255, 90, 54) / 255.;

@vertex fn vertex(@builtin(vertex_index) id:u32) -> @builtin(position) vec4f {
  let xy = array(vec2f(-1, -1), vec2f(-1, 3), vec2f(3, -1));
  return vec4f(xy[id], 0., 1.);
}

fn box(q: vec2f) -> f32 {
  return min(max(q.x, q.y), 0.) + length(max(q, vec2f(0)));
}

fn bevel(d: f32, z: f32, halfHeight: f32, radius: f32) -> f32 {
  return box(vec2f(d, abs(z) - halfHeight) + radius) - radius;
}

fn line(p: vec2f, a: vec2f, b: vec2f) -> f32 {
  let axis = b - a;
  let t = clamp(dot(p - a, axis) / dot(axis, axis), 0., 1.);
  return length(p - a - t * axis);
}

fn closer(a: vec2f, d: f32, material: f32) -> vec2f {
  return select(a, vec2f(d, material), d < a.x);
}

// Each field returns the distance to the nearest surface and its material ID.
fn mark(p: vec3f) -> vec2f {
  let tile = box(abs(p.xy) - .5) - .5;
  let face = bevel(tile, p.z, .15, .063);
  let spread = scene.camera.w;
  let core = bevel(tile + .014, p.z + .175 + spread, .034, .026);
  let base = bevel(tile + .025, p.z + .256 + 2.*spread, .063, .038);
  var hit = closer(vec2f(face, 0.), core, 1.);
  hit = closer(hit, base, 2.);

  // The 64-unit route, 7-unit round stroke and 6-unit stop in logo-night.svg.
  let uv = p.xy * vec2f(32, -32) + 32.;
  let a = vec2f(17, 19);
  let b = vec2f(43, 19);
  let c = vec2f(19, 43);
  let d = vec2f(33, 43);
  let route = min(line(uv, a, b), min(line(uv, b, c), line(uv, c, d)));
  let stop = length(uv - vec2f(45, 43));
  hit = closer(hit, bevel((route - 3.5)/32., p.z - .17, .043, .019), 1.);
  return closer(hit, bevel((stop - 6.)/32., p.z - .18, .058, .032), 2.);
}

fn ticket(p: vec3f) -> f32 {
  // From ticket.svg. A 146 × 74 stub with an 8-unit notch on each short edge.
  let q = abs(p.xy) - vec2f(73., 37.) / 114.;
  let body = box(q + .025) - .025;
  let bites = 8. / 114. - length(vec2f(q.x, p.y));
  return bevel(max(body, bites), p.z, .053, .019);
}

fn distanceField(p: vec3f) -> vec2f {
  let point = vec4f(p, 1.);
  var hit = mark((scene.hero * point).xyz);
  hit = closer(hit, ticket((scene.ticket * point).xyz), 3.);
  hit = closer(hit, ticket((scene.stub * point).xyz), 4.);
  let r = (scene.orbit * point).xyz;
  let wire = length(vec2f(length(r.xy) - 1.98, r.z)) - .012;
  hit = closer(hit, wire, 5.);
  hit = closer(hit, length(r - vec3f(scene.stops.xy, 0.)) - .091, 2.);
  return closer(hit, length(r - vec3f(scene.stops.zw, 0.)) - .058, 0.);
}

fn normal(p: vec3f) -> vec3f {
  let h = vec2f(.00065, -.00065);
  return normalize(h.xyy * distanceField(p + h.xyy).x +
                   h.yyx * distanceField(p + h.yyx).x +
                   h.yxy * distanceField(p + h.yxy).x +
                   h.xxx * distanceField(p + h.xxx).x);
}

fn shadow(p: vec3f, sun: vec3f) -> f32 {
  var t = .016;
  var visibility = 1.;
  for (var i = 0; i < 26; i++) {
    let d = distanceField(p + t * sun).x;
    visibility = min(visibility, 5. * d / t);
    if (visibility < .01 || t > 2.5) { break; }
    t += max(.01, d);
  }
  return clamp(visibility, 0., 1.);
}

fn occlusion(p: vec3f, n: vec3f) -> f32 {
  let a = distanceField(p + n*.045).x / .045;
  let b = distanceField(p + n*.17).x / .17;
  let c = distanceField(p + n*.45).x / .45;
  return clamp(.38 + .29*a + .21*b + .12*c, .32, 1.);
}

fn shade(p: vec3f, v: vec3f, id: f32) -> vec3f {
  let n = normal(p);
  var color = paper;
  if (id == 1.) { color = night; }
  if (id == 2.) { color = ember; }
  if (id == 3. || id == 4.) {
    let transform = select((scene.ticket * vec4f(p,1.)), (scene.stub * vec4f(p,1.)), id == 4.);
    let uv = transform.xy * vec2f(114./146., -114./74.) + .5;
    let art = textureSampleLevel(ink, linear, uv, 0.);
    color = select(paper, ember, id == 4.);
    if (transform.z > .051) {
      let pigment = select(art.rgb, paper, id == 4. && art.r > .9 && art.g < .6);
      color = mix(color, pigment, art.a);
    }
  }
  if (id == 5.) { color = vec3f(.39,.34,.37); }

  let key = normalize(vec3f(-3.2,4.,5.)-p);
  let soft = shadow(p + n*.0025, key);
  let ao = occlusion(p, n);
  let panel = select(.32 + .07*n.y, .59 - .065*p.y, id == 4.);
  let diffuse = panel + (.72 + .1*p.y - .058*p.x)*max(dot(n, key), 0.) * soft;
  let bounce = vec3f(1.,.62,.42) * max(dot(n,normalize(vec3f(1.,-.65,.32))),0.) * .25;
  var rgb = pow(color, vec3f(2.2)) * (diffuse + bounce) * ao;

  // Glossy enamel, with broad studio lights and a warm rim reflected in the bevels.
  let r = reflect(-v, n);
  let edge = pow(max(0.,1.-abs(dot(n,v))), 4.);
  let matte = id == 0. || id == 3.;
  let strength = select(.065, .02, matte) + edge*.7;
  let softbox = pow(max(dot(r, key), 0.), 22.) * soft;
  let rim = pow(max(dot(r, normalize(vec3f(.81,.6,-.61))), 0.), 15.);
  let strip = smoothstep(.85,.995, abs(r.x*.78+r.y*.626));
  let glow = max(0., dot(r, normalize(vec3f(.81,-.72,-.29))));
  let lights = vec3f(2.5*softbox + .46*max(r.y,0.) + 5.*strip)
             + vec3f(1.,.92,.83)*rim*7. + vec3f(1.,.35,.16)*glow*glow*1.6;
  rgb += lights * strength * ao;
  return pow(clamp(rgb,vec3f(0.), vec3f(1.)), vec3f(1./2.2));
}

@fragment fn fragment(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let frame = scene.camera.xy;
  let xy = (pixel.xy - frame*.5) * vec2f(1., -1.) / frame.x;
  let eye = vec3f(0.,0.,scene.camera.z);
  let ray = normalize(vec3f(xy * 3.95, -6.2));
  var t = eye.z - 2.1;
  for (var i = 0; i < 112; i++) {
    let p = eye + ray*t;
    let hit = distanceField(p);
    if (hit.x < .00042) { return vec4f(shade(p,-ray,hit.y),1.); }
    t += hit.x;
    if (t > eye.z + 3.65) { break; }
  }
  return vec4f(night,1.);
}
`;
