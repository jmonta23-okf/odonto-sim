/**
 * Sistema d'Àudio Clínic per al Simulador de Radiodiagnòstic
 * 
 * Proporciona sons immersius per a:
 * - Avisos acústics normatius de la màquina de Raigs X
 * - Interaccions amb instruments (clics, fricció del plom)
 * - Reaccions del pacient (respiració, reflex de nàusea)
 * - Feedback sonor d'errors i èxits
 * 
 * @module ClinicalAudio
 */

type SoundCategory = 'machine' | 'interaction' | 'patient' | 'feedback' | 'ui';

interface SoundDefinition {
  category: SoundCategory;
  frequency?: number;
  duration?: number;
  type?: OscillatorType;
  volume?: number;
  description: string;
}

/**
 * Sons predefinits del simulador
 */
const SOUND_DEFINITIONS: Record<string, SoundDefinition> = {
  // Màquina de Raigs X
  'xray-beep-start': {
    category: 'machine',
    frequency: 880,
    duration: 0.15,
    type: 'sine',
    volume: 0.4,
    description: 'Avís inici exposició',
  },
  'xray-beep-continuous': {
    category: 'machine',
    frequency: 1200,
    duration: 2.0,
    type: 'sine',
    volume: 0.3,
    description: 'Xiulet continu durant exposició (normativa)',
  },
  'xray-beep-end': {
    category: 'machine',
    frequency: 660,
    duration: 0.2,
    type: 'sine',
    volume: 0.3,
    description: 'Avís fi exposició',
  },
  
  // Interaccions
  'lead-apron-rustle': {
    category: 'interaction',
    frequency: 200,
    duration: 0.5,
    type: 'sawtooth',
    volume: 0.15,
    description: 'Fricció de l\'armilla de plom',
  },
  'xcp-click': {
    category: 'interaction',
    frequency: 2000,
    duration: 0.05,
    type: 'square',
    volume: 0.3,
    description: 'Clic d\'acoblatge XCP',
  },
  'sensor-insert': {
    category: 'interaction',
    frequency: 400,
    duration: 0.3,
    type: 'triangle',
    volume: 0.2,
    description: 'Inserció del receptor intraoral',
  },
  'panel-button': {
    category: 'ui',
    frequency: 1500,
    duration: 0.03,
    type: 'sine',
    volume: 0.2,
    description: 'Clic de botó del panell',
  },
  'panel-dial': {
    category: 'ui',
    frequency: 800,
    duration: 0.02,
    type: 'square',
    volume: 0.1,
    description: 'Rotació de dial analògic',
  },
  
  // Pacient
  'patient-breath': {
    category: 'patient',
    frequency: 150,
    duration: 1.5,
    type: 'sawtooth',
    volume: 0.05,
    description: 'Respiració del pacient',
  },
  'patient-gag': {
    category: 'patient',
    frequency: 300,
    duration: 0.8,
    type: 'sawtooth',
    volume: 0.3,
    description: 'Reflex de nàusea',
  },
  'patient-discomfort': {
    category: 'patient',
    frequency: 250,
    duration: 0.4,
    type: 'triangle',
    volume: 0.15,
    description: 'Expressió d\'incomoditat',
  },
  
  // Feedback
  'success': {
    category: 'feedback',
    frequency: 523,
    duration: 0.3,
    type: 'sine',
    volume: 0.3,
    description: 'Acció correcta',
  },
  'error-critical': {
    category: 'feedback',
    frequency: 200,
    duration: 0.5,
    type: 'sawtooth',
    volume: 0.4,
    description: 'Error crític (radioprotecció)',
  },
  'error-warning': {
    category: 'feedback',
    frequency: 400,
    duration: 0.3,
    type: 'square',
    volume: 0.25,
    description: 'Advertència',
  },
  'achievement-unlocked': {
    category: 'feedback',
    frequency: 880,
    duration: 0.5,
    type: 'sine',
    volume: 0.3,
    description: 'Assoliment desbloquejat',
  },
};

class ClinicalAudioEngine {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private categoryGains: Map<SoundCategory, GainNode> = new Map();
  private muted: boolean = false;
  private volume: number = 0.7;
  private activeOscillators: Map<string, { osc: OscillatorNode; gain: GainNode }> = new Map();
  
  /**
   * Inicialitza el context d'àudio (requereix interacció de l'usuari)
   */
  async initialize(): Promise<void> {
    if (this.audioContext) return;
    
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Master gain
      this.masterGain = this.audioContext.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.audioContext.destination);
      
      // Category gains
      const categories: SoundCategory[] = ['machine', 'interaction', 'patient', 'feedback', 'ui'];
      categories.forEach((cat) => {
        const gain = this.audioContext!.createGain();
        gain.gain.value = 1.0;
        gain.connect(this.masterGain!);
        this.categoryGains.set(cat, gain);
      });
      
