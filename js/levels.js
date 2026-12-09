(function (global) {
  'use strict';

  const LEVELS = {
    1: {
      id: 1,
      shortTitle: 'I · Tutorial Room',
      title: 'Chamber I: Controlled Tutorial Room',
      bpm: 78,
      requiredStability: 3.0,
      initialPressure: 20,
      redline: 75,
      pressureSensitivity: 0.36,
      pressureReliefRate: 1.8,
      inkSpillsActive: false,
      windVisualMultiplier: 0.9,
      towers: [
        {
          index: 0,
          ambientWind: 56,
          gustAmp: 0,
          targetSpeed: 32,
          tolerance: 4.5,
          initialAngle: 42
        },
        {
          index: 1,
          ambientWind: 60,
          gustAmp: 0,
          targetSpeed: 36,
          tolerance: 4.5,
          initialAngle: 140
        },
        {
          index: 2,
          ambientWind: 52,
          gustAmp: 0,
          targetSpeed: 28,
          tolerance: 4.5,
          initialAngle: 55
        }
      ],
      tutorialSteps: [
        {
          id: 'select',
          badge: 'STEP 1 OF 4',
          title: 'Select Wind Tower I',
          body: 'Press key 1 (or click Tower I on the parchment) to focus its anemometer rig.'
        },
        {
          id: 'rotate',
          badge: 'STEP 2 OF 4',
          title: 'Adjust Rotor Angle',
          body: 'Press A / ← or D / → (or the HUD Rotate buttons) to move Tower I’s wind needle into the green target band.'
        },
        {
          id: 'rhythm',
          badge: 'STEP 3 OF 4',
          title: 'Harmonize on the Beat',
          body: 'Watch the pulsing brass beat ring and press Space (or Beat Tune) near the pulse to earn a PERFECT or GOOD calibration.'
        },
        {
          id: 'balance',
          badge: 'STEP 4 OF 4',
          title: 'Stabilize All Three Towers',
          body: 'Select Towers II and III (keys 2 & 3), balance all three gauges, and hold steady for 3.0 seconds below the 75 kPa redline!'
        }
      ]
    },
    2: {
      id: 2,
      shortTitle: 'II · High-Pressure',
      title: 'Chamber II: High-Pressure Finale',
      bpm: 104,
      requiredStability: 4.0,
      initialPressure: 26,
      redline: 75,
      pressureSensitivity: 0.68,
      pressureReliefRate: 2.2,
      inkSpillsActive: true,
      inkSpawnInterval: 4.2,
      inkSpeedMultiplier: 1.08,
      windVisualMultiplier: 1.45,
      towers: [
        {
          index: 0,
          ambientWind: 62,
          gustAmp: 6.5,
          gustFreq: 0.42,
          targetSpeed: 34,
          tolerance: 3.8,
          initialAngle: 38
        },
        {
          index: 1,
          ambientWind: 66,
          gustAmp: 7.0,
          gustFreq: 0.5,
          targetSpeed: 40,
          tolerance: 3.8,
          initialAngle: 145
        },
        {
          index: 2,
          ambientWind: 58,
          gustAmp: 6.0,
          gustFreq: 0.46,
          targetSpeed: 30,
          tolerance: 3.8,
          initialAngle: 132
        },
        {
          index: 3,
          ambientWind: 64,
          gustAmp: 7.5,
          gustFreq: 0.38,
          targetSpeed: 38,
          tolerance: 3.8,
          initialAngle: 44
        }
      ],
      tutorialSteps: []
    }
  };

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.LEVELS = LEVELS;
})(window);
