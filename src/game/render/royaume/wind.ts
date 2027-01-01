/*
 * One wind for the whole map: slow gusts cross it from west to east, and what
 * they reach bends, then flutters. Grass, leaves and banners all read them here.
 */

export const GUSTS = /* glsl */ `
  const vec2 WIND_WAY = vec2(0.894, 0.447);
  float windHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  /** 0 in a lull, 1 in the heart of a gust, at a place of the map. */
  float gustAt(vec2 place, float t) {
    vec2 p = place - WIND_WAY * t * 9.0;
    p = vec2(dot(p, WIND_WAY) / 34.0, dot(p, vec2(-WIND_WAY.y, WIND_WAY.x)) / 60.0);
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    float front = mix(mix(windHash(i), windHash(i + vec2(1, 0)), f.x), mix(windHash(i + vec2(0, 1)), windHash(i + vec2(1, 1)), f.x), f.y);
    return smoothstep(0.3, 0.85, front) * (0.8 + 0.2 * sin(t * 0.23));
  }
  /** Metres a point one metre up moves, on the ground plane, for a wind of one. */
  vec2 windAt(vec2 place, float t, float gust) {
    float flutter = sin(t * 2.3 + place.x * 0.9 + place.y * 0.6) * 0.6 + sin(t * 3.7 + place.y * 1.3) * 0.4;
    return WIND_WAY * (0.18 + gust + flutter * (0.05 + 0.13 * gust)) + vec2(-WIND_WAY.y, WIND_WAY.x) * flutter * (0.06 + 0.1 * gust);
  }`

/** Bends `transformed`: by its height over the root of an instance, by a little everywhere for what is melted together. */
export const BEND = /* glsl */ `
  #ifdef USE_INSTANCING
    mat3 stem = mat3(instanceMatrix);
    float gust = gustAt(instanceMatrix[3].xz, uTime);
    vec2 blown = windAt(instanceMatrix[3].xz, uTime, gust) * uWind * max(position.y, 0.0) * stem[1].y;
    blown += WIND_WAY * sin(uTime * 2.9 + dot(position, vec3(1.7, 1.1, 2.3))) * (0.02 + 0.06 * gust) * step(2.0, position.y);
    vec3 local = vec3(blown.x, 0.0, blown.y) * stem / dot(stem[0], stem[0]);
    transformed.xz += local.xz;
    transformed.y -= dot(local.xz, local.xz) / (2.0 * max(position.y, 0.1));
    // The gust runs over the grass as a paler wave.
    vColor.rgb *= 1.0 + step(0.3, uWind) * gust * 0.45;
  #else
    transformed.xz += windAt(position.xz + position.y, uTime, gustAt(position.xz, uTime)) * uWind;
  #endif`