      console.log('[ClinicalAudio] Inicialitzat correctament');
    } catch (error) {
      console.warn('[ClinicalAudio] No s\'ha pogut inicialitzar:', error);
    }
  }
  
  /**
   * Reprodueix un so predefinit
   */
  async play(soundId: string): Promise<void> {
    const def = SOUND_DEFINITIONS[soundId];
    if (!def || !this.audioContext || this.muted) return;
    
    // Assegurar que el context està actiu
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
    
    const osc = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    osc.type = def.type || 'sine';
    osc.frequency.value = def.frequency || 440;
    
    const vol = (def.volume || 0.3) * this.volume;
    gainNode.gain.setValueAtTime(vol, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.001,
      this.audioContext.currentTime + (def.duration || 0.5)
    );
    
    const categoryGain = this.categoryGains.get(def.category);
    osc.connect(gainNode);
    gainNode.connect(categoryGain || this.masterGain!);
    
    osc.start();
    osc.stop(this.audioContext.currentTime + (def.duration || 0.5));
  }
  
  /**
   * Reprodueix el xiulet continu de la màquina de Raigs X
   * (So normatiu durant l'exposició)
   */
  async startXRayBeep(): Promise<void> {
    if (!this.audioContext || this.muted) return;
    
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
    
    // Beep inicial
    await this.play('xray-beep-start');
    
    // Esperar una mica
    await new Promise((r) => setTimeout(r, 180));
    
    // So continu
    const osc = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    osc.type = 'sine';
    osc.frequency.value = 1200;
    gainNode.gain.value = 0.25 * this.volume;
    
    const categoryGain = this.categoryGains.get('machine');
    osc.connect(gainNode);
    gainNode.connect(categoryGain || this.masterGain!);
    
    osc.start();
    
    this.activeOscillators.set('xray-continuous', { osc, gain: gainNode });
  }
  
  /**
   * Atura el xiulet continu
   */
  stopXRayBeep(): void {
    const active = this.activeOscillators.get('xray-continuous');
    if (active && this.audioContext) {
      active.gain.gain.exponentialRampToValueAtTime(
        0.001,
        this.audioContext.currentTime + 0.1
      );
      active.osc.stop(this.audioContext.currentTime + 0.15);
      this.activeOscillators.delete('xray-continuous');
      
      // Beep final
      this.play('xray-beep-end');
    }
  }
  
  /**
   * Reprodueix una seqüència de sons (melodia d'assoliment)
   */
  async playAchievement(): Promise<void> {
    const notes = [523, 659, 784, 1047]; // Do, Mi, Sol, Do
    for (let i = 0; i < notes.length; i++) {
      if (!this.audioContext || this.muted) return;
      
      const osc = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      
      osc.type = 'sine';
      osc.frequency.value = notes[i];
      gainNode.gain.setValueAtTime(0.2 * this.volume, this.audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.001,
        this.audioContext.currentTime + 0.2
      );
      
      osc.connect(gainNode);
      gainNode.connect(this.categoryGains.get('feedback') || this.masterGain!);
      
      osc.start();
      osc.stop(this.audioContext.currentTime + 0.2);
      
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  
  /**
   * Reprodueix so d'alarma de radioprotecció
   */
  async playRadioprotectionAlarm(): Promise<void> {
    if (!this.audioContext || this.muted) return;
    
    for (let i = 0; i < 3; i++) {
      const osc = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      
      osc.type = 'square';
      osc.frequency.value = 440;
      gainNode.gain.setValueAtTime(0.3 * this.volume, this.audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.001,
        this.audioContext.currentTime + 0.2
      );
      
      osc.connect(gainNode);
      gainNode.connect(this.categoryGains.get('feedback') || this.masterGain!);
      
      osc.start();
      osc.stop(this.audioContext.currentTime + 0.2);
      
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  
  /**
   * Control de volum master
   */
  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain) {
      this.masterGain.gain.value = this.volume;
    }
  }
  
  getVolume(): number {
    return this.volume;
  }
  
  /**
   * Silencia/activa el so
   */
  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain) {
      this.masterGain.gain.value = muted ? 0 : this.volume;
    }
  }
  
  isMuted(): boolean {
    return this.muted;
  }
  
  /**
   * Neteja tots els recursos
   */
  dispose(): void {
    this.activeOscillators.forEach(({ osc }) => {
      try { osc.stop(); } catch { /* ignore */ }
    });
    this.activeOscillators.clear();
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}

// Singleton
export const clinicalAudio = new ClinicalAudioEngine();

// Exportar definicions per a documentació
export { SOUND_DEFINITIONS };
export type { SoundCategory, SoundDefinition };
