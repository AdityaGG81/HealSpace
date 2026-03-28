/**
 * CardboardVR — Split-screen stereo renderer for Google Cardboard / phone VR headsets.
 *
 * Visual result: exactly like YouTube Cardboard —
 *   black background, two oval portals side by side, feathered vignette edges,
 *   barrel distortion to correct for lens curvature.
 *
 * Bug that caused "stuck simulation" was fixed:
 *   Viewport + scissor were not reset between the stereo pass and the
 *   distortion/screen pass, so only half the canvas was being drawn each frame.
 */

import * as THREE from 'three';

// ─── Vertex shader (trivial full-screen quad) ────────────────────────────────
const VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// ─── Fragment shader — oval portal + barrel distortion + vignette ────────────
// Produces the exact look in the reference image:
//   • black background
//   • two oval cutouts (one per eye)
//   • soft vignette at the oval edge
//   • barrel/pincushion distortion inside each oval
const FRAG = `
precision highp float;

uniform sampler2D tDiffuse;   // rendered stereo frame (left on X<0.5, right on X>0.5)
uniform float k1;             // barrel distortion coefficient 1
uniform float k2;             // barrel distortion coefficient 2
uniform float vignetteStart;  // normalised radius where vignette begins
uniform float vignetteEnd;    // normalised radius where image is fully black
uniform float ovalX;          // oval half-width  in normalised coords (default 0.47)
uniform float ovalY;          // oval half-height in normalised coords (default 0.47)

varying vec2 vUv;

// Apply barrel distortion.
// uv: coordinate in full-frame [0,1] space.
// c:  lens centre in full-frame [0,1] space.
vec2 barrelDistort(vec2 uv, vec2 c) {
  // Map to [-1, 1] around the lens centre
  vec2 d = (uv - c) * 2.0;
  float r2 = dot(d, d);
  float factor = 1.0 + k1 * r2 + k2 * r2 * r2;
  // Undistort and map back
  return c + (d / factor) * 0.5;
}

void main() {

  // Which eye?
  bool isLeft = vUv.x < 0.5;

  // Local UV within the eye half: [0,1] x [0,1]
  vec2 local = vec2(
    isLeft ? vUv.x * 2.0 : (vUv.x - 0.5) * 2.0,
    vUv.y
  );

  // Distance from eye centre in oval space
  vec2 fromCentre = local - 0.5;                    // [-0.5, 0.5]
  float ovalDist = length(fromCentre / vec2(ovalX * 2.0, ovalY * 2.0));

  // Hard cut outside the oval
  if (ovalDist > 1.0) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  // Lens centre in full-frame UV space
  vec2 lensCenter = isLeft ? vec2(0.25, 0.5) : vec2(0.75, 0.5);

  // Apply barrel distortion
  vec2 distorted = barrelDistort(vUv, lensCenter);

  // Clamp to this eye's half — discard if distortion pushes us out
  float halfMin = isLeft ? 0.0 : 0.5;
  float halfMax = isLeft ? 0.5 : 1.0;
  if (distorted.x < halfMin || distorted.x > halfMax || distorted.y < 0.0 || distorted.y > 1.0) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  // Sample the stereo texture
  vec4 colour = texture2D(tDiffuse, distorted);

  // Soft vignette
  float vignette = 1.0 - smoothstep(vignetteStart, vignetteEnd, ovalDist);

  gl_FragColor = vec4(colour.rgb * vignette, 1.0);
}
`;

// ─── CardboardVR class ───────────────────────────────────────────────────────

export class CardboardVR {
  /**
   * @param {THREE.WebGLRenderer} renderer
   * @param {number} eyeSeparation  inter-pupillary distance in world units (default 0.064 m)
   */
  constructor(renderer, eyeSeparation = 0.064) {
    this.renderer     = renderer;
    this.stereoCamera = new THREE.StereoCamera();
    this.stereoCamera.eyeSep = eyeSeparation;
    this.enabled      = false;

    this._buildBuffers();
  }

