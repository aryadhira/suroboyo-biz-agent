export interface Competitor {
  name: string;
  area: string;
  avg_price: number;
  notes: string;
}

export interface ResearchResult {
  competitors: Competitor[];
}

export interface FinancialResult {
  market_avg_price: number;
  recommended_price: number;
  hpp_estimate: number;
  margin_pct: number;
  notes: string;
}

export interface MenuIdea {
  name: string;
  description: string;
  suggested_price: number;
}

export interface BrandNameIdea {
  name: string;
  reason: string;
}

export interface BrandingTheme {
  concept: string;
  color_palette: string;
  target_vibe: string;
}

export interface CreativeResult {
  brand_names: BrandNameIdea[];
  menu_ideas: MenuIdea[];
  tagline: string;
  opening_promo: string;
  branding_theme: BrandingTheme;
  social_media_caption: string;
}

export interface PipelineResult {
  research: ResearchResult;
  financial: FinancialResult;
  creative: CreativeResult;
}

export interface LogLine {
  agent: number;
  message: string;
}

export type StreamEvent =
  | { type: "log"; agent: number; message: string }
  | { type: "complete"; session_id: string; results: PipelineResult }
  | { type: "error"; message: string };

export interface SessionSummary {
  id: string;
  location: string;
  biz_type: string;
  status: "running" | "complete" | "error";
  created_at: string;
}
