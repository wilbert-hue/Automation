/**
 * Utility functions for Filter Presets
 * Handles dynamic calculation of top regions and segments
 */

import type { ComparisonData, DataRecord, FilterState } from './types'

function getAllCountries(data: ComparisonData): Set<string> {
  const countries = new Set<string>()
  Object.values(data.dimensions.geographies.countries || {}).forEach((list) => {
    list.forEach((country) => countries.add(country))
  })
  return countries
}

function getRegions(data: ComparisonData): string[] {
  return data.dimensions.geographies.regions || []
}

function getLeafRecordsForSegmentType(
  data: ComparisonData,
  segmentType: string
): DataRecord[] {
  return data.data.value.geography_segment_matrix.filter(
    (record) => record.segment_type === segmentType && record.is_aggregated === false
  )
}

function sumGeographyValue(
  records: DataRecord[],
  geography: string,
  year: number
): number {
  return records
    .filter((record) => record.geography === geography)
    .reduce((sum, record) => sum + (record.time_series[year] || 0), 0)
}

function averageGeographyCagr(
  records: DataRecord[],
  geography: string
): number {
  const cagrs = records
    .filter((record) => record.geography === geography && record.cagr != null)
    .map((record) => record.cagr)

  if (cagrs.length === 0) return 0
  return cagrs.reduce((sum, cagr) => sum + cagr, 0) / cagrs.length
}

function rankGeographies(
  data: ComparisonData | null,
  year: number,
  topN: number,
  scope: 'region' | 'country',
  metric: 'value' | 'cagr'
): string[] {
  if (!data) return []

  const segmentType = getFirstSegmentType(data) || 'By Product Category'
  const records = getLeafRecordsForSegmentType(data, segmentType)
  const regions = new Set(getRegions(data))
  const countries = getAllCountries(data)

  const candidates =
    scope === 'region'
      ? getRegions(data)
      : Array.from(countries).filter((country) => !regions.has(country))

  return candidates
    .map((geography) => ({
      geography,
      score:
        metric === 'value'
          ? sumGeographyValue(records, geography, year)
          : averageGeographyCagr(records, geography),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topN)
    .map((entry) => entry.geography)
}

/**
 * Calculate top regions based on market value for a specific year
 */
export function getTopRegionsByMarketValue(
  data: ComparisonData | null,
  year: number = 2023,
  topN: number = 3
): string[] {
  return rankGeographies(data, year, topN, 'region', 'value')
}

/**
 * Get all first-level segments for a given segment type
 */
export function getFirstLevelSegments(
  data: ComparisonData | null,
  segmentType: string
): string[] {
  if (!data) return []

  const segmentDimension = data.dimensions.segments[segmentType]
  if (!segmentDimension) return []

  const hierarchy = segmentDimension.hierarchy || {}
  const allSegments = segmentDimension.items || []

  const allChildren = new Set(Object.values(hierarchy).flat())
  const firstLevelSegments: string[] = []

  Object.keys(hierarchy).forEach((parent) => {
    if (!allChildren.has(parent) && hierarchy[parent].length > 0) {
      firstLevelSegments.push(parent)
    }
  })

  allSegments.forEach((segment) => {
    if (!allChildren.has(segment) && !hierarchy[segment]) {
      firstLevelSegments.push(segment)
    }
  })

  return firstLevelSegments.sort()
}

/**
 * Get the first available segment type from the data
 */
export function getFirstSegmentType(data: ComparisonData | null): string | null {
  if (!data || !data.dimensions.segments) return null

  const segmentTypes = Object.keys(data.dimensions.segments)
  return segmentTypes.length > 0 ? segmentTypes[0] : null
}

/**
 * Calculate top regions based on CAGR
 */
export function getTopRegionsByCAGR(
  data: ComparisonData | null,
  topN: number = 2
): string[] {
  const baseYear = data?.metadata.base_year || 2023
  return rankGeographies(data, baseYear, topN, 'region', 'cagr')
}

/**
 * Calculate top countries based on CAGR
 */
export function getTopCountriesByCAGR(
  data: ComparisonData | null,
  topN: number = 5
): string[] {
  const baseYear = data?.metadata.base_year || 2023
  return rankGeographies(data, baseYear, topN, 'country', 'cagr')
}

/**
 * Create dynamic filter configuration for Top Market preset
 */
export function createTopMarketFilters(data: ComparisonData | null): Partial<FilterState> {
  const topRegions = getTopRegionsByMarketValue(data, 2023, 3)
  const firstSegmentType = getFirstSegmentType(data)
  const firstLevelSegments = firstSegmentType
    ? getFirstLevelSegments(data, firstSegmentType)
    : []

  return {
    viewMode: 'geography-mode',
    geographies: topRegions,
    segments: firstLevelSegments,
    segmentType: firstSegmentType || 'By Product Category',
    yearRange: [2023, 2027],
    dataType: 'value',
  }
}

/**
 * Create dynamic filter configuration for Growth Leaders preset
 */
export function createGrowthLeadersFilters(data: ComparisonData | null): Partial<FilterState> {
  if (!data) {
    return {
      viewMode: 'geography-mode',
      yearRange: [2025, 2031],
      dataType: 'value',
    }
  }

  const topRegions = getTopRegionsByCAGR(data, 2)
  const firstSegmentType = getFirstSegmentType(data)
  const firstLevelSegments = firstSegmentType
    ? getFirstLevelSegments(data, firstSegmentType)
    : []

  return {
    viewMode: 'geography-mode',
    geographies: topRegions,
    segments: firstLevelSegments,
    segmentType: firstSegmentType || 'By Product Category',
    yearRange: [2025, 2031],
    dataType: 'value',
  }
}

/**
 * Create dynamic filter configuration for Emerging Markets preset
 */
export function createEmergingMarketsFilters(data: ComparisonData | null): Partial<FilterState> {
  if (!data) {
    return {
      viewMode: 'geography-mode',
      yearRange: [2025, 2031],
      dataType: 'value',
    }
  }

  const topCountries = getTopCountriesByCAGR(data, 5)
  const firstSegmentType = getFirstSegmentType(data)
  const firstLevelSegments = firstSegmentType
    ? getFirstLevelSegments(data, firstSegmentType)
    : []

  return {
    viewMode: 'geography-mode',
    geographies: topCountries,
    segments: firstLevelSegments,
    segmentType: firstSegmentType || 'By Product Category',
    yearRange: [2025, 2031],
    dataType: 'value',
  }
}
