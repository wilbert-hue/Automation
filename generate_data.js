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

// Hierarchical product categories (parent → child shares within parent)
const productCategories = [
  {
    name: "Business Cards & Stationery",
    share: 0.12,
    children: {
      "Business cards": 0.30,
      "Visiting cards": 0.25,
      "Appointment cards": 0.20,
      "Others": 0.25
    }
  },
  {
    name: "Marketing Materials",
    share: 0.15,
    children: {
      "Flyers": 0.25,
      "Leaflets": 0.20,
      "Brochures": 0.25,
      "Booklets": 0.15,
      "Others": 0.15
    }
  },
  {
    name: "Signage & Display Graphics",
    share: 0.14,
    children: {
      "Banners": 0.35,
      "Roll-up banners": 0.25,
      "Posters": 0.25,
      "Others": 0.15
    }
  },
  {
    name: "Labels, Stickers & Decals",
    share: 0.13,
    children: {
      "Product labels": 0.35,
      "Shipping labels": 0.30,
      "Barcode labels": 0.20,
      "Others": 0.15
    }
  },
  {
    name: "Packaging Products",
    share: 0.16,
    children: {
      "Folding cartons": 0.55,
      "Corrugated boxes": 0.35,
      "Others": 0.10
    }
  },
  {
    name: "Custom Apparel & Textile Products",
    share: 0.10,
    children: {
      "T-shirts": 0.50,
      "Polo shirts": 0.35,
      "Others": 0.15
    }
  },
  { name: "Promotional Merchandise", share: 0.08, children: null },
  { name: "Pens", share: 0.03, children: null },
  { name: "Mugs", share: 0.02, children: null },
  { name: "Others", share: 0.02, children: null },
  {
    name: "Personalized Photo, Gift & Occasion Products",
    share: 0.05,
    children: {
      "Photo books": 0.40,
      "Photo prints": 0.35,
      "Others": 0.25
    }
  }
];

// Flat segment types (each represents 100% of market from a different axis)
const flatSegmentTypes = {
  "By Printing Technology": {
    "Digital Printing": 0.22,
    "Offset Printing": 0.20,
    "Screen Printing": 0.12,
    "Large Format Printing": 0.18,
    "Sublimation Printing": 0.10,
    "Flexographic Printing": 0.10,
    "Specialty Printing": 0.08
  },
  "By Order Fulfillment Method": {
    "Print-on-Demand": 0.28,
    "Bulk / Volume Printing": 0.35,
    "Same-Day / Express Printing": 0.15,
    "Drop-shipping / White-label Fulfillment": 0.22
  },
  "By Material Type": {
    "Paper & Paperboard": 0.35,
    "Fabric & Textile Materials": 0.15,
    "Vinyl, Plastic & Synthetic Materials": 0.20,
    "Metal-Based Materials": 0.08,
    "Ceramic, Glass, Wood & Specialty Materials": 0.22
  },
  "By Customer Segment": {
    "Small & Medium Businesses": 0.32,
    "Large Enterprises": 0.25,
    "Individual Consumers": 0.20,
    "Resellers & Print Brokers": 0.13,
    "Creative Professionals & Designers": 0.10
  },
  "By Application / End Use": {
    "Business & Corporate Use": 0.28,
    "Advertising & Promotional Use": 0.24,
    "Retail & E-commerce Use": 0.20,
    "Personal & Social Occasion Use": 0.16,
    "Institutional Use": 0.12
  }
};

const regionBaseValues = {
  "North America": 85000,
  "Europe": 65000,
  "Asia Pacific": 95000,
  "Latin America": 12000,
  "Middle East & Africa": 8000
};

const countryShares = {
  "North America": { "U.S.": 0.88, "Canada": 0.12 },
  "Europe": { "U.K.": 0.16, "Germany": 0.20, "Italy": 0.12, "France": 0.14, "Spain": 0.10, "Russia": 0.08, "Rest of Europe": 0.20 },
  "Asia Pacific": { "China": 0.32, "India": 0.14, "Japan": 0.18, "South Korea": 0.10, "ASEAN": 0.12, "Australia": 0.06, "Rest of Asia Pacific": 0.08 },
  "Latin America": { "Brazil": 0.42, "Argentina": 0.12, "Mexico": 0.28, "Rest of Latin America": 0.18 },
  "Middle East & Africa": { "GCC": 0.40, "South Africa": 0.22, "Rest of Middle East & Africa": 0.38 }
};

const regionGrowthRates = {
  "North America": 0.065,
  "Europe": 0.058,
  "Asia Pacific": 0.092,
  "Latin America": 0.072,
  "Middle East & Africa": 0.078
};

