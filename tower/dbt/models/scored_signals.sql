-- dbt model: scored_signals
-- Tower Pipeline: Signal.repairs
-- Transforms raw Nimble crawl events into scored risk signals

{{ config(materialized='table') }}

WITH raw AS (
    SELECT *
    FROM {{ source('tower_raw', 'nimble_events') }}
),

severity_map AS (
    SELECT
        'dmca'               AS signal_type, 'critical' AS severity, 85 AS base_score UNION ALL
    SELECT 'sandbox_disabled',  'critical', 85 UNION ALL
    SELECT 'billing_fraud',     'critical', 82 UNION ALL
    SELECT 'maintainer_transfer', 'critical', 80 UNION ALL
    SELECT 'sentiment',         'high',     60 UNION ALL
    SELECT 'source_map_leak',   'high',     58 UNION ALL
    SELECT 'ai_pollution',      'medium',   35 UNION ALL
    SELECT 'version_anomaly',   'medium',   30
),

enriched AS (
    SELECT
        r.id,
        r.signal_type,
        r.package_name,
        r.crawled_at,
        r.raw_snippet,
        r.source_url,
        COALESCE(sm.severity, 'low')    AS severity,
        COALESCE(sm.base_score, 10)     AS risk_score,
        CURRENT_TIMESTAMP               AS transformed_at
    FROM raw r
    LEFT JOIN severity_map sm ON r.signal_type = sm.signal_type
)

SELECT * FROM enriched
ORDER BY risk_score DESC, crawled_at DESC
