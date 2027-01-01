import { i18n } from '../i18n';
import type { LocalizedText } from '../types';

export type CompetenceStage = 'intern' | 'junior' | 'experienced' | 'senior';

export interface WorkSimulationConfig {
  maxHintTier: 1 | 2 | 3;
  hintTierCosts: [number, number, number];
  clockRateScale: number;
  penaltyScale: number;
  incidentTimeScale: number;
  autoExpandLearningCard: boolean;
}

/**
 * Single unified, balanced simulation configuration ("Learn by Working").
 * No artificial Learning / Standard / Realistic mode toggles:
 * players immediately start a realistic junior IT Support shift,
 * and case complexity scales organically with real work experience.
 */
export const WORK_SIMULATION_CONFIG: WorkSimulationConfig = {
  maxHintTier: 3,
  hintTierCosts: [0, 0, 0],
  clockRateScale: 1.0,
  penaltyScale: 1.0,
  incidentTimeScale: 1.0,
  autoExpandLearningCard: false,
};

const COMPETENCE_LABELS: Record<CompetenceStage, LocalizedText> = {
  intern: {
    id: 'Adaptasi Shift (Kasus Umum)',
    en: 'Shift Onboarding (Common Cases)',
    ja: '現場適応（基本案件）',
    zh: '入职适应（常规工单）',
  },
  junior: {
    id: 'Operasional Junior (Menengah)',
    en: 'Junior Operations (Intermediate)',
    ja: 'ジュニア運用（中級案件）',
    zh: '初级运维（中阶工单）',
  },
  experienced: {
    id: 'Teknisi Berpengalaman (Kompleks)',
    en: 'Experienced Tech (Complex Cases)',
    ja: '実務熟練（複合・高度案件）',
    zh: '资深技术（复杂故障）',
  },
  senior: {
    id: 'Spesialis Senior (Infrastruktur & SOC)',
    en: 'Senior Specialist (Infra & SOC)',
    ja: 'シニア専門（インフラ・SOC）',
    zh: '高级专家（架构与安全）',
  },
};

export function resolveCompetenceStage(
  ticketsClosed: number,
  rankIndex: number,
  cyberIncidentsResolved = 0,
): CompetenceStage {
  const totalCases = ticketsClosed + cyberIncidentsResolved;
  if (rankIndex >= 3 || totalCases >= 10) return 'senior';
  if (rankIndex >= 2 || totalCases >= 5) return 'experienced';
  if (rankIndex >= 1 || totalCases >= 2) return 'junior';
  return 'intern';
}

export function getCompetenceStageLabel(stage: CompetenceStage): string {
  return i18n.loc(COMPETENCE_LABELS[stage]);
}

export class DifficultyManager {
  async hydrate(): Promise<void> {
    // Unified natural simulation: no persisted difficulty mode required.
  }

  get config(): WorkSimulationConfig {
    return WORK_SIMULATION_CONFIG;
  }

  scalePenalty(baseLoss: number): number {
    const scaled = Math.round(Math.abs(baseLoss) * this.config.penaltyScale);
    return Math.max(1, scaled);
  }
}