  _buildBuffers() {
    const { width, height } = this.renderer.getSize(new THREE.Vector2());

    // Off-screen render target — one texture holds BOTH eye views side by side
    this._rt = new THREE.WebGLRenderTarget(width, height, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format:    THREE.RGBAFormat,
    });

    // Full-screen quad for the distortion/vignette post-pass
    this._mat = new THREE.RawShaderMaterial({
      vertexShader:   VERT,
      fragmentShader: FRAG,
      uniforms: {
        tDiffuse:      { value: this._rt.texture },
        k1:            { value: 0.20  },   // adjust for your lens
        k2:            { value: 0.05  },
        vignetteStart: { value: 0.70  },   // 70% of oval radius → start fading
        vignetteEnd:   { value: 0.95  },   // fully black at edge
        ovalX:         { value: 0.46  },   // horizontal radius
        ovalY:         { value: 0.46  },   // vertical radius (same → circle)
      },
      depthTest:  false,
      depthWrite: false,
    });

    // Triangle that covers the full NDC clip space (more efficient than a quad)
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([
      -1, -1, 0,
       3, -1, 0,
      -1,  3, 0,
    ], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([
      0, 0,
      2, 0,
      0, 2,
    ], 2));

    this._mesh      = new THREE.Mesh(geo, this._mat);
    this._mesh.frustumCulled = false;
    this._quadScene = new THREE.Scene();
    this._quadScene.add(this._mesh);
    this._quadCam   = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  /** Call whenever the window resizes */
  setSize(width, height) {
    this._rt.setSize(width, height);
  }

  /**
   * Drop-in replacement for renderer.render(scene, camera).
   * MUST be called every animation frame when enabled.
   */
  render(scene, camera) {
    if (!this.enabled) {
      this.renderer.render(scene, camera);
      return;
    }

    // Update the stereo camera pair from the primary camera
    this.stereoCamera.update(camera);

    const size = this.renderer.getSize(new THREE.Vector2());
    const W = size.width;
    const H = size.height;

    // ── Pass 1: render both eyes into the off-screen RT ──────────────────────
    this.renderer.setRenderTarget(this._rt);
    this.renderer.clear(true, true, true);
    this.renderer.setScissorTest(true);

    // Left eye → left half of the RT
    this.renderer.setScissor(0, 0, W / 2, H);
    this.renderer.setViewport(0, 0, W / 2, H);
    this.renderer.render(scene, this.stereoCamera.cameraL);

    // Right eye → right half of the RT
    this.renderer.setScissor(W / 2, 0, W / 2, H);
    this.renderer.setViewport(W / 2, 0, W / 2, H);
    this.renderer.render(scene, this.stereoCamera.cameraR);

    // ── CRITICAL: reset viewport + scissor before the screen pass ────────────
    this.renderer.setScissorTest(false);
    this.renderer.setScissor(0, 0, W, H);
    this.renderer.setViewport(0, 0, W, H);

    // ── Pass 2: barrel-distort + oval mask → screen ───────────────────────────
    this.renderer.setRenderTarget(null);
    this.renderer.clear(true, true, true);
    this.renderer.render(this._quadScene, this._quadCam);
  }

  dispose() {
    this._rt.dispose();
    this._mat.dispose();
    this._mesh.geometry.dispose();
    this.enabled = false;
  }
}

// ─── Fullscreen helpers ──────────────────────────────────────────────────────

/** Enter fullscreen + try to lock landscape (best for Cardboard) */
export async function enterFullscreen(element) {
  try {
    if (element.requestFullscreen)           await element.requestFullscreen({ navigationUI: 'hide' });
    else if (element.webkitRequestFullscreen) element.webkitRequestFullscreen();
    else if (element.mozRequestFullScreen)    element.mozRequestFullScreen();

    // Lock to landscape so both eyes fit side by side
    if (screen.orientation?.lock) {
      await screen.orientation.lock('landscape').catch(() => {});
    }
  } catch { /* fullscreen can be denied — not fatal */ }
}

/** Exit fullscreen + unlock orientation */
export function exitFullscreen() {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen ||
       document.mozCancelFullScreen).call(document);
    }
    screen.orientation?.unlock?.();
  } catch { /* ignore */ }
}
