/**
 * HealSpace VR — Adaptive Environment Engine
 * Dynamically modifies the 3D environment based on stress level
 *
 * LOW:    Bright, calm, minimal stimulation
 * MEDIUM: Increased elements, slightly darker, moderate sound
 * HIGH:   Darker, denser, louder, visual pressure cues
 */
import * as THREE from 'three';
import audioEngine from '../utils/audio.js';

export class AdaptiveEngine {
  constructor(scene, envObjects) {
    this.scene = scene;
    this.envObjects = envObjects;
    this.currentLevel = 'LOW';
    this.transitionProgress = 0; // 0-1 for smooth transitions
    this.targetState = this.getLevelState('LOW');
    this.currentState = { ...this.targetState };

    // Track last audio transition
    this.lastAudioLevel = 'calm';
  }

  getLevelState(level) {
    switch (level) {
      case 'LOW':
        return {
          fogDensity: 0.01,
          fogColor: new THREE.Color(0x1a1a3e),
          ambientIntensity: 0.4,
          dirLightIntensity: 0.9,
          skyColor: new THREE.Color(0x2a1a5e),
          entitySpeed: 1.0,
          toneMappingExposure: 1.1,
          particleOpacity: 0.3,
          colorShift: 0, // hue shift
        };
      case 'MEDIUM':
        return {
          fogDensity: 0.02,
          fogColor: new THREE.Color(0x151530),
          ambientIntensity: 0.25,
          dirLightIntensity: 0.5,
          skyColor: new THREE.Color(0x1a1040),
          entitySpeed: 1.5,
          toneMappingExposure: 0.8,
          particleOpacity: 0.5,
          colorShift: 0.03,
        };
      case 'HIGH':
        return {
          fogDensity: 0.035,
          fogColor: new THREE.Color(0x0a0a1a),
          ambientIntensity: 0.12,
          dirLightIntensity: 0.25,
          skyColor: new THREE.Color(0x0a0515),
          entitySpeed: 2.2,
          toneMappingExposure: 0.5,
          particleOpacity: 0.8,
          colorShift: 0.08,
        };
      default:
        return this.getLevelState('LOW');
    }
  }

  update(stressLevel, stressScore, delta) {
    // Check if level changed
    if (stressLevel !== this.currentLevel) {
      this.currentLevel = stressLevel;
      this.targetState = this.getLevelState(stressLevel);

      // Transition audio
      const audioType = stressLevel === 'LOW' ? 'calm' : stressLevel === 'MEDIUM' ? 'moderate' : 'intense';
      if (audioType !== this.lastAudioLevel) {
        audioEngine.transitionAmbient(audioType);
        this.lastAudioLevel = audioType;
      }
    }

    // Smooth interpolation toward target
    const lerpSpeed = delta * 0.8; // Smooth transition speed

    // Update fog
    if (this.scene.fog) {
      this.scene.fog.density = THREE.MathUtils.lerp(
        this.scene.fog.density,
        this.targetState.fogDensity,
        lerpSpeed
      );
      this.scene.fog.color.lerp(this.targetState.fogColor, lerpSpeed);

      // Extra calm override — keeps forest / LOW stress feeling airy
      if (this.currentLevel === 'LOW') {
        this.scene.fog.density = Math.min(this.scene.fog.density, 0.01);
      }
    }

    // Update sky
    if (this.envObjects.sky) {
      this.envObjects.sky.material.color.lerp(this.targetState.skyColor, lerpSpeed);
    }

    // Update lights
    this.envObjects.lights.forEach((light, i) => {
      if (light instanceof THREE.AmbientLight) {
        light.intensity = THREE.MathUtils.lerp(
          light.intensity,
          this.targetState.ambientIntensity,
          lerpSpeed
        );
      } else if (light instanceof THREE.DirectionalLight) {
        light.intensity = THREE.MathUtils.lerp(
          light.intensity,
          this.targetState.dirLightIntensity,
          lerpSpeed
        );
      }
    });

    // Update entity animation speed
    this.envObjects.entities.forEach(entity => {
      if (entity.userData && entity.userData.update) {
        entity.userData.speedMultiplier = THREE.MathUtils.lerp(
          entity.userData.speedMultiplier || 1,
          this.targetState.entitySpeed,
          lerpSpeed
        );
      }
    });

    // Apply visual pressure cues for HIGH stress
    if (stressLevel === 'HIGH') {
      this.applyPressureCues(stressScore, delta);
    }
  }

  applyPressureCues(stressScore, delta) {
    // Subtle vignette effect via fog color pulsing
    const pulse = Math.sin(Date.now() * 0.003) * 0.3;
    if (this.scene.fog) {
      const r = 0.04 + pulse * 0.02;
      this.scene.fog.color.r = Math.max(0, Math.min(0.1, r));
    }

    // Increase entity movement speed subtly
    this.envObjects.entities.forEach(entity => {
      if (entity.userData && entity.userData.update) {
        entity.userData.speedMultiplier = 2.0 + pulse * 0.5;
      }
    });
  }
}