const segmentGrowthMultipliers = {
  "By Product Category": {
    "Business Cards & Stationery": 0.95,
    "Marketing Materials": 1.05,
    "Signage & Display Graphics": 1.08,
    "Labels, Stickers & Decals": 1.10,
    "Packaging Products": 1.02,
    "Custom Apparel & Textile Products": 1.12,
    "Promotional Merchandise": 1.06,
    "Pens": 0.98,
    "Mugs": 1.04,
    "Others": 1.00,
    "Personalized Photo, Gift & Occasion Products": 1.15
  },
  "By Printing Technology": {
    "Digital Printing": 1.12,
    "Offset Printing": 0.92,
    "Screen Printing": 0.98,
    "Large Format Printing": 1.08,
    "Sublimation Printing": 1.15,
    "Flexographic Printing": 1.02,
    "Specialty Printing": 1.06
  },
  "By Order Fulfillment Method": {
    "Print-on-Demand": 1.18,
    "Bulk / Volume Printing": 0.95,
    "Same-Day / Express Printing": 1.12,
    "Drop-shipping / White-label Fulfillment": 1.10
  },
  "By Material Type": {
    "Paper & Paperboard": 0.96,
    "Fabric & Textile Materials": 1.10,
    "Vinyl, Plastic & Synthetic Materials": 1.05,
    "Metal-Based Materials": 1.08,
    "Ceramic, Glass, Wood & Specialty Materials": 1.02
  },
  "By Customer Segment": {
    "Small & Medium Businesses": 1.08,
    "Large Enterprises": 0.98,
    "Individual Consumers": 1.12,
    "Resellers & Print Brokers": 1.05,
    "Creative Professionals & Designers": 1.10
  },
  "By Application / End Use": {
    "Business & Corporate Use": 0.98,
    "Advertising & Promotional Use": 1.06,
    "Retail & E-commerce Use": 1.14,
    "Personal & Social Occasion Use": 1.10,
    "Institutional Use": 1.02
  }
};

const volumePerMillionUSD = 8500;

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

function buildProductCategoryNode(categoryBase, growthRate, category, roundFn) {
  if (!category.children) {
    return generateTimeSeries(categoryBase, growthRate, roundFn);
  }

  const node = {};
  const parentSeries = generateTimeSeries(categoryBase, growthRate, roundFn);

  for (const year of years) {
    node[year] = parentSeries[year];
  }

  for (const [childName, childShare] of Object.entries(category.children)) {
    const childBase = categoryBase * childShare;
    const childGrowth = growthRate * (0.98 + seededRandom() * 0.04);
    node[childName] = generateTimeSeries(childBase, childGrowth, roundFn);
  }

  return node;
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

function buildProductCategorySegment(geoBase, geoGrowth, roundFn) {
  const result = {};
  for (const category of productCategories) {
    const catGrowth = geoGrowth * getGrowthMultiplier("By Product Category", category.name);
    const catBase = geoBase * category.share;
    result[category.name] = buildProductCategoryNode(catBase, catGrowth, category, roundFn);
  }
  return result;
}

function generateGeoData(geoBase, geoGrowth, roundFn) {
  const geoData = {};

  geoData["By Product Category"] = buildProductCategorySegment(geoBase, geoGrowth, roundFn);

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

function aggregateHierarchicalNodes(nodes) {
  const result = {};
  for (const category of productCategories) {
    const categoryNodes = nodes.map(n => n[category.name]);
    if (!category.children) {
      result[category.name] = sumTimeSeries(categoryNodes);
      continue;
    }

    const parentSeries = sumTimeSeries(categoryNodes.map(n => {
      const s = {};
      for (const year of years) s[year] = n[year] || 0;
      return s;
    }));

    const aggregated = {};
    for (const year of years) {
      aggregated[year] = parentSeries[year];
    }

    for (const childName of Object.keys(category.children)) {
      aggregated[childName] = sumTimeSeries(categoryNodes.map(n => n[childName]));
    }

    result[category.name] = aggregated;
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

  // Global geography
  const globalBase = Object.values(regionBaseValues).reduce((a, b) => a + b, 0) * multiplier;
  const globalGrowth = 0.072;

  data["Global"] = {};
  data["Global"]["By Product Category"] = aggregateHierarchicalNodes(
    Object.values(regionGeoData).map(g => g["By Product Category"])
  );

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

  analysis.Global["By Product Category"] = {};
  for (const category of productCategories) {
    if (category.children) {
      analysis.Global["By Product Category"][category.name] = {};
      for (const childName of Object.keys(category.children)) {
        analysis.Global["By Product Category"][category.name][childName] = {};
      }
    } else {
      analysis.Global["By Product Category"][category.name] = {};
    }
  }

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
console.log('By Product Category top-level:', Object.keys(valueData['Global']['By Product Category']));
