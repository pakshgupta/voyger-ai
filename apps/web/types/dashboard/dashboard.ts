import { Journey, Memory, Recommendation, User } from "@/types";

export interface DashboardAIInsight {
  summary: string;

  recommendationCount: number;

  alertCount: number;

  confidence: number;
}

export interface DashboardStat {
  id: string;

  label: string;

  value: string;

  icon: string;

  helper?: string;
}

export interface DashboardQuickAction {
  id: string;

  title: string;

  description: string;

  href: string;

  icon: string;
}

export interface DashboardResponse {
  user: User;

  currentJourney: Journey;

  aiInsight: DashboardAIInsight;

  stats: DashboardStat[];

  quickActions: DashboardQuickAction[];

  recommendations: Recommendation[];

  recentMemories: Memory[];
}
