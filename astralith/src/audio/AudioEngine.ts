// Enhanced Web Audio API Ambient & Procedural Synthesizer for Astralith

export type BinauralMode = 'theta' | 'alpha' | 'gamma' | 'off';

export interface SoundscapeSettings {
  masterVolume: number;
  droneVolume: number;
  windVolume: number;
  binauralMode: BinauralMode;
}

class CosmicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  public analyser: AnalyserNode | null = null;
  
  // Drone Layer
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;

  // Binaural Focus Layer
  private binauralLeft: OscillatorNode | null = null;
  private binauralRight: OscillatorNode | null = null;
  private binauralGain: GainNode | null = null;
  private currentBinauralMode: BinauralMode = 'off';

  // Pink Noise Cosmic Wind
  private noiseNode: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;

  public isRunning: boolean = false;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.6, this.ctx.currentTime);

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.8;

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public getFrequencyData(): Uint8Array {
    if (!this.analyser) return new Uint8Array(32);
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    return data;
  }

  public async startAmbience() {
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    if (this.isRunning) return;
    this.isRunning = true;

    const now = this.ctx.currentTime;

    // 1. Cosmic Drone: Deep sub & warmth
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.setValueAtTime(0, now);
    this.droneGain.gain.linearRampToValueAtTime(0.25, now + 2);

    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneFilter.type = 'lowpass';
    this.droneFilter.frequency.setValueAtTime(220, now);

    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sine';
    this.droneOsc1.frequency.setValueAtTime(55, now); // A1 note

    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.setValueAtTime(110.5, now); // A2 slight detune

    this.droneOsc1.connect(this.droneFilter);
    this.droneOsc2.connect(this.droneFilter);
    this.droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);

    this.droneOsc1.start();
    this.droneOsc2.start();

    // 2. Cosmic Wind (Filtered Pink Noise buffer)
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }

    this.noiseNode = this.ctx.createBufferSource();
    this.noiseNode.buffer = noiseBuffer;
    this.noiseNode.loop = true;

    this.noiseFilter = this.ctx.createBiquadFilter();
    this.noiseFilter.type = 'bandpass';
    this.noiseFilter.frequency.setValueAtTime(400, now);
    this.noiseFilter.Q.setValueAtTime(1.5, now);

    this.noiseGain = this.ctx.createGain();
    this.noiseGain.gain.setValueAtTime(0, now);
    this.noiseGain.gain.linearRampToValueAtTime(0.08, now + 3);

    this.noiseNode.connect(this.noiseFilter);
    this.noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.masterGain);
    this.noiseNode.start();

    // Subtle LFO modulation for wind filter
    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.12, now);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(180, now);
    lfo.connect(lfoGain);
    lfoGain.connect(this.noiseFilter.frequency);
    lfo.start();

    // If binaural was queued, start it
    if (this.currentBinauralMode !== 'off') {
      this.setBinauralMode(this.currentBinauralMode);
    }
  }

  public setBinauralMode(mode: BinauralMode) {
    this.currentBinauralMode = mode;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // Clean existing binaural
    if (this.binauralGain) {
      this.binauralGain.gain.linearRampToValueAtTime(0, now + 0.5);
      setTimeout(() => {
        try {
          this.binauralLeft?.stop();
          this.binauralRight?.stop();
        } catch {}
        this.binauralLeft = null;
        this.binauralRight = null;
        this.binauralGain = null;
      }, 500);
    }

    if (mode === 'off') return;

    // Frequency offsets:
    // Theta (6Hz): deep meditation & subconscious creativity (108Hz vs 114Hz)
    // Alpha (10Hz): relaxed focus & cognitive ease (108Hz vs 118Hz)
    // Gamma (40Hz): intense problem solving & insight (108Hz vs 148Hz)
    const offsets: Record<Exclude<BinauralMode, 'off'>, number> = {
      theta: 6,
      alpha: 10,
      gamma: 40
    };

    const carrier = 108;
    const offset = offsets[mode];

    setTimeout(() => {
      if (!this.ctx || !this.masterGain) return;
      const t = this.ctx.currentTime;
      this.binauralGain = this.ctx.createGain();
      this.binauralGain.gain.setValueAtTime(0, t);
      this.binauralGain.gain.linearRampToValueAtTime(0.12, t + 1.5);

      const merger = this.ctx.createChannelMerger(2);

      this.binauralLeft = this.ctx.createOscillator();
      this.binauralLeft.type = 'sine';
      this.binauralLeft.frequency.setValueAtTime(carrier, t);

      this.binauralRight = this.ctx.createOscillator();
      this.binauralRight.type = 'sine';
      this.binauralRight.frequency.setValueAtTime(carrier + offset, t);

      this.binauralLeft.connect(merger, 0, 0);
      this.binauralRight.connect(merger, 0, 1);

      merger.connect(this.binauralGain);
      this.binauralGain.connect(this.masterGain);

      this.binauralLeft.start();
      this.binauralRight.start();
    }, 550);
  }

  public setMasterVolume(val: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, val)), this.ctx.currentTime, 0.05);
    }
  }

  public setDroneVolume(val: number) {
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(Math.max(0, Math.min(0.5, val)), this.ctx.currentTime, 0.05);
    }
  }

  public setWindVolume(val: number) {
    if (this.noiseGain && this.ctx) {
      this.noiseGain.gain.setTargetAtTime(Math.max(0, Math.min(0.3, val)), this.ctx.currentTime, 0.05);
    }
  }

  public stopAmbience() {
    if (!this.ctx || !this.isRunning) return;
    const now = this.ctx.currentTime;
    
    if (this.droneGain) {
      this.droneGain.gain.linearRampToValueAtTime(0, now + 1);
    }
    if (this.noiseGain) {
      this.noiseGain.gain.linearRampToValueAtTime(0, now + 1);
    }
    if (this.binauralGain) {
      this.binauralGain.gain.linearRampToValueAtTime(0, now + 1);
    }

    setTimeout(() => {
      try {
        this.droneOsc1?.stop();
        this.droneOsc2?.stop();
        this.noiseNode?.stop();
        this.binauralLeft?.stop();
        this.binauralRight?.stop();
      } catch {}
      this.isRunning = false;
      this.droneOsc1 = null;
      this.droneOsc2 = null;
      this.noiseNode = null;
      this.binauralLeft = null;
      this.binauralRight = null;
      this.binauralGain = null;
    }, 1200);
  }

  // Play a celestial crystal chime for nodes
  public playCelestialChime(frequency: number = 528, type: OscillatorType = 'sine') {
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const subOsc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);

    // Subtle overtone for ethereal bell character
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(frequency * 2, now);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

    osc.connect(gain);
    subOsc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + 2.5);
    subOsc.stop(now + 2.5);
  }

  public playResonanceChord() {
    const pentatonicFrequencies = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99];
    pentatonicFrequencies.forEach((freq, idx) => {
      setTimeout(() => {
        this.playCelestialChime(freq, 'sine');
      }, idx * 110);
    });
  }
}

export const audio = new CosmicAudioEngine();
