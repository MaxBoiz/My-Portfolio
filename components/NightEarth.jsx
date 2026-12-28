import { useEffect, useMemo } from "react";
import Globe from "react-globe.gl";
import { MeshPhongMaterial, TextureLoader } from "three";

// Keep three-globe's texture loading, UVs and output color space. Light the
// night side in the existing surface pass, without a second globe or bloom pass.
function nightSurface(shader) {
  shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
    #ifdef USE_MAP
      vec3 night = texture2D(map, vMapUv, -0.85).rgb;
      vec3 n = normalize(vNormal);
      float edge = 1.0 - clamp(dot(n, normalize(vViewPosition)), 0.0, 1.0);
      float sky = 0.25 + 0.75 * smoothstep(-0.65, 0.75, n.y);

      // In this map the red channel isolates the warm city lights from the sea.
      float lights = max(0.0, night.r - 0.064 * night.b - 0.0016);
      float glow = smoothstep(0.0008, 0.03, lights);
      vec3 cities = vec3(1.0, 0.48, 0.10) * (glow * 0.52 + lights * 22.0);
      vec3 surface = vec3(night.g * 0.33, night.g * 0.73, night.b * 0.94) * (0.55 + 0.9 * sky);
      #ifdef USE_SPECULARMAP
        float clouds = texture2D(specularMap, vSpecularMapUv).r;
        surface += clouds * clouds * vec3(0.10, 0.19, 0.4) * sky;
      #endif
      float rim = (0.26 * pow(edge, 5.0) + 3.8 * pow(edge, 16.0)) * (0.36 + sky);
      outgoingLight = surface + cities + vec3(0.035, 0.26, 1.0) * rim + vec3(0.0, 0.0004, 0.004);
    #endif
    #include <opaque_fragment>
  `);
}

function createSurface() {
  const material = new MeshPhongMaterial();
  material.onBeforeCompile = nightSurface;
  function loadClouds(url) {
    // Grayscale alpha from three-globe/example/clouds (turban/webgl-earth), sampled as linear data.
    const clouds = new TextureLoader().load(url);
    material.specularMap = clouds;
    material.needsUpdate = true;
    return () => {
      clouds.dispose();
      material.dispose();
    };
  }
  return { material, loadClouds };
}

export default function NightEarth({ globeRef, cloudMap, ...props }) {
  const { material, loadClouds } = useMemo(() => createSurface(), []);
  useEffect(() => loadClouds(cloudMap), [cloudMap, loadClouds]);

  // Download the module during hydration, but never create a zero-size canvas.
  if (!props.width) return null;

  return (
    <Globe
      {...props}
      ref={globeRef}
      animateIn={false}
      globeMaterial={material}
      globeCurvatureResolution={2}
      atmosphereColor="#356bff"
      atmosphereAltitude={0.11}
    />
  );
}
