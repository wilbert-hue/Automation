const fs = require('fs');
const path = require('path');

const years = [2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];

const regions = {
  "North America": ["U.S.", "Canada"],
  "Europe": ["U.K.", "Germany", "Italy", "France", "Spain", "Russia", "Rest of Europe"],
  "Asia Pacific": ["China", "India", "Japan", "South Korea", "ASEAN", "Australia", "Rest of Asia Pacific"],
  "Latin America": ["Brazil", "Argentina", "Mexico", "Rest of Latin America"],
  "Middle East & Africa": ["GCC", "South Africa", "Rest of Middle East & Africa"]
};

// Container liner market segment types (each represents 100% of market from a different axis)
const flatSegmentTypes = {
  "By Material Type": {
    "Polyethylene (PE) Liner": 0.38,
    "Polypropylene (PP) Liner": 0.32,
    "Polyvinyl Chloride (PVC)": 0.18,
    "Others (Aluminum Foil Liners, etc.)": 0.12
  },
  "By Type": {
    "Standard Containers": 0.45,
    "Reefer Containers": 0.22,
    "Specialized Containers": 0.18,
    "Others (Dry Bulk Containers, etc.)": 0.15
  },
  "By Liner Design": {
    "Pillow Type Liners": 0.35,
    "Bulkhead Type Liners": 0.25,
    "Baffle Type Liners": 0.18,
    "Door End Discharge Liners": 0.12,
    "Others (Bottom Discharge Liners, etc.)": 0.10
  },
  "By End-use Industry": {
    "Food & Beverages": 0.28,
    "Chemicals & Petrochemicals": 0.22,
    "Pharmaceuticals": 0.15,
    "Agriculture Products": 0.12,
    "Mining & Minerals": 0.10,
    "Others (Textiles, etc.)": 0.13
  },
  "By Distribution Channel": {
    "Direct": 0.42,
    "Indirect (Via Distributors)": 0.58
  }
};

const regionBaseValues = {
  "North America": 62000,
  "Europe": 48000,
  "Asia Pacific": 78000,
  "Latin America": 9500,
  "Middle East & Africa": 6500
};

const countryShares = {
  "North America": { "U.S.": 0.88, "Canada": 0.12 },
  "Europe": { "U.K.": 0.16, "Germany": 0.20, "Italy": 0.12, "France": 0.14, "Spain": 0.10, "Russia": 0.08, "Rest of Europe": 0.20 },
  "Asia Pacific": { "China": 0.32, "India": 0.14, "Japan": 0.18, "South Korea": 0.10, "ASEAN": 0.12, "Australia": 0.06, "Rest of Asia Pacific": 0.08 },
  "Latin America": { "Brazil": 0.42, "Argentina": 0.12, "Mexico": 0.28, "Rest of Latin America": 0.18 },
  "Middle East & Africa": { "GCC": 0.40, "South Africa": 0.22, "Rest of Middle East & Africa": 0.38 }
};

const regionGrowthRates = {
  "North America": 0.058,
  "Europe": 0.052,
  "Asia Pacific": 0.078,
  "Latin America": 0.065,
  "Middle East & Africa": 0.068
};

const segmentGrowthMultipliers = {
  "By Material Type": {
    "Polyethylene (PE) Liner": 1.04,
    "Polypropylene (PP) Liner": 1.08,
    "Polyvinyl Chloride (PVC)": 0.96,
    "Others (Aluminum Foil Liners, etc.)": 1.02
  },
  "By Type": {
    "Standard Containers": 0.98,
    "Reefer Containers": 1.10,
    "Specialized Containers": 1.06,
    "Others (Dry Bulk Containers, etc.)": 1.04
  },
  "By Liner Design": {
    "Pillow Type Liners": 1.05,
    "Bulkhead Type Liners": 1.02,
    "Baffle Type Liners": 1.08,
    "Door End Discharge Liners": 1.06,
    "Others (Bottom Discharge Liners, etc.)": 1.03
  },
  "By End-use Industry": {
    "Food & Beverages": 1.06,
    "Chemicals & Petrochemicals": 1.04,
    "Pharmaceuticals": 1.10,
    "Agriculture Products": 1.02,
    "Mining & Minerals": 0.98,
    "Others (Textiles, etc.)": 1.00
  },
  "By Distribution Channel": {
    "Direct": 1.05,
    "Indirect (Via Distributors)": 0.98
  }
};

const volumePerMillionUSD = 1200;

let seed = 42;
function seededRandom() {
  seed = (seed * 16807 + 0) % 2147483647;
  return (seed - 1) / 2147483646;
}

function addNoise(value, noiseLevel = 0.025) {
  return value * (1 + (seededRandom() - 0.5) * 2 * noiseLevel);
}

function roundTo1(val) {
  return Math.round(val * 10) / 10;
}

function roundToInt(val) {
  return Math.round(val);
}

function generateTimeSeries(baseValue, growthRate, roundFn) {
  const series = {};
  for (let i = 0; i < years.length; i++) {
    const year = years[i];
    const rawValue = baseValue * Math.pow(1 + growthRate, i);
    series[year] = roundFn(addNoise(rawValue));
  }
  return series;
}

