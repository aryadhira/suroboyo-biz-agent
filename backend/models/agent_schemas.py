from pydantic import BaseModel


class PipelineInput(BaseModel):
    location: str
    biz_type: str


# Agent 1 — Researcher output
class Competitor(BaseModel):
    name: str
    area: str
    avg_price: int  # IDR
    notes: str


class ResearchResult(BaseModel):
    competitors: list[Competitor]


# Agent 2 — Financial Strategist output
class FinancialResult(BaseModel):
    market_avg_price: int
    recommended_price: int
    hpp_estimate: int
    margin_pct: float
    notes: str


# Agent 3 — Creative Marketer output
class MenuIdea(BaseModel):
    name: str
    description: str
    suggested_price: int  # IDR, must stay within recommended_price range


class BrandNameIdea(BaseModel):
    name: str
    reason: str  # why this name works for the location and target market


class BrandingTheme(BaseModel):
    concept: str       # overall vibe, 1-2 sentences
    color_palette: str # e.g. "Earthy terracotta, cream, dark wood accents"
    target_vibe: str   # who comes here and how it feels


class CreativeResult(BaseModel):
    brand_names: list[BrandNameIdea]   # 2-3 business name options
    menu_ideas: list[MenuIdea]         # 3-4 signature menu items
    tagline: str                       # punchy Suroboyoan tagline
    opening_promo: str                 # first-week promo campaign idea
    branding_theme: BrandingTheme
    social_media_caption: str          # IG/TikTok opening announcement caption


# Full pipeline result (sent in SSE "complete" event)
class PipelineResult(BaseModel):
    research: ResearchResult
    financial: FinancialResult
    creative: CreativeResult
