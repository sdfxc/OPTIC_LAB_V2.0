export type MediumId = 'air' | 'water' | 'alcohol' | 'cookingoil' | 'glass' | 'diamond' | 'custom';

export interface Medium {
  id: MediumId;
  nameKh: string;
  nameEn: string;
  index: number;
  color: string; // Tailwind bg color or canvas fill style
  descriptionKh: string;
}

export type LightType = 'red' | 'green' | 'blue' | 'white';

export interface LightSource {
  type: LightType;
  nameKh: string;
  nameEn: string;
  wavelength: number; // in nm
  colorHex: string;
  colorGlow: string;
}

export interface SimulationState {
  medium1: MediumId;
  medium2: MediumId;
  customIndex1: number;
  customIndex2: number;
  incidentAngle: number; // degrees, 0 is perpendicular (normal)
  lightType: LightType;
  showProtractor: boolean;
  showNormal: boolean;
  showValues: boolean;
  intensityPercent: boolean; // Show intensity calculations
  showReflectedRay?: boolean;
  showRefractedRay?: boolean;
}

export interface QuizQuestion {
  id: number;
  questionKh: string;
  questionEn: string;
  optionsKh: string[];
  optionsEn: string[];
  correctIndex: number;
  explanationKh: string;
  explanationEn: string;
}

export interface GuidedTask {
  id: string;
  titleKh: string;
  titleEn: string;
  descriptionKh: string;
  descriptionEn: string;
  targetSetup: {
    medium1: MediumId;
    medium2: MediumId;
    angleMin?: number;
    angleMax?: number;
    lightType?: LightType;
    isTotalInternalReflection?: boolean;
    hasDispersion?: boolean;
  };
  hintKh: string;
  hintEn: string;
  successMessageKh: string;
  successMessageEn: string;
}
