export type ResearchIndexStatus = {
  document_count: number;
  page_count: number;
  by_parse_status: Record<string, number>;
  last_indexed_at: string | null;
  research_root: string | null;
};

export type ResearchIndexResult = {
  root: string | null;
  scanned: number;
  inserted: number;
  updated: number;
  unchanged: number;
  skipped: number;
  errors: number;
  removed: number;
};

export type ResearchSearchHit = {
  page_id: number;
  document_id: number;
  relative_path: string;
  page_number: number;
  title: string | null;
  security_id: string | null;
  snippet: string;
  rank: number;
};

export type ResearchAnalystResult = {
  kind: string;
  response: Record<string, unknown>;
  cache_hit: boolean;
  cache_id: number | null;
  model: string | null;
  token_in: number | null;
  token_out: number | null;
  chunk_ids: number[];
  called_llm: boolean;
  security_id?: string | null;
};

export type ResearchCompanyOverview = {
  found: boolean;
  security_id: string;
  name: string;
  nse_symbol: string | null;
  bse_code: string | null;
  relationship: string;
  thesis: {
    approval: "none" | "unconfirmed" | "approved" | string;
    thesis_id: number | null;
    pending_thesis_id: number | null;
    version: number | null;
    saved_at: string | null;
    approved_at: string | null;
    summary: string | null;
    assumptions: string[];
  };
  last_review: {
    review_id: number;
    decision: string;
    note: string | null;
    created_at: string | null;
  } | null;
  new_since_review: Array<{
    document_id: number;
    title: string;
    relative_path: string;
    indexed_at: string | null;
    source_accessible: boolean;
    reason: string;
  }>;
  new_since_review_note: string;
  questions: Array<{
    goal_id: number;
    title: string;
    status: string;
    rationale: string | null;
  }>;
  documents: Array<{
    document_id: number;
    title: string;
    relative_path: string;
    indexed_at: string | null;
    source_accessible: boolean;
  }>;
};

export type ResearchFirm = {
  security_id: string;
  display_name: string;
  source: "holding" | "watchlist" | "both" | string;
};

export type PortfolioEventRow = {
  event_id: number;
  security_id: string | null;
  company: string | null;
  event_type: string;
  event_date: string | null;
  source: string;
  summary: string;
  materiality: string;
  materiality_reason: string;
  universe: string;
  raw_document_reference: string | null;
};

export type IntelligenceBrief = {
  as_of: string;
  lookback_days: number;
  needs_attention: PortfolioEventRow[];
  portfolio_changes: PortfolioEventRow[];
  watchlist_changes: PortfolioEventRow[];
  industry_developments: PortfolioEventRow[];
  data_problems: Array<{ code: string; detail: string }>;
  counts: {
    needs_attention: number;
    portfolio_changes: number;
    watchlist_changes: number;
    data_problems: number;
  };
};

export type ResearchGoal = {
  goal_id: number;
  security_id: string;
  title: string;
  rationale: string | null;
  priority: number;
  status: string;
  source_cache_id: number | null;
  created_by_user: string | null;
  created_at: string;
  updated_at: string;
};

