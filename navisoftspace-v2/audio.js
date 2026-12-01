import * as Tone from 'https://esm.sh/tone@15.0.4';

// Clear, non-duplicated global volume exports
export let gasVolume, voidVolume, beltVolume, solarVolume, anomalyVolume, hullRainVolume;
export let coronaVolume, explosionVolume, nebulaVolume;
export let debrisVolume, icyVolume, staticVolume, deepGravityVolume, pulsarVolume;

// Internal Synths & Nodes
let debrisNoise, icyNoise, staticNoise, deepGravityOsc, pulsarSynth;
let gasWind, solarSizzle, beltGranular, anomalyDrone, voidHum;
let hullRainNoise, hullRainFilter, hullRainGain, hullRainAutoFilter;
let coronaNoise, explosionRumble, nebulaPad;
let alarmSynth, impactNoise, impactThump, impactFilter;

let isInitialized = false;
let isBooting = false;

export async function loadSoundLibrary() {
    if (isInitialized || isBooting) return;
    isBooting = true;

    try {
        const T = Tone.default || Tone;
        if (T.getContext().state !== 'running') {
            await T.start();
        }

        // Master limiter to prevent clipping when multiple cosmic phenomena overlap at 4K speeds
        const masterLimiter = new T.Limiter(-2).toDestination();

        // 1. Gas Giant Atmosphere Rush
        gasVolume = new T.Volume(-100).connect(masterLimiter);
        const gasFilter = new T.AutoFilter({ frequency: 0.25, baseFrequency: 180, octaves: 3 }).start().connect(gasVolume);
        gasWind = new T.Noise("brown").connect(gasFilter);

        // 2. Solar Corona & Flare Static
        solarVolume = new T.Volume(-100).connect(masterLimiter);
        const solarFilter = new T.Filter(2400, "bandpass").connect(solarVolume);
        solarSizzle = new T.Noise("white").connect(solarFilter);

        // 3. Cockpit Telemetry & Collision Alarms
        alarmSynth = new T.PolySynth(T.Synth, {
            oscillator: { type: "triangle" },
            envelope: { attack: 0.01, decay: 0.12, sustain: 0.1, release: 0.2 }
        }).connect(masterLimiter);
        alarmSynth.volume.value = -8;

        // 4. Layered Hull Impact & Micro-Meteorite Gravel
        impactFilter = new T.Filter(650, "lowpass").connect(masterLimiter);
        impactNoise = new T.NoiseSynth({
            noise: { type: "pink" },
            envelope: { attack: 0.005, decay: 0.18, sustain: 0, release: 0.1 }
        }).connect(impactFilter);
        impactNoise.volume.value = -6;

        impactThump = new T.MembraneSynth({
            pitchDecay: 0.05,
            octaves: 6,
            oscillator: { type: "sine" },
            envelope: { attack: 0.002, decay: 0.35, sustain: 0, release: 0.2 }
        }).connect(masterLimiter);

        // 5. Asteroid Belt & Hull Gravel Rain (Tone.js v15 safe signal chain)
        beltVolume = new T.Volume(-100).connect(masterLimiter);
        beltGranular = new T.Noise("brown").connect(new T.Filter(320, "lowpass").connect(beltVolume));

        hullRainVolume = new T.Volume(-100).connect(masterLimiter);
        hullRainFilter = new T.Filter(950, "lowpass").connect(hullRainVolume);
        hullRainAutoFilter = new T.AutoFilter({
            frequency: 6.5,
            type: "sawtooth",
            baseFrequency: 400,
            octaves: 2.6,
            depth: 0.85
        }).start().connect(hullRainFilter);
        hullRainGain = new T.Gain(0.85).connect(hullRainAutoFilter);
        hullRainNoise = new T.Noise("pink").connect(hullRainGain);

        // 6. Wormhole & Spatial Anomaly Drone
        anomalyVolume = new T.Volume(-100).connect(masterLimiter);
        const phaser = new T.Phaser({ frequency: 0.4, octaves: 5, baseFrequency: 280 }).connect(anomalyVolume);
        anomalyDrone = new T.Oscillator(110, "sawtooth").connect(phaser);

        // 7. Black Hole Gravitational Sub-Bass Singularity Hum
        voidVolume = new T.Volume(-100).connect(masterLimiter);
        voidHum = new T.FatOscillator(36, "sine", 40).connect(voidVolume);

        // 8. Exotic Objects: Supernova, Corona, Nebula
        coronaVolume = new T.Volume(-100).connect(masterLimiter);
        coronaNoise = new T.Noise("pink").connect(new T.Filter(1200, "bandpass").connect(coronaVolume));

        explosionVolume = new T.Volume(-100).connect(masterLimiter);
        explosionRumble = new T.Noise("brown").connect(new T.Filter(180, "lowpass").connect(explosionVolume));

        nebulaVolume = new T.Volume(-100).connect(masterLimiter);
        const nebulaChorus = new T.Chorus(0.3, 3.5, 0.7).start().connect(nebulaVolume);
        nebulaPad = new T.FatOscillator(82.41, "triangle", 25).connect(nebulaChorus);

        // 9. Custom Config Synths
        debrisVolume = new T.Volume(-100).connect(masterLimiter);
        debrisNoise = new T.Noise("brown").connect(new T.Filter(400, "lowpass").connect(debrisVolume));

        icyVolume = new T.Volume(-100).connect(masterLimiter);
        icyNoise = new T.Noise("pink").connect(new T.Filter(5500, "highpass").connect(icyVolume));

        staticVolume = new T.Volume(-100).connect(masterLimiter);
        staticNoise = new T.Noise("white").connect(new T.AutoPanner("4n").start().connect(staticVolume));

        deepGravityVolume = new T.Volume(-100).connect(masterLimiter);
        deepGravityOsc = new T.FatOscillator(24, "sine", 60).connect(deepGravityVolume);

        pulsarVolume = new T.Volume(-100).connect(masterLimiter);
        pulsarSynth = new T.Oscillator(140, "square").connect(new T.Tremolo(9, 0.8).start().connect(pulsarVolume));

        await T.context.resume();

        // Start continuous generators
        [
            gasWind, solarSizzle, beltGranular, hullRainNoise,
            anomalyDrone, voidHum, coronaNoise, explosionRumble,
            nebulaPad, debrisNoise, icyNoise, staticNoise,
            deepGravityOsc, pulsarSynth
        ].forEach(node => {
            if (node && node.state !== 'started') node.start();
        });

        T.Destination.mute = false;
        T.Destination.volume.value = 0;
        isInitialized = true;
        console.log("[Audio Engine] Initialized & Running:", T.context.state);
    } catch (err) {
        console.warn("[Audio Engine] Initialization deferred until user gesture:", err);
    } finally {
        isBooting = false;
    }
}

