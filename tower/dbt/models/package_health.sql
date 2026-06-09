-- dbt model: package_health
-- Tower Pipeline: Signal.repairs
-- Aggregates signals per package into health scores

{{ config(materialized='table') }}

WITH signal_agg AS (
    SELECT
        package_name,
        COUNT(*)                                             AS total_signals,
        SUM(CASE WHEN severity = 'critical' THEN 1 ELSE 0 END) AS critical_count,
        SUM(CASE WHEN severity = 'high'     THEN 1 ELSE 0 END) AS high_count,
        SUM(CASE WHEN severity = 'medium'   THEN 1 ELSE 0 END) AS medium_count,
        MAX(risk_score)                                      AS max_signal_score,
        AVG(risk_score)                                      AS avg_signal_score,
        MAX(crawled_at)                                      AS last_signal_at
    FROM {{ ref('scored_signals') }}
    GROUP BY package_name
),

package_meta AS (
    SELECT *
    FROM {{ source('tower_raw', 'npm_metadata') }}
),

combined AS (
    SELECT
        COALESCE(sa.package_name, pm.name)                  AS package_name,
        pm.version,
        pm.latest_version,
        pm.weekly_downloads,
        pm.maintainer_count,
        pm.days_since_update,
        COALESCE(sa.total_signals, 0)                       AS total_signals,
        COALESCE(sa.critical_count, 0)                      AS critical_signals,
        COALESCE(sa.high_count, 0)                          AS high_signals,
        COALESCE(sa.max_signal_score, 0)                    AS max_signal_score,

        -- Composite health score (0-100, higher = riskier)
        LEAST(100,
            COALESCE(sa.max_signal_score, 0) * 0.6
            + CASE WHEN pm.maintainer_count = 1 AND pm.weekly_downloads > 1000000 THEN 10 ELSE 0 END
            + CASE WHEN pm.days_since_update > 1095 THEN 15
                   WHEN pm.days_since_update > 365  THEN 8
                   ELSE 0 END
        )                                                   AS composite_risk_score,

        CASE
            WHEN COALESCE(sa.critical_count, 0) > 0 THEN 'critical'
            WHEN COALESCE(sa.high_count, 0) > 0     THEN 'high'
            WHEN COALESCE(sa.medium_count, 0) > 0   THEN 'medium'
            WHEN COALESCE(sa.total_signals, 0) > 0  THEN 'low'
            ELSE 'safe'
        END                                                 AS risk_level,

        sa.last_signal_at,
        CURRENT_TIMESTAMP                                   AS computed_at
    FROM package_meta pm
    LEFT JOIN signal_agg sa ON pm.name = sa.package_name
)

SELECT * FROM combined
ORDER BY composite_risk_score DESC