export type InvestmentThesis = {
  thesis_id: number;
  security_id: string;
  version: number;
  status: string;
  thesis_summary: string | null;
  key_monitoring_variables: string | null;
  key_risks: string | null;
  bull_case: string | null;
  base_case: string | null;
  bear_case: string | null;
  created_at: string;
  updated_at: string;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "/backend";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  // Auth needs a short fail-fast; holdings / refresh can take well over 12s.
  const defaultMs = path.startsWith("/auth/") ? 12_000 : 120_000;
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
    signal: init?.signal ?? AbortSignal.timeout(defaultMs),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new ApiError(text || response.statusText, response.status);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

export type AuthUser = {
  user_id: number;
  email: string;
  display_name: string;
  role: string;
  is_active: boolean;
  last_login_at: string | null;
};

export type MeResponse = {
  auth_disabled: boolean;
  user: AuthUser | null;
};

export type DashboardSummary = {
  total_episodes: number;
  ownership_ok: number;
  ownership_insufficient: number;
  post_exit_ok: number;
  post_exit_insufficient: number;
  assessment_counts: Record<string, number>;
  flag_counts: Record<string, number>;
};

export type ExitInsightRow = {
  episode_id: number;
  security_id: string;
  portfolio_name: string;
  exit_date: string;
  comparison_date: string | null;
  holding_years: number;
  exit_price: number | null;
  peak_price: number | null;
  peak_price_date: string | null;
  ideal_exit_note: string | null;
  missed_upside_vs_peak_pct: number | null;
  total_return_pct: number | null;
  first_buy_to_sell_return_pct: number | null;
  exit_outcome: string;
  first_below_cost_date: string | null;
  days_held_after_first_loss: number | null;
  calendar_days_held_after_first_loss: number | null;
  loss_hold_pattern: string | null;
  security_return_after_exit: number | null;
  portfolio_return_after_exit: number | null;
  smallcap_return_after_exit: number | null;
  excess_vs_portfolio_after_exit: number | null;
  excess_vs_smallcap_after_exit: number | null;
  current_price: number | null;
  current_price_date: string | null;
  current_vs_exit_pct: number | null;
  exit_assessment: string;
  assessment_flags: string[];
  ownership_signals: string[];
  post_exit_signals: string[];
  assessment_confidence: string | null;
  post_exit_horizons: PostExitHorizon[];
  portfolio_comparator_status: "PROVISIONAL";
  assessment_reason: string;
  post_exit_summary: string | null;
};

export type EpisodePerformance = {
  episode_id: number;
  security_id: string;
  portfolio_name: string;
  entry_date: string;
  exit_date: string;
  holding_days: number;
  total_invested: number;
  total_profit_loss: number;
  exit_outcome: string;
  average_buy_price: number | null;
  average_sell_price: number | null;
  first_buy_price: number | null;
  last_sell_price: number | null;
  sell_mark_price: number | null;
  first_buy_to_sell_return_pct: number | null;
  total_return_pct: number | null;
  stock_xirr: number | null;
  portfolio_return_pct: number | null;
  smallcap_return_pct: number | null;
  excess_vs_smallcap: number | null;
  excess_vs_portfolio: number | null;
  max_drawdown: number | null;
  peak_price_during_hold: number | null;
  peak_price_date: string | null;
  exit_adjusted_close: number | null;
  missed_upside_vs_peak_pct: number | null;
  days_below_cost: number | null;
  days_underperforming_benchmark: number | null;
  first_below_cost_date: string | null;
  days_held_after_first_loss: number | null;
  calendar_days_held_after_first_loss: number | null;
  loss_hold_pattern: string | null;
  comparison_date: string | null;
  security_return_after_exit: number | null;
  portfolio_return_after_exit: number | null;
  smallcap_return_after_exit: number | null;
  excess_vs_smallcap_after_exit: number | null;
  excess_vs_portfolio_after_exit: number | null;
  major_loss_window: MajorLossWindow | null;
  exit_assessment: string | null;
  ownership_signals: string[];
  post_exit_signals: string[];
  assessment_confidence: string | null;
  assessment_evidence: Record<string, string | number | null>;
  post_exit_horizons: PostExitHorizon[];
  portfolio_comparator_status: "PROVISIONAL";
  assessment_reason: string | null;
  data_quality_status: string;
};

export type PostExitHorizon = {
  horizon: string;
  target_date: string | null;
  comparison_date: string | null;
  days_after_exit?: number | null;
  security_return_pct: number | null;
  smallcap_return_pct: number | null;
  excess_vs_smallcap_pct: number | null;
  provisional_portfolio_return_pct: number | null;
  provisional_excess_vs_portfolio_pct?: number | null;
  data_quality_status: string;
};

export type MajorLossWindow = {
  start_date: string;
  end_date: string;
  calendar_days: number;
  trading_days: number | null;
  pattern: string;
  start_price: number | null;
  end_price: number | null;
  stock_return_pct: number | null;
  portfolio_return_pct: number | null;
  smallcap_return_pct: number | null;
  stock_vs_portfolio_pct: number | null;
  stock_vs_smallcap_pct: number | null;
  portfolio_vs_smallcap_pct: number | null;
  portfolio_methodology: string | null;
  reinvestment_after_loss: EqualWeightReinvestment | null;
  reinvestment_at_one_year_loss: EqualWeightReinvestment | null;
};

export type EqualWeightReinvestment = {
  start_date: string;
  end_date: string;
  stock_return_pct: number | null;
  equal_weight_other_holdings_return_pct: number | null;
  reinvestment_advantage_pct: number | null;
  value_if_stock_100: number | null;
  value_if_reinvested_100: number | null;
  included_holdings: number;
  excluded_missing_prices: number;
  methodology: string;
};

export type PostExitPerformance = {
  episode_id: number;
  exit_date: string;
  comparison_date: string | null;
  security_return_after_exit: number | null;
  portfolio_return_after_exit: number | null;
  smallcap_return_after_exit: number | null;
  excess_vs_smallcap_after_exit: number | null;
  exit_assessment: string | null;
  assessment_reason: string | null;
  data_quality_status: string;
};

export type AnalysisRunResult = {
  ownership_ok: number;
  ownership_insufficient: number;
  post_exit_ok: number;
  post_exit_insufficient: number;
  cash_flow_rows: number;
};

export type ContinuousLossStrategyEpisode = {
  episode_id: number;
  security_id: string;
  portfolio_name: string;
  entry_date: string;
  exit_date: string;
  status: string;
  initial_purchase_price: number | null;
  adjusted_initial_price_threshold: number | null;
  underwater_start_date: string | null;
  trigger_date: string | null;
  measurement_days: number | null;
  trigger_quantity: number | null;
  trigger_price: number | null;
  trigger_proceeds: number | null;
  common_end_date: string | null;
  stock_return_pct: number | null;
  diversified_return_pct: number | null;
  return_uplift_pct: number | null;
  stock_cagr_pct: number | null;
  diversified_cagr_pct: number | null;
  annualized_advantage_pp: number | null;
  stock_end_value: number | null;
  diversified_end_value: number | null;
  impact_rupees: number | null;
  impact_pct_of_trigger: number | null;
  trigger_portfolio_value: number | null;
  trigger_equity_value: number | null;
  trigger_liquid_value: number | null;
  portfolio_denominator_status: string | null;
  position_weight_pct: number | null;
  hold_portfolio_contribution_pct: number | null;
  diversified_portfolio_contribution_pct: number | null;
  portfolio_impact_pp: number | null;
  other_holdings_count: number;
  priced_holdings_count: number;
  missing_price_holdings_count: number;
  absolute_contribution_share_pct: number | null;
  leave_one_out_impact_rupees: number | null;
  leave_one_out_impact_pct: number | null;
  leave_one_out_stock_xirr: number | null;
  leave_one_out_diversified_xirr: number | null;
  leave_one_out_annualized_advantage_pp: number | null;
  leave_one_out_mean_portfolio_impact_pp: number | null;
  leave_one_out_median_portfolio_impact_pp: number | null;
  leave_one_out_mean_return_advantage_pp: number | null;
  leave_one_out_median_return_advantage_pp: number | null;
  removal_flips_result: boolean;
  note: string | null;
};

export type ContinuousLossStrategy = {
  methodology: string;
  closed_episodes: number;
  triggered_episodes: number;
  no_trigger_episodes: number;
  excluded_episodes: number;
  trigger_rate_pct: number;
  total_trigger_proceeds: number;
  common_end_date: string | null;
  stock_end_value: number;
  diversified_end_value: number;
  net_impact_rupees: number;
  stock_xirr: number | null;
  diversified_xirr: number | null;
  annualized_advantage_pp: number | null;
  terminal_value_uplift_pct: number | null;
  mean_portfolio_impact_pp: number | null;
  median_portfolio_impact_pp: number | null;
  largest_portfolio_impact_pp: number | null;
  equal_capital_start_value: number;
  hold_equal_capital_end_value: number;
  diversified_equal_capital_end_value: number;
  equal_capital_net_difference: number;
  mean_return_advantage_pp: number | null;
  median_return_advantage_pp: number | null;
  average_winner_pp: number | null;
  average_loser_pp: number | null;
  payoff_ratio: number | null;
  profit_factor: number | null;
  positive_effect_sum_pp: number;
  negative_effect_sum_pp: number;
  historical_capital_weighted_uplift_pct: number | null;
  stock_return_pct: number | null;
  diversified_return_pct: number | null;
  return_uplift_pct: number | null;
  positive_episodes: number;
  negative_episodes: number;
  tie_episodes: number;
  positive_episode_rate_pct: number | null;
  tie_episode_rate_pct: number | null;
  top_episode_contribution_pct: number | null;
  top_three_contribution_pct: number | null;
  contribution_hhi: number | null;
  conclusion: string;
  conclusion_text: string;
  loo_min_mean_return_advantage_pp: number | null;
  loo_max_mean_return_advantage_pp: number | null;
  loo_positive_fraction_pct: number | null;
  episodes: ContinuousLossStrategyEpisode[];
};

export type HoldingBenchmark = {
  code: string;
  total_return_pct: number | null;
  excess_vs_stock_pp: number | null;
  start_level: number | null;
  end_level: number | null;
  data_status: string;
};

export type OpenHolding = {
  episode_id: number;
  security_id: string;
  portfolio_name: string;
  entry_date: string;
  as_of_date: string;
  period_start_date: string;
  quantity: number;
  average_buy_price: number | null;
  first_buy_price: number | null;
  from_price: number | null;
  from_price_date: string | null;
  as_of_price: number | null;
  as_of_price_date: string | null;
  market_value: number | null;
  /** Position ₹ value on period-start (ledger qty × that day's close); set when From is chosen. */
  market_value_from?: number | null;
  cost_basis_value: number | null;
  unrealized_pnl: number | null;
  unrealized_pnl_pct: number | null;
  stock_return_pct: number | null;
  portfolio_return_pct: number | null;
  excess_vs_portfolio_pp: number | null;
  bse_return_pct: number | null;
  excess_vs_bse_pp: number | null;
  holding_days: number;
  period_days: number;
  position_weight_pct: number | null;
  underwater: boolean;
  days_below_first_buy: number | null;
  sector: string | null;
  industry: string | null;
  /** Model!Mcap in ₹ Cr when the name is on the Client Portfolio Model sheet. */
  mcap: number | null;
  benchmarks: HoldingBenchmark[];
  data_quality_status: string;
  notes: string[];
};

export type LiveQuoteRefresh = {
  requested: number;
  fetched: number;
  upserted: number;
  missing_symbol: number;
  failed: number;
  as_of_date: string;
  notes: string[];
  source: string;
  prefer_bse: boolean;
  tickers?: string[];
};

export type OpenHoldings = {
  as_of_date: string;
  from_date: string | null;
  open_count: number;
  equity_market_value: number | null;
  equity_market_value_from: number | null;
  reconstructed_equity_market_value?: number | null;
  reconstructed_equity_market_value_from?: number | null;
  portfolio_value_source?: string | null;
  portfolio_value_from_source?: string | null;
  portfolio_value_observation_date?: string | null;
  portfolio_value_from_observation_date?: string | null;
  portfolio_value_check_delta?: number | null;
  portfolio_value_from_check_delta?: number | null;
  portfolio_return_pct: number | null;
  mean_excess_vs_primary_pp: number | null;
  mean_excess_vs_portfolio_pp: number | null;
  primary_benchmark_code: string;
  benchmark_codes: string[];
  holdings: OpenHolding[];
  live_refresh: LiveQuoteRefresh | null;
};

export type IndustryCompare = {
  security_id: string;
  industry: string | null;
  peer_count: number;
  used_count: number;
  total_return_pct: number | null;
  peers: {
    security_id: string;
    portfolio_name: string;
    total_return_pct: number | null;
    data_status: string;
  }[];
  notes: string[];
};

export type YahooSearchHit = {
  symbol: string;
  name: string;
  exchange: string;
  yahoo_ticker: string;
};

export type BlockDeal = {
  deal_date: string | null;
  bse_code: string;
  scrip_name: string;
  client_name: string;
  deal_type: string;
  quantity: number;
  price: number;
  value: number;
  is_arbitrage: boolean;
  portfolio_name: string | null;
  in_portfolio: boolean;
  is_open: boolean;
  market_cap_cr: number | null;
};

export type TodayBlockDeals = {
  as_of_date: string;
  fetched_at: string;
  deal_count: number;
  arbitrage_deal_count: number;
  non_arbitrage_deal_count: number;
  available_dates: string[];
  portfolio_dates: string[];
  deals: BlockDeal[];
};


export type CorporateDisclosure = {
  kind: "sast" | "insider" | string;
  disclosure_date: string | null;
  bse_code: string;
  company_name: string;
  person_name: string;
  category: string;
  transaction_type: string;
  quantity: number | null;
  value: number | null;
  pct_pre: number | null;
  pct_post: number | null;
  mode: string;
  regulation: string;
  isin: string | null;
  market_cap_cr: number | null;
  portfolio_name: string | null;
  in_portfolio: boolean;
  is_open: boolean;
  is_arbitrage: boolean;
};

export type TodayCorporateDisclosures = {
  kind: string;
  as_of_date: string;
  fetched_at: string;
  row_count: number;
  available_dates: string[];
  portfolio_dates: string[];
  rows: CorporateDisclosure[];
};


export type CompareSeries = {
  episode_id: number;
  security_id: string;
  start_date: string;
  end_date: string;
  points: {
    trade_date: string;
    stock: number | null;
    bse_smallcap: number | null;
    portfolio: number | null;
    industry_ew: number | null;
    peer: number | null;
    peers?: Record<string, number | null>;
  }[];
  industry_return_pct: number | null;
  peer_return_pct: number | null;
  peer_ticker: string | null;
  peer_series?: { ticker: string; total_return_pct: number | null }[];
  notes: string[];
};

export type UploadIssue = {
  severity: string;
  code: string;
  message: string;
  security_id: string | null;
  source_key: string | null;
  event_date: string | null;
};

export type UploadBatch = {
  batch_id: number;
  kind: string;
  status: string;
  source_file: string;
  source_checksum: string;
  issues: UploadIssue[];
  error_count: number;
  warning_count: number;
  review_count: number;
  row_counts: Record<string, number>;
  episode_summary: Record<string, number> | null;
  can_commit: boolean;
  notes: string | null;
};

export type UploadKind = "transactions" | "security_master" | "portfolio_snapshots";

export type StagedImportIssue = {
  severity: string;
  code: string;
  message: string;
  context?: Record<string, unknown> | null;
};

export type StagedImportRun = {
  import_run_id: string;
  category: string;
  checksum_sha256: string;
  status: string;
  original_filename: string;
  byte_size: number;
  row_counts: Record<string, number> | null;
  validation_summary: {
    error_count?: number;
    warning_count?: number;
    applied?: boolean;
    episode_summary?: Record<string, number>;
  } | null;
  change_request_id: string | null;
  applied_at: string | null;
  issues: StagedImportIssue[];
  deduplicated?: boolean;
};

export type DailyEditCategory =
  | "client_portfolio"
  | "charts"
  | "sca_llp"
  | "pivot_points";

export type DailyEditCategoryStatus = {
  category: DailyEditCategory;
  reimport_supported: boolean;
  uploaded: boolean;
  filename: string | null;
  checksum_sha256: string | null;
  uploaded_at: string | null;
  on_disk: boolean;
  local_path: string | null;
  local_mtime?: string | null;
};

export type DailyEditStatus = {
  daily_edit_dir: string;
  cloud_storage: boolean;
  categories: Record<DailyEditCategory, DailyEditCategoryStatus>;
};

export type DailyEditReimportResult = {
  category: DailyEditCategory;
  workbook: string;
  dry_run: boolean;
  added?: string[] | number[];
  removed?: string[] | number[];
  metadata_updated?: string[];
  qty_updated?: string[];
  updated?: number[];
  portfolio_symbols?: number;
  bank_balance?: number;
};

export type DailyEditUploadResult = {
  category: DailyEditCategory;
  filename: string;
  checksum_sha256: string;
  byte_size: number;
  local_path: string;
  deduplicated: boolean;
  applied?: DailyEditReimportResult | null;
  pending?: DailyEditReimportResult | null;
};

export type HealthResponse = {
  status: string;
  approval_workflow?: boolean;
};

export type BhavRun = {
  run_id: number;
  trade_date: string | null;
  status: string;
  source_filename: string;
  source_checksum: string;
  row_count_all: number;
  row_count_eq: number;
  validation_report: {
    ok?: boolean;
    errors?: string[];
    warnings?: string[];
    row_count_eq?: number;
    row_count_all?: number;
  };
  reconcile_report: {
    ok?: boolean;
    errors?: string[];
    warnings?: string[];
    checks?: Record<string, number>;
  };
  error_message: string | null;
};

export type FetchNseBhavResult = {
  skipped: boolean;
  trade_date: string | null;
  message: string;
  run_id: number | null;
  status: string | null;
  row_count_all: number | null;
  row_count_eq: number | null;
};

export type PivotLevel = {
  symbol: string;
  series: string;
  as_of: string;
  prior_date: string | null;
  prior_high: number | null;
  prior_low: number | null;
  prior_close: number | null;
  last_close: number | null;
  pp: number | null;
  r1: number | null;
  r2: number | null;
  r3: number | null;
  r4: number | null;
  s1: number | null;
  s2: number | null;
  s3: number | null;
  s4: number | null;
  s4_03: number | null;
  s3_03: number | null;
  s2_03: number | null;
  s1_03: number | null;
  r1_03: number | null;
  r2_03: number | null;
  r3_03: number | null;
  r4_03: number | null;
  missing: boolean;
  dist_to_pp_pct: number | null;
};

export type PivotBar = {
  trade_date: string;
  symbol: string;
  series: string;
  isin: string | null;
  instrument_name: string | null;
  open: number;
  high: number;
  low: number;
  close: number;
  prev_close: number | null;
  volume: number;
  turnover: number | null;
  pivot?: PivotLevel | null;
  portfolio_flag?: string | null;
  prev_day_volume?: number | null;
  vol_exp?: number | null;
  vol_15min?: number | null;
  top50?: number | null;
  band_51_300?: number | null;
};

export type PivotDashboard = {
  as_of: string | null;
  available_dates: string[];
  session_dates: string[];
  last_run: {
    run_id: number;
    trade_date: string | null;
    status: string;
    source_filename: string;
    row_count_all: number;
    row_count_eq: number;
    validation_report: BhavRun["validation_report"];
    reconcile_report: BhavRun["reconcile_report"];
    committed_at: string | null;
  } | null;
  daily: PivotBar[];
  last20: PivotBar[];
  ranks: {
    symbol: string;
    avg_volume: number;
    sum_turnover: number;
    rank: number;
    avg_volume_plus_10pct: number;
  }[];
  portfolio: {
    symbol: string;
    dummy: boolean;
    portfolio_a: boolean;
    uptrend: boolean;
    support_note: string | null;
    buy_note: string | null;
    sma_50: string | null;
    sma_100: string | null;
    sma_200: string | null;
    notes: string | null;
    pivot: PivotLevel | null;
  }[];
  holding_symbols: string[];
  gainers: {
    symbol: string;
    series: string;
    close: number;
    prev_close: number | null;
    pct_change: number | null;
    volume: number;
    turnover: number | null;
  }[];
};

export type ChartsRangeRow = {
  name: string;
  symbol: string;
  section: "holdings" | "fno";
  excel_row: number;
  series: string;
  high: number | null;
  low: number | null;
  difference: number | null;
  trg_13: number | null;
  trg_21: number | null;
  trg_34: number | null;
  trg_55: number | null;
  trg_89: number | null;
  trg_144: number | null;
  close: number | null;
  prev_close: number | null;
  pct_from_lows: number | null;
  corr_10: number | null;
  corr_20: number | null;
  below_trg_89: boolean;
  below_low?: boolean;
  above_high?: boolean;
  bhav_close?: number | null;
  weekly_close: number | null;
  support_resistance: string | null;
  weekly_close_date: string | null;
  missing_bhav: boolean;
};

export type ChartsDashboard = {
  as_of: string | null;
  available_dates: string[];
  source_file: string | null;
  excel_mtime: string | null;
  rows: ChartsRangeRow[];
  missing_symbols: string[];
  error: string | null;
  approval_workflow?: boolean;
};

export type ClientPortfolioHolding = {
  symbol: string;
  nse_symbol?: string | null;
  qty: number;
  proposed_qty?: number | null;
  approved_qty?: number | null;
  change_status?: string | null;
  change_request_id?: string | null;
  row_version?: number | null;
  stocks_qty?: number | null;
  qty_mismatch: boolean;
  excel_price?: number | null;
  excel_value?: number | null;
  excel_percent?: number | null;
  index_label?: string | null;
  mcap_factor?: number | null;
  mcap?: number | null;
  as_of_label?: string | null;
  firm_pct?: number | null;
  target_value?: number | null;
  portfolio_flag?: string | null;
  /** Quantity!H — static; never overwritten by bhav */
  ramprasath_qty?: number | null;
  /** Quantity!G = Total Quantity − Ramprasath */
  ex_ramprasath_qty?: number | null;
  /** Quantity!I = Ramprasath qty × as-of price */
  blocked_value?: number | null;
  price?: number | null;
  value?: number | null;
  percent?: number | null;
  series?: string | null;
  close?: number | null;
  bhav_value?: number | null;
  be_only: boolean;
  missing_bhav: boolean;
  pivot?: PivotLevel | null;
  vol_exp?: number | null;
  vol_15min?: number | null;
  top50?: number | null;
  band_51_300?: number | null;
};

export type ClientPortfolioYearlyRow = {
  year: number;
  start: number | null;
  end: number | null;
  return_pct: number | null;
  cum_pct: number | null;
};

export type ClientPortfolioYearlySeries = {
  name: string;
  rows: ClientPortfolioYearlyRow[];
};

export type ClientPortfolioDashboard = {
  as_of: string | null;
  available_dates: string[];
  source_file: string | null;
  excel_mtime: string | null;
  excel_total_value: number | null;
  bhav_revalued_total: number | null;
  total_value?: number | null;
  bank_balance?: number | null;
  portfolio_total?: number | null;
  view?: "official" | "mine" | "proposal";
  approval_workflow?: boolean;
  holdings: ClientPortfolioHolding[];
  yearly?: ClientPortfolioYearlySeries[];
  missing_symbols: string[];
  model_symbols: string[];
  last_run?: {
    run_id: number;
    trade_date: string | null;
    status: string;
    source_filename: string;
  } | null;
  error: string | null;
  formulas?: Record<string, string>;
};

export type PortfolioView = "official" | "mine";

export type ChangeRequestSummary = {
  pending_submitted: number;
  my_draft: number;
};

export type ChangeRequestOperation = {
  change_operation_id: string;
  operation_order: number;
  entity_kind: string;
  entity_id: string | null;
  operation_type: string;
  base_row_version: number | null;
  before_state: Record<string, unknown> | null;
  after_state: Record<string, unknown> | null;
};

export type ChangeRequest = {
  change_request_id: string;
  title: string;
  reason: string | null;
  domain: string;
  status: string;
  proposer: { user_id: number; display_name: string };
  review_note: string | null;
  conflict_explanation: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  operations: ChangeRequestOperation[];
};

export type MasterKind = "security" | "transactions" | "sell_since";

export type MasterWorkbook = {
  kind: MasterKind;
  label: string;
  path: string;
  exists: boolean;
  default_sheet: string;
  mtime: string | null;
  size_bytes: number | null;
  raw_sync_path: string | null;
};

export type MasterPreview = {
  kind: MasterKind;
  path: string;
  sheet: string;
  sheets: string[];
  columns: string[];
  rows: Record<string, string | number | null>[];
  offset: number;
  limit: number;
  total_rows: number;
  matched_rows: number;
};

export type ProposedMasterEdit = {
  action: string;
  kind: MasterKind;
  line_number: number;
  raw_line: string;
  fields: Record<string, unknown>;
  summary: string;
  warnings: string[];
};

export type MasterParseResult = {
  edits: ProposedMasterEdit[];
  errors: string[];
  can_apply: boolean;
};

export type MasterApplyResult = {
  applied: number;
  backups: string[];
  written_paths: string[];
  synced_raw: string[];
  import_notes: string[];
  errors: string[];
  episode_count: number | null;
};

export type OnedriveRefreshResult = {
  ok: boolean;
  error: string | null;
  sync: {
    copied: string[];
    snapshot_count: number;
    research_dir: string | null;
    notes: string[];
  };
  reimport: {
    securities_inserted: number;
    equity_txns_inserted: number;
    liquid_txns_inserted: number;
    episodes: number;
    decision_events: number;
    snapshots_inserted: number;
    snapshots_unresolved: number;
    validation_errors: number;
    notes: string[];
  } | null;
  market_data: {
    source_dir: string;
    used_seed_fallback: boolean;
    missing_files: string[];
    prices_inserted: number;
    prices_skipped: number;
    prices_unresolved: number;
    prices_invalid: number;
    dividends_inserted: number;
    dividends_skipped: number;
    dividends_unresolved: number;
    dividends_invalid: number;
    benchmarks_inserted: number;
    benchmarks_skipped: number;
    benchmarks_invalid: number;
    successors_inserted: number;
    successors_skipped: number;
    successors_invalid: number;
    notes: string[];
  } | null;
  analysis: {
    ownership_ok: number;
    ownership_insufficient: number;
    post_exit_ok: number;
    post_exit_insufficient: number;
    cash_flow_rows: number;
  } | null;
  notes?: string[];
};

export type Watchlist = {
  watchlist_id: number;
  name: string;
  description: string | null;
  is_default: boolean;
  member_count: number;
  created_at: string;
  updated_at: string;
};

export type WatchlistMember = {
  member_id: number;
  watchlist_id: number;
  security_id: string | null;
  display_name: string;
  nse_symbol: string | null;
  bse_code: string | null;
  isin: string | null;
  notes: string | null;
  resolution_status: string;
  resolution_source: string | null;
  resolution_note: string | null;
  resolved_at: string | null;
  resolution_stale: boolean;
  sector: string | null;
  industry: string | null;
  in_portfolio: boolean;
  research_status: "researched" | "backlog" | "unlinked";
  added_at: string;
};

export type WatchlistSearchHit = {
  source: string;
  security_id: string | null;
  portfolio_name: string;
  nse_symbol: string | null;
  bse_code: string | null;
  isin: string | null;
  sector: string | null;
  industry: string | null;
  yahoo_ticker?: string | null;
};

export type ResolveWatchlistResult = {
  resolved: number;
  failed: number;
  skipped: number;
};

export type MetricDefinition = {
  key: string;
  label: string;
  group: string;
  format: string;
  description: string;
};

export type WatchlistScreenRow = {
  member_id: number;
  display_name: string;
  nse_symbol: string | null;
  bse_code: string | null;
  security_id: string | null;
  sector: string | null;
  industry: string | null;
  resolution_status: string;
  fiscal_year: number | null;
  fiscal_quarter: string | null;
  period_end_date: string | null;
  retrieved_at: string | null;
  has_fundamentals: boolean;
  fundamentals_stale: boolean;
  metrics: Record<string, number | null>;
};

export type WatchlistScreen = {
  watchlist_id: number;
  columns: string[];
  sort: string | null;
  row_count: number;
  rows: WatchlistScreenRow[];
};

export type WatchlistAlert = {
  alert_id: number;
  watchlist_id: number;
  member_id: number | null;
  kind: string;
  disclosure_date: string;
  bse_code: string;
  company_name: string;
  person_name: string;
  category: string;
  transaction_type: string;
  quantity: number | null;
  value: number | null;
  pct_pre: number | null;
  pct_post: number | null;
  mode: string;
  regulation: string;
  market_cap_cr: number | null;
  fetched_at: string;
  acknowledged: boolean;
  acknowledged_at: string | null;
  created_at: string;
};

export type WatchlistAlertsSummary = {
  unacknowledged: number;
};

export type AlertPollResult = {
  inserted: number;
  skipped: number;
  matched: number;
};

export type RefreshStats = {
  resolved: number;
  failed: number;
  skipped: number;
};

export type FundamentalsRefreshStats = {
  csv_inserted: number;
  csv_updated: number;
  csv_skipped: number;
  csv_invalid: number;
  snapshots_written: number;
  identifiers_processed: number;
};

export type AlertsRefreshStats = {
  inserted: number;
  skipped: number;
  matched: number;
};

export type WatchlistRefreshResult = {
  watchlist_id: number;
  watchlist_name: string;
  resolution: RefreshStats;
  fundamentals: FundamentalsRefreshStats | null;
  alerts: AlertsRefreshStats;
  duration_ms: number;
};


export type WatchlistSettings = {
  fundamentals_provider: string;
  available_providers: string[];
};

export type WatchlistHealthRow = {
  watchlist_id: number;
  name: string;
  member_count: number;
  resolved_count: number;
  unresolved_count: number;
  stale_resolution_count: number;
  with_fundamentals_count: number;
  missing_fundamentals_count: number;
  stale_fundamentals_count: number;
  unacknowledged_alerts: number;
  refresh_locked: boolean;
};

export type WatchlistsHealth = {
  fundamentals_provider: string;
  watchlist_count: number;
  total_members: number;
  total_unresolved: number;
  total_stale_resolution: number;
  total_missing_fundamentals: number;
  total_stale_fundamentals: number;
  total_unacknowledged_alerts: number;
  any_refresh_locked: boolean;
  watchlists: WatchlistHealthRow[];
};


export const api = {
  getHealth: () => request<HealthResponse>("/health"),
  getMe: () => request<MeResponse>("/auth/me"),
  login: (email: string, password: string) =>
    request<{ user: AuthUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ status: string }>("/auth/logout", { method: "POST" }),

  getSummary: () => request<DashboardSummary>("/dashboard/summary"),
  getExitInsights: () => request<ExitInsightRow[]>("/dashboard/exit-insights"),
  listEpisodes: () => request<EpisodePerformance[]>("/episodes/performance"),
  getEpisode: (id: number) => request<EpisodePerformance>(`/episodes/performance/${id}`),
  getPostExit: (id: number) => request<PostExitPerformance>(`/episodes/post-exit/${id}`),
  getContinuousLossStrategy: () =>
    request<ContinuousLossStrategy>("/backtests/one-year-continuous-loss"),
  getOpenHoldings: (asOf?: string | null, fromDate?: string | null) => {
    const params = new URLSearchParams();
    if (asOf) params.set("as_of", asOf);
    if (fromDate) params.set("from_date", fromDate);
    params.set("refresh_live", "false");
    const query = params.toString();
    return request<OpenHoldings>(`/holdings/open?${query}`);
  },
  getIndustryCompare: (id: number, asOf?: string, fromDate?: string | null) => {
    const params = new URLSearchParams();
    if (asOf) params.set("as_of", asOf);
    if (fromDate) params.set("from_date", fromDate);
    const query = params.toString();
    return request<IndustryCompare>(
      `/holdings/open/${id}/industry-compare${query ? `?${query}` : ""}`,
    );
  },
  getCompareSeries: (
    id: number,
    asOf?: string,
    fromDate?: string | null,
    peerTickers?: string[] | null,
  ) => {
    const params = new URLSearchParams();
    if (asOf) params.set("as_of", asOf);
    if (fromDate) params.set("from_date", fromDate);
    for (const ticker of peerTickers ?? []) {
      if (ticker.trim()) params.append("peer_tickers", ticker.trim());
    }
    const query = params.toString();
    return request<CompareSeries>(
      `/holdings/open/${id}/compare-series${query ? `?${query}` : ""}`,
    );
  },
  searchYahoo: (q: string) =>
    request<YahooSearchHit[]>(`/market-data/yahoo/search?q=${encodeURIComponent(q)}`),
  getTodayBlockDeals: (date?: string | null, month?: string | null) => {
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    if (month) params.set("month", month);
    const query = params.toString();
    return request<TodayBlockDeals>(
      `/market-data/block-deals/today${query ? `?${query}` : ""}`,
    );
  },
  getTodayBulkDeals: (date?: string | null, month?: string | null) => {
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    if (month) params.set("month", month);
    const query = params.toString();
    return request<TodayBlockDeals>(
      `/market-data/bulk-deals/today${query ? `?${query}` : ""}`,
    );
  },
  getTodaySastDisclosures: (date?: string | null, month?: string | null) => {
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    if (month) params.set("month", month);
    const query = params.toString();
    return request<TodayCorporateDisclosures>(
      `/market-data/sast/today${query ? `?${query}` : ""}`,
    );
  },
  getTodayInsiderTrading: (
    date?: string | null,
    month?: string | null,
    refresh?: boolean,
  ) => {
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    if (month) params.set("month", month);
    if (refresh) params.set("refresh", "true");
    const query = params.toString();
    return request<TodayCorporateDisclosures>(
      `/market-data/insider-trading/today${query ? `?${query}` : ""}`,
    );
  },
  uploadExcel: async (kind: UploadKind, file: File) => {
    const body = new FormData();
    body.append("kind", kind);
    body.append("file", file);
    const response = await fetch(`${API_BASE}/imports/upload`, {
      method: "POST",
      body,
      credentials: "include",
      cache: "no-store",
    });
    if (!response.ok) {
      const text = await response.text();
      throw new ApiError(text || response.statusText, response.status);
    }
    return response.json() as Promise<UploadBatch>;
  },
  validateUpload: (batchId: number) =>
    request<UploadBatch>(`/imports/${batchId}/validate`, { method: "POST" }),
  commitUpload: (batchId: number) =>
    request<UploadBatch>(`/imports/${batchId}/commit`, { method: "POST" }),
  refreshFromOnedrive: () =>
    request<OnedriveRefreshResult>("/imports/refresh-from-onedrive", { method: "POST" }),
  uploadStagedImport: async (category: UploadKind, file: File) => {
    const body = new FormData();
    body.append("category", category);
    body.append("file", file);
    const response = await fetch(`${API_BASE}/imports/staged`, {
      method: "POST",
      body,
      credentials: "include",
      cache: "no-store",
    });
    if (!response.ok) {
      const text = await response.text();
      throw new ApiError(text || response.statusText, response.status);
    }
    return response.json() as Promise<StagedImportRun>;
  },
  getStagedImport: (importRunId: string) =>
    request<StagedImportRun>(`/imports/staged/${importRunId}`),
  applyStagedImport: (importRunId: string) =>
    request<StagedImportRun>(`/imports/staged/${importRunId}/apply`, { method: "POST" }),
  getDailyEditStatus: () => request<DailyEditStatus>("/daily-edit/status"),
  uploadDailyEdit: async (category: DailyEditCategory, file: File) => {
    const body = new FormData();
    body.append("category", category);
    body.append("file", file);
    const response = await fetch(`${API_BASE}/daily-edit/upload`, {
      method: "POST",
      body,
      credentials: "include",
      cache: "no-store",
    });
    if (!response.ok) {
      const text = await response.text();
      throw new ApiError(text || response.statusText, response.status);
    }
    return response.json() as Promise<DailyEditUploadResult>;
  },
  reimportDailyEdit: async (
    category: DailyEditCategory,
    opts: { dryRun?: boolean; updateQty?: boolean; authoritative?: boolean } = {},
  ) => {
    const body = new FormData();
    body.append("category", category);
    body.append("dry_run", opts.dryRun === false ? "false" : "true");
    body.append("update_qty", opts.updateQty ? "true" : "false");
    body.append("authoritative", opts.authoritative ? "true" : "false");
    const response = await fetch(`${API_BASE}/daily-edit/reimport`, {
      method: "POST",
      body,
      credentials: "include",
      cache: "no-store",
    });
    if (!response.ok) {
      const text = await response.text();
      throw new ApiError(text || response.statusText, response.status);
    }
    return response.json() as Promise<DailyEditReimportResult>;
  },
  listMasters: () => request<MasterWorkbook[]>("/masters"),
  getMasterPreview: (
    kind: MasterKind,
    opts?: { sheet?: string; offset?: number; limit?: number; q?: string },
  ) => {
    const params = new URLSearchParams();
    if (opts?.sheet) params.set("sheet", opts.sheet);
    if (opts?.offset != null) params.set("offset", String(opts.offset));
    if (opts?.limit != null) params.set("limit", String(opts.limit));
    if (opts?.q) params.set("q", opts.q);
    const query = params.toString();
    return request<MasterPreview>(`/masters/${kind}/preview${query ? `?${query}` : ""}`);
  },
  masterDownloadUrl: (kind: MasterKind) =>
    `${API_BASE}/masters/${kind}/download`,
  parseMasterPrompt: (prompt: string, kind?: MasterKind | null) =>
    request<MasterParseResult>("/masters/parse", {
      method: "POST",
      body: JSON.stringify({ prompt, kind: kind ?? null }),
    }),
  applyMasterEdits: (edits: ProposedMasterEdit[], reimport = true) =>
    request<MasterApplyResult>("/masters/apply", {
      method: "POST",
      body: JSON.stringify({ edits, reimport }),
    }),
  runAnalysis: () =>
    request<AnalysisRunResult>("/episodes/analyze", { method: "POST" }),
  listWatchlists: () => request<Watchlist[]>("/watchlists"),
  createWatchlist: (body: {
    name: string;
    description?: string | null;
    make_default?: boolean;
  }) =>
    request<Watchlist>("/watchlists", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateWatchlist: (
    watchlistId: number,
    body: {
      name?: string;
      description?: string | null;
      make_default?: boolean;
    },
  ) =>
    request<Watchlist>(`/watchlists/${watchlistId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteWatchlist: (watchlistId: number) =>
    request<void>(`/watchlists/${watchlistId}?confirm=true`, { method: "DELETE" }),
  searchWatchlistSecurities: (q: string, limit = 20, yahoo = false, bse = false) =>
    request<WatchlistSearchHit[]>(
      `/watchlists/search?q=${encodeURIComponent(q)}&limit=${limit}&yahoo=${yahoo ? "true" : "false"}&bse=${bse ? "true" : "false"}`,
    ),
  listWatchlistMembers: (watchlistId: number) =>
    request<WatchlistMember[]>(`/watchlists/${watchlistId}/members`),
  addWatchlistMember: (
    watchlistId: number,
    body: {
      portfolio_name?: string;
      security_id?: string;
      nse_symbol?: string;
      bse_code?: string;
      display_name?: string;
      notes?: string;
    },
  ) =>
    request<WatchlistMember>(`/watchlists/${watchlistId}/members`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  addWatchlistMembersBulk: (watchlistId: number, text: string) =>
    request<{ added: number; skipped: number; pending: number }>(
      `/watchlists/${watchlistId}/members/bulk`,
      { method: "POST", body: JSON.stringify({ text }) },
    ),
  updateWatchlistMember: (
    watchlistId: number,
    memberId: number,
    body: {
      display_name?: string;
      nse_symbol?: string;
      bse_code?: string;
      notes?: string;
    },
  ) =>
    request<WatchlistMember>(`/watchlists/${watchlistId}/members/${memberId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  resolveWatchlistMember: (watchlistId: number, memberId: number) =>
    request<WatchlistMember>(
      `/watchlists/${watchlistId}/members/${memberId}/resolve`,
      { method: "POST" },
    ),
  resolveWatchlist: (watchlistId: number) =>
    request<ResolveWatchlistResult>(`/watchlists/${watchlistId}/resolve`, {
      method: "POST",
    }),
  removeWatchlistMember: (watchlistId: number, memberId: number) =>
    request<void>(`/watchlists/${watchlistId}/members/${memberId}`, {
      method: "DELETE",
    }),
  listWatchlistMetricCatalog: () =>
    request<MetricDefinition[]>("/watchlists/metrics/catalog"),
  getWatchlistScreen: (
    watchlistId: number,
    params?: { columns?: string; sort?: string },
  ) => {
    const query = new URLSearchParams();
    if (params?.columns) query.set("columns", params.columns);
    if (params?.sort) query.set("sort", params.sort);
    const suffix = query.toString();
    return request<WatchlistScreen>(
      `/watchlists/${watchlistId}/screen${suffix ? `?${suffix}` : ""}`,
    );
  },
  exportWatchlistScreenCsv: async (
    watchlistId: number,
    params?: { columns?: string; sort?: string },
  ) => {
    const query = new URLSearchParams({ export: "csv" });
    if (params?.columns) query.set("columns", params.columns);
    if (params?.sort) query.set("sort", params.sort);
    const response = await fetch(
      `${API_BASE}/watchlists/${watchlistId}/screen?${query.toString()}`,
      { credentials: "include" },
    );
    if (!response.ok) {
      throw new Error(`Export failed (${response.status})`);
    }
    return response.blob();
  },
  getWatchlistAlertsSummary: () =>
    request<WatchlistAlertsSummary>("/watchlists/alerts/summary"),
  listWatchlistAlerts: (
    watchlistId: number,
    params?: { unacknowledgedOnly?: boolean; refresh?: boolean },
  ) => {
    const query = new URLSearchParams();
    if (params?.unacknowledgedOnly) query.set("unacknowledged_only", "true");
    if (params?.refresh) query.set("refresh", "true");
    const suffix = query.toString();
    return request<WatchlistAlert[]>(
      `/watchlists/${watchlistId}/alerts${suffix ? `?${suffix}` : ""}`,
    );
  },
  pollWatchlistAlerts: (watchlistId: number) =>
    request<AlertPollResult>(`/watchlists/${watchlistId}/alerts/poll`, {
      method: "POST",
    }),
  acknowledgeWatchlistAlert: (watchlistId: number, alertId: number) =>
    request<WatchlistAlert>(
      `/watchlists/${watchlistId}/alerts/${alertId}/acknowledge`,
      { method: "POST" },
    ),
  refreshWatchlist: (watchlistId: number, includeFundamentals = true) =>
    request<WatchlistRefreshResult>(
      `/watchlists/${watchlistId}/refresh?include_fundamentals=${includeFundamentals ? "true" : "false"}`,
      { method: "POST" },
    ),
  getWatchlistSettings: () => request<WatchlistSettings>("/watchlists/settings"),
  getWatchlistsHealth: () => request<WatchlistsHealth>("/watchlists/health"),
  getWatchlistHealth: (watchlistId: number) =>
    request<WatchlistHealthRow>(`/watchlists/${watchlistId}/health`),
  exportWatchlistJson: async (watchlistId: number) => {
    const response = await fetch(
      `${API_BASE}/watchlists/${watchlistId}/export?format=json`,
      { credentials: "include" },
    );
    if (!response.ok) throw new Error(`Export failed (${response.status})`);
    return response.blob();
  },

  getPivotDashboard: (asOf?: string | null, opts?: { scope?: string; symbols?: string[] }) => {
    const params = new URLSearchParams();
    if (asOf) params.set("as_of", asOf);
    params.set("scope", opts?.scope ?? "portfolio");
    if (opts?.symbols?.length) params.set("symbols", opts.symbols.join(","));
    const query = params.toString();
    return request<PivotDashboard>(`/strategy/pivot/dashboard${query ? `?${query}` : ""}`);
  },
  addChartRow: (symbol: string) =>
    request<{ excel_row: number; symbol: string; name: string }>("/strategy/charts/rows", {
      method: "POST",
      body: JSON.stringify({ symbol }),
    }),
  deleteChartRow: (excelRow: number) =>
    request<{ excel_row: number }>(`/strategy/charts/rows/${excelRow}`, { method: "DELETE" }),
  getChartsDashboard: (asOf?: string | null) => {
    const params = new URLSearchParams();
    if (asOf) params.set("as_of", asOf);
    const query = params.toString();
    return request<ChartsDashboard>(`/strategy/charts/dashboard${query ? `?${query}` : ""}`);
  },
  patchChartsLevels: (body: {
    excel_row: number;
    high?: number | null;
    low?: number | null;
    close?: number | null;
  }) =>
    request<{
      excel_row: number;
      high: number | null;
      low: number | null;
      close: number | null;
    }>(`/strategy/charts/levels`, { method: "PATCH", body: JSON.stringify(body) }),
  patchChartsWeekly: (body: {
    excel_row: number;
    weekly_close: number | null;
    support_resistance: string | null;
    weekly_close_date: string | null;
  }) =>
    request<{
      excel_row: number;
      weekly_close: number | null;
      support_resistance: string | null;
      weekly_close_date: string | null;
    }>(`/strategy/charts/weekly`, { method: "PATCH", body: JSON.stringify(body) }),
  getClientPortfolioDashboard: (
    asOf?: string | null,
    book: "client" | "sca" = "client",
    view: PortfolioView = "official",
  ) => {
    const params = new URLSearchParams();
    if (asOf) params.set("as_of", asOf);
    if (book && book !== "client") params.set("book", book);
    if (view && view !== "official") params.set("view", view);
    const query = params.toString();
    return request<ClientPortfolioDashboard>(
      `/strategy/client-portfolio/dashboard${query ? `?${query}` : ""}`,
    );
  },
  patchClientPositionFields: (
    symbol: string,
    body: { index_label?: string | null; mcap_factor?: number | null },
  ) =>
    request<{
      symbol: string;
      index_label: string | null;
      mcap_factor: number | null;
      row_version: number;
    }>(`/strategy/client-portfolio/positions/${encodeURIComponent(symbol)}/fields`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  patchClientPositionQty: (symbol: string, qty: number, book: "client" | "sca" = "client") =>
    request<{
      symbol: string;
      qty: number;
      row_version: number;
      status: string;
    }>(`/strategy/client-portfolio/positions/${encodeURIComponent(symbol)}/qty?book=${book}`, {
      method: "PATCH",
      body: JSON.stringify({ qty }),
    }),
  submitClientPortfolioDraft: (symbol: string, book: "client" | "sca" = "client") =>
    request<{ change_request_id: string; status: string }>(
      `/strategy/client-portfolio/positions/${encodeURIComponent(symbol)}/submit?book=${book}`,
      { method: "POST" },
    ),
  getChangeRequestsSummary: () =>
    request<ChangeRequestSummary>("/change-requests/summary"),
  listChangeRequests: (status?: string, domain?: string) => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (domain) params.set("domain", domain);
    const query = params.toString();
    return request<ChangeRequest[]>(`/change-requests${query ? `?${query}` : ""}`);
  },
  approveChangeRequest: (id: string) =>
    request<ChangeRequest>(`/change-requests/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
  rejectChangeRequest: (id: string, reason: string) =>
    request<ChangeRequest>(`/change-requests/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  patchScaBankBalance: (amount: number) =>
    request<{ bank_balance: number }>(
      `/strategy/client-portfolio/bank-balance?book=sca`,
      { method: "PATCH", body: JSON.stringify({ amount }) },
    ),
  patchBseSmallcapYear: (body: { year: number; start?: number | null; end?: number | null }) =>
    request<{ year: number; start: number | null; end: number | null }>(
      `/strategy/client-portfolio/bse-smallcap-year`,
      { method: "PATCH", body: JSON.stringify(body) },
    ),
  fetchNseBhav: (tradeDate?: string | null) => {
    const params = new URLSearchParams();
    if (tradeDate) params.set("trade_date", tradeDate);
    const query = params.toString();
    return request<FetchNseBhavResult>(
      `/strategy/pivot/bhav/fetch-nse${query ? `?${query}` : ""}`,
      { method: "POST" },
    );
  },
  uploadBhav: async (file: File) => {
    const body = new FormData();
    body.append("file", file);
    const response = await fetch(`${API_BASE}/strategy/pivot/bhav/upload`, {
      method: "POST",
      body,
      credentials: "include",
      cache: "no-store",
    });
    if (!response.ok) {
      const text = await response.text();
      throw new ApiError(text || response.statusText, response.status);
    }
    return response.json() as Promise<BhavRun>;
  },
  validateBhav: (runId: number) =>
    request<BhavRun>(`/strategy/pivot/bhav/${runId}/validate`, { method: "POST" }),
  commitBhav: (runId: number) =>
    request<BhavRun>(`/strategy/pivot/bhav/${runId}/commit`, { method: "POST" }),
  addPivotFirm: (symbol: string) =>
    request<{ symbol: string; upserted: number }>("/strategy/pivot/portfolio/symbols", {
      method: "POST",
      body: JSON.stringify({ symbol: symbol.trim().toUpperCase() }),
    }),
  removePivotFirm: (symbol: string) =>
    request<{ deleted: string }>(
      `/strategy/pivot/portfolio/symbols/${encodeURIComponent(symbol.trim().toUpperCase())}`,
      { method: "DELETE" },
    ),
  searchPivotSymbols: (q: string, limit = 20) => {
    const params = new URLSearchParams({ q: q.trim().toUpperCase(), limit: String(limit) });
    return request<{ query: string; symbols: string[] }>(
      `/strategy/pivot/symbols/search?${params}`,
    );
  },

  getResearchStatus: () => request<ResearchIndexStatus>("/research/status"),
  listResearchFirms: () => request<ResearchFirm[]>("/research/firms"),
  indexResearch: () =>
    request<ResearchIndexResult>("/research/index", { method: "POST" }),
  uploadResearchNote: async (file: File, securityId?: string | null) => {
    const body = new FormData();
    body.append("file", file);
    if (securityId?.trim()) body.append("security_id", securityId.trim());
    const response = await fetch(`${API_BASE}/research/upload`, {
      method: "POST",
      body,
      credentials: "include",
      cache: "no-store",
    });
    if (!response.ok) {
      const text = await response.text();
      throw new ApiError(text || response.statusText, response.status);
    }
    return response.json() as Promise<{
      filename: string;
      action: string;
      document_count: number;
      page_count: number;
    }>;
  },
  searchResearch: (q: string, securityId?: string | null) => {
    const params = new URLSearchParams({ q });
    if (securityId) params.set("security_id", securityId);
    return request<ResearchSearchHit[]>(`/research/search?${params}`);
  },
  ensureResearchCompany: (body: { name: string; nse_symbol?: string | null; bse_code?: string | null }) =>
    request<{ security_id: string; display_name: string }>("/research/companies", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getResearchReturns: (fromDate?: string | null) => {
    const params = new URLSearchParams();
    if (fromDate) params.set("from_date", fromDate);
    const query = params.toString();
    return request<
      Array<{
        security_id: string;
        name: string;
        nse_symbol: string | null;
        bse_code: string | null;
        added_on: string | null;
        since_added_pct: number | null;
        last_12m_pct: number | null;
        since_selected_pct: number | null;
      }>
    >(`/research/returns${query ? `?${query}` : ""}`);
  },
  getResearchCompany: (securityId: string) =>
    request<ResearchCompanyOverview>(
      `/research/companies/${encodeURIComponent(securityId)}/overview`,
    ),
  recordResearchReview: (securityId: string, body: { decision: "unchanged" | "investigate"; note?: string }) =>
    request<{ review_id: number; decision: string }>(
      `/research/companies/${encodeURIComponent(securityId)}/reviews`,
      { method: "POST", body: JSON.stringify(body) },
    ),
  askResearch: (body: { question: string; security_id: string }) =>
    request<ResearchAnalystResult>("/research/ask", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listSavedBriefs: () =>
    request<
      Array<{
        cache_id: number;
        security_id: string | null;
        company: string;
        created_at: string | null;
        token_in: number | null;
        token_out: number | null;
        summary: string;
      }>
    >("/research/briefs"),
  getSavedBrief: (cacheId: number) =>
    request<ResearchAnalystResult>(`/research/briefs/${cacheId}`),
  previewResearchBrief: (body: { security_id?: string | null; query_name?: string | null }) =>
    request<{
      approx_tokens: number;
      sent_tokens: number;
      page_count: number;
      notes: string[];
      warn: boolean;
      output_cap: number;
      company: string;
    }>("/research/brief/preview", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  generateResearchBrief: (body: {
    security_id?: string | null;
    query_name?: string | null;
    extra_question?: string | null;
    force_refresh?: boolean;
  }) =>
    request<ResearchAnalystResult>("/research/brief", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listResearchGoals: (securityId?: string | null, opts?: { openOnly?: boolean }) => {
    const params = new URLSearchParams();
    if (securityId) params.set("security_id", securityId);
    if (opts?.openOnly) params.set("open_only", "true");
    const query = params.toString();
    return request<ResearchGoal[]>(`/research/goals${query ? `?${query}` : ""}`);
  },
  createResearchGoal: (body: {
    security_id: string;
    title: string;
    rationale?: string | null;
    priority?: number;
    source_cache_id?: number | null;
  }) =>
    request<ResearchGoal>("/research/goals", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateResearchGoal: (
    goalId: number,
    body: { title?: string; rationale?: string | null; priority?: number; status?: string },
  ) =>
    request<ResearchGoal>(`/research/goals/${goalId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  listInvestmentTheses: (securityId?: string | null, activeOnly = true) => {
    const params = new URLSearchParams();
    if (securityId) params.set("security_id", securityId);
    params.set("active_only", String(activeOnly));
    return request<InvestmentThesis[]>(`/intelligence/theses?${params}`);
  },
  approveInvestmentThesis: (thesisId: number) =>
    request<{ thesis_id: number; status: string }>(`/intelligence/theses/${thesisId}/approve`, {
      method: "POST",
    }),
  createInvestmentThesis: (body: {
    security_id: string;
    thesis_summary?: string | null;
    key_monitoring_variables?: string | null;
    key_risks?: string | null;
    bull_case?: string | null;
    base_case?: string | null;
    bear_case?: string | null;
    status?: string;
  }) =>
    request<InvestmentThesis>("/intelligence/theses", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getIntelligenceBrief: (lookbackDays = 7) =>
    request<IntelligenceBrief>(`/intelligence/brief?lookback_days=${lookbackDays}`),
  syncIntelligenceInsiderEvents: (days = 14) =>
    request<{ days: number; inserted: number; unchanged: number }>(
      `/intelligence/events/sync-insider?days=${days}`,
      { method: "POST" },
    ),
};