function getGrowthMultiplier(segType, segName) {
  const multipliers = segmentGrowthMultipliers[segType];
  if (multipliers && multipliers[segName] !== undefined) {
    return multipliers[segName];
  }
  return 1.0;
}

function buildFlatSegmentType(segType, segments, geoBase, geoGrowth, roundFn) {
  const result = {};
  for (const [segName, share] of Object.entries(segments)) {
    const segGrowth = geoGrowth * getGrowthMultiplier(segType, segName);
    const segBase = geoBase * share;
    result[segName] = generateTimeSeries(segBase, segGrowth, roundFn);
  }
  return result;
}

function generateGeoData(geoBase, geoGrowth, roundFn) {
  const geoData = {};

  for (const [segType, segments] of Object.entries(flatSegmentTypes)) {
    geoData[segType] = buildFlatSegmentType(segType, segments, geoBase, geoGrowth, roundFn);
  }

  return geoData;
}

function sumTimeSeries(seriesList) {
  const result = {};
  for (const year of years) {
    result[year] = roundTo1(seriesList.reduce((sum, s) => sum + (s[year] || 0), 0));
  }
  return result;
}

function aggregateFlatSegmentType(segType, nodes) {
  const segments = flatSegmentTypes[segType];
  const result = {};
  for (const segName of Object.keys(segments)) {
    result[segName] = sumTimeSeries(nodes.map(n => n[segName]));
  }
  return result;
}

function generateData(isVolume) {
  const data = {};
  const roundFn = isVolume ? roundToInt : roundTo1;
  const multiplier = isVolume ? volumePerMillionUSD : 1;
  const regionGeoData = {};

  for (const [regionName, countries] of Object.entries(regions)) {
    const regionBase = regionBaseValues[regionName] * multiplier;
    const regionGrowth = regionGrowthRates[regionName];

    regionGeoData[regionName] = generateGeoData(regionBase, regionGrowth, roundFn);
    data[regionName] = regionGeoData[regionName];

    data[regionName]["By Country"] = {};
    for (const country of countries) {
      const cShare = countryShares[regionName][country];
      const countryGrowthVariation = 1 + (seededRandom() - 0.5) * 0.06;
      const countryBase = regionBase * cShare;
      const countryGrowth = regionGrowth * countryGrowthVariation;
      data[regionName]["By Country"][country] = generateTimeSeries(countryBase, countryGrowth, roundFn);
    }

    for (const country of countries) {
      const cShare = countryShares[regionName][country];
      const countryBase = regionBase * cShare;
      const countryGrowthVariation = 1 + (seededRandom() - 0.5) * 0.04;
      const countryGrowth = regionGrowth * countryGrowthVariation;
      data[country] = generateGeoData(countryBase, countryGrowth, roundFn);
    }
  }

  const globalBase = Object.values(regionBaseValues).reduce((a, b) => a + b, 0) * multiplier;
  const globalGrowth = 0.065;

  data["Global"] = {};
  for (const segType of Object.keys(flatSegmentTypes)) {
    data["Global"][segType] = aggregateFlatSegmentType(
      segType,
      Object.values(regionGeoData).map(g => g[segType])
    );
  }

  data["Global"]["By Region"] = {};
  for (const regionName of Object.keys(regions)) {
    const regionBase = regionBaseValues[regionName] * multiplier;
    const regionGrowth = regionGrowthRates[regionName];
    data["Global"]["By Region"][regionName] = generateTimeSeries(regionBase, regionGrowth, roundFn);
  }

  return data;
}

function buildSegmentationAnalysis() {
  const analysis = { Global: {} };

  for (const [segType, segments] of Object.entries(flatSegmentTypes)) {
    analysis.Global[segType] = {};
    for (const segName of Object.keys(segments)) {
      analysis.Global[segType][segName] = {};
    }
  }

  analysis.Global["By Region"] = {};
  for (const [regionName, countries] of Object.entries(regions)) {
    analysis.Global["By Region"][regionName] = {};
    for (const country of countries) {
      analysis.Global["By Region"][regionName][country] = {};
    }
  }

  return analysis;
}

seed = 42;
const valueData = generateData(false);
seed = 7777;
const volumeData = generateData(true);
const segAnalysis = buildSegmentationAnalysis();

const outDir = path.join(__dirname, 'public', 'data');
fs.writeFileSync(path.join(outDir, 'value.json'), JSON.stringify(valueData, null, 2));
fs.writeFileSync(path.join(outDir, 'volume.json'), JSON.stringify(volumeData, null, 2));
fs.writeFileSync(path.join(outDir, 'segmentation_analysis.json'), JSON.stringify(segAnalysis, null, 2));

console.log('Generated value.json, volume.json, and segmentation_analysis.json');
console.log('Geographies:', Object.keys(valueData).length);
console.log('Segment types:', Object.keys(valueData['Global']).filter(k => k !== 'By Region'));
console.log('By Material Type segments:', Object.keys(valueData['Global']['By Material Type']));