export function playHighFi(key, intensity = 0.5) {
    const T = Tone.default || Tone;
    if (!isInitialized || !gasVolume || T.context.state !== 'running') return;

    const now = T.now();
    const clamped = Math.max(0, Math.min(1, intensity));
    const db = clamped <= 0.001 ? -100 : T.gainToDb(clamped);

    switch (key) {
        case 'ASTEROID_BELT':
            beltVolume.volume.setTargetAtTime(clamped <= 0.001 ? -100 : db - 10, now, 0.4);
            hullRainVolume.volume.setTargetAtTime(clamped <= 0.001 ? -100 : db - 2, now, 0.25);
            break;
        case 'WORMHOLE_PULSE':
            anomalyVolume.volume.setTargetAtTime(db, now, 0.3);
            break;
        case 'VOID_GRAVITY':
            voidVolume.volume.setTargetAtTime(db, now, 0.6);
            break;
        case 'GAS_RUSH':
            gasVolume.volume.setTargetAtTime(db, now, 0.2);
            break;
        case 'SOLAR_STATIC':
            solarVolume.volume.setTargetAtTime(clamped <= 0.001 ? -100 : db - 14, now, 0.15);
            break;
        case 'COCKPIT_ALARM':
            try {
                alarmSynth.triggerAttackRelease(["C5", "E5"], "16n", now);
            } catch (e) { /* throttle guard */ }
            break;
        case 'HULL_IMPACT':
            try {
                impactThump.triggerAttackRelease("G1", "4n", now, Math.max(0.3, clamped));
                impactNoise.triggerAttackRelease("8n", now, Math.max(0.2, clamped * 0.8));
            } catch (e) { /* throttle guard */ }
            break;
        case 'BELT_ROCK':
            try {
                const pitch = ["A1", "B1", "G1", "C2"][Math.floor(Math.random() * 4)];
                impactThump.triggerAttackRelease(pitch, "16n", now, clamped * 0.55);
                impactNoise.triggerAttackRelease("32n", now, clamped * 0.45);
            } catch (e) { /* throttle guard */ }

            if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                navigator.vibrate(Math.floor(Math.random() * 25) + 15);
            }
            break;
        case 'ROCKY_DEBRIS':
            debrisVolume.volume.setTargetAtTime(clamped <= 0.001 ? -100 : db - 5, now, 0.4);
            break;
        case 'ICY_WHISPER':
            icyVolume.volume.setTargetAtTime(clamped <= 0.001 ? -100 : db - 10, now, 0.4);
            break;
        case 'DEEP_SPACE_STATIC':
        case 'ELECTRO_STATIC':
            staticVolume.volume.setTargetAtTime(clamped <= 0.001 ? -100 : db - 18, now, 0.4);
            break;
        case 'LOW_RUMBLE_GRAVITY':
            deepGravityVolume.volume.setTargetAtTime(db, now, 0.5);
            break;
        case 'NEBULA_HUM':
        case 'NEBULA_WIND':
            nebulaVolume.volume.setTargetAtTime(clamped <= 0.001 ? -100 : db - 10, now, 0.5);
            anomalyVolume.volume.setTargetAtTime(clamped <= 0.001 ? -100 : db - 16, now, 0.5);
            break;
        case 'PULSAR_BEAT':
        case 'QUASAR_BEAM':
            pulsarVolume.volume.setTargetAtTime(clamped <= 0.001 ? -100 : db - 6, now, 0.2);
            break;
        case 'STELLAR_CORONA':
            coronaVolume.volume.setTargetAtTime(clamped <= 0.001 ? -100 : db - 12, now, 0.6);
            break;
        case 'SUPERNOVA_EXPLOSION_ZONE':
            explosionVolume.volume.setTargetAtTime(clamped <= 0.001 ? -100 : db + 2, now, 0.15);
            break;
        case 'SILENCE':
            [
                gasVolume, beltVolume, hullRainVolume, anomalyVolume, voidVolume,
                solarVolume, coronaVolume, explosionVolume, nebulaVolume,
                debrisVolume, icyVolume, staticVolume, deepGravityVolume, pulsarVolume
            ].forEach(v => {
                if (v) v.volume.setTargetAtTime(-100, now, 0.35);
            });
            break;
    }
}
