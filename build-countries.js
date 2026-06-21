/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const https = require('https');

function downloadData() {
  return new Promise((resolve, reject) => {
    https.get('https://raw.githubusercontent.com/mledoze/countries/master/countries.json', (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Request Failed. Status Code: ${res.statusCode}`));
        return;
      }
      res.setEncoding('utf8');
      let rawData = '';
      res.on('data', (chunk) => { rawData += chunk; });
      res.on('end', () => {
        try {
          const parsedData = JSON.parse(rawData);
          resolve(parsedData);
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', (e) => {
      reject(e);
    });
  });
}

async function main() {
  console.log('Fetching countries.json from raw.githubusercontent.com using https module...');
  try {
    const data = await downloadData();
    console.log(`Successfully fetched ${data.length} countries.`);

    const indicatorsMap = {
      'IN': { gdp: 3550000000000, gdpPerCapita: 2500, lifeExpectancy: 67.2, literacy: 74.4, internetUsers: 43.0, co2: 1.9, birthRate: 16.5, deathRate: 7.3, medianAge: 28.7 },
      'US': { gdp: 27360000000000, gdpPerCapita: 81600, lifeExpectancy: 77.5, literacy: 99.0, internetUsers: 91.8, co2: 14.4, birthRate: 11.0, deathRate: 8.3, medianAge: 38.5 },
      'CN': { gdp: 17790000000000, gdpPerCapita: 12600, lifeExpectancy: 78.2, literacy: 96.8, internetUsers: 73.0, co2: 7.6, birthRate: 6.4, deathRate: 7.9, medianAge: 38.4 },
      'JP': { gdp: 4210000000000, gdpPerCapita: 34000, lifeExpectancy: 84.6, literacy: 99.0, internetUsers: 90.2, co2: 8.6, birthRate: 7.1, deathRate: 11.1, medianAge: 48.6 },
      'DE': { gdp: 4450000000000, gdpPerCapita: 52000, lifeExpectancy: 80.8, literacy: 99.0, internetUsers: 89.8, co2: 7.7, birthRate: 9.6, deathRate: 12.0, medianAge: 47.8 },
      'GB': { gdp: 3330000000000, gdpPerCapita: 49000, lifeExpectancy: 81.3, literacy: 99.0, internetUsers: 96.0, co2: 4.7, birthRate: 10.2, deathRate: 10.4, medianAge: 40.6 },
      'FR': { gdp: 3030000000000, gdpPerCapita: 46000, lifeExpectancy: 82.4, literacy: 99.0, internetUsers: 86.0, co2: 4.5, birthRate: 11.0, deathRate: 9.5, medianAge: 41.7 },
      'BR': { gdp: 2170000000000, gdpPerCapita: 10000, lifeExpectancy: 72.8, literacy: 93.2, internetUsers: 81.0, co2: 2.0, birthRate: 12.9, deathRate: 6.8, medianAge: 33.5 },
      'CA': { gdp: 2140000000000, gdpPerCapita: 53000, lifeExpectancy: 81.5, literacy: 99.0, internetUsers: 92.7, co2: 15.2, birthRate: 9.6, deathRate: 7.7, medianAge: 41.1 },
      'AU': { gdp: 1720000000000, gdpPerCapita: 65000, lifeExpectancy: 83.2, literacy: 99.0, internetUsers: 89.0, co2: 15.3, birthRate: 12.1, deathRate: 6.7, medianAge: 37.5 },
      'IT': { gdp: 2250000000000, gdpPerCapita: 38000, lifeExpectancy: 82.9, literacy: 99.0, internetUsers: 84.3, co2: 5.0, birthRate: 6.8, deathRate: 12.1, medianAge: 47.3 },
      'RU': { gdp: 2020000000000, gdpPerCapita: 14000, lifeExpectancy: 72.6, literacy: 99.7, internetUsers: 88.2, co2: 11.2, birthRate: 9.8, deathRate: 13.5, medianAge: 40.3 },
      'KR': { gdp: 1710000000000, gdpPerCapita: 33000, lifeExpectancy: 83.6, literacy: 99.0, internetUsers: 97.6, co2: 11.6, birthRate: 5.1, deathRate: 6.9, medianAge: 43.7 },
      'ES': { gdp: 1580000000000, gdpPerCapita: 33000, lifeExpectancy: 83.3, literacy: 98.5, internetUsers: 93.9, co2: 4.9, birthRate: 7.1, deathRate: 9.4, medianAge: 44.9 },
      'MX': { gdp: 1790000000000, gdpPerCapita: 13800, lifeExpectancy: 75.3, literacy: 95.2, internetUsers: 75.6, co2: 3.1, birthRate: 14.3, deathRate: 6.1, medianAge: 29.8 },
      'ID': { gdp: 1370000000000, gdpPerCapita: 4900, lifeExpectancy: 71.3, literacy: 96.0, internetUsers: 66.5, co2: 2.3, birthRate: 15.8, deathRate: 6.8, medianAge: 29.9 },
      'SA': { gdp: 1070000000000, gdpPerCapita: 32000, lifeExpectancy: 75.4, literacy: 97.6, internetUsers: 99.0, co2: 17.5, birthRate: 14.5, deathRate: 3.7, medianAge: 32.4 },
      'TR': { gdp: 1150000000000, gdpPerCapita: 13000, lifeExpectancy: 76.0, literacy: 96.7, internetUsers: 83.0, co2: 4.6, birthRate: 12.2, deathRate: 6.0, medianAge: 32.8 },
      'CH': { gdp: 885000000000, gdpPerCapita: 99000, lifeExpectancy: 83.9, literacy: 99.0, internetUsers: 94.2, co2: 3.5, birthRate: 9.4, deathRate: 8.1, medianAge: 42.7 },
      'NL': { gdp: 1120000000000, gdpPerCapita: 62000, lifeExpectancy: 81.7, literacy: 99.0, internetUsers: 96.0, co2: 7.4, birthRate: 9.7, deathRate: 9.8, medianAge: 42.8 },
      'ZA': { gdp: 377000000000, gdpPerCapita: 6200, lifeExpectancy: 62.3, literacy: 90.0, internetUsers: 72.3, co2: 7.5, birthRate: 19.8, deathRate: 9.4, medianAge: 28.0 },
      'SG': { gdp: 501000000000, gdpPerCapita: 88000, lifeExpectancy: 83.0, literacy: 97.5, internetUsers: 92.0, co2: 8.1, birthRate: 7.4, deathRate: 5.3, medianAge: 42.2 },
      'AR': { gdp: 640000000000, gdpPerCapita: 13700, lifeExpectancy: 75.4, literacy: 99.0, internetUsers: 87.0, co2: 3.4, birthRate: 15.6, deathRate: 7.6, medianAge: 31.5 },
      'NG': { gdp: 363000000000, gdpPerCapita: 1600, lifeExpectancy: 52.7, literacy: 62.0, internetUsers: 55.4, co2: 0.5, birthRate: 36.5, deathRate: 11.4, medianAge: 18.1 },
      'EG': { gdp: 395000000000, gdpPerCapita: 3500, lifeExpectancy: 70.2, literacy: 73.1, internetUsers: 72.2, co2: 2.2, birthRate: 21.0, deathRate: 5.8, medianAge: 24.8 },
      'PK': { gdp: 375000000000, gdpPerCapita: 1600, lifeExpectancy: 66.1, literacy: 58.0, internetUsers: 36.3, co2: 0.9, birthRate: 26.8, deathRate: 6.5, medianAge: 22.0 },
      'BD': { gdp: 437000000000, gdpPerCapita: 2500, lifeExpectancy: 73.0, literacy: 74.9, internetUsers: 39.0, co2: 0.6, birthRate: 17.5, deathRate: 5.5, medianAge: 27.9 },
      'VN': { gdp: 430000000000, gdpPerCapita: 4300, lifeExpectancy: 74.1, literacy: 95.8, internetUsers: 79.1, co2: 3.3, birthRate: 15.0, deathRate: 6.3, medianAge: 32.5 },
      'PH': { gdp: 437000000000, gdpPerCapita: 3800, lifeExpectancy: 69.3, literacy: 96.3, internetUsers: 53.0, co2: 1.3, birthRate: 17.5, deathRate: 6.4, medianAge: 25.7 },
      'TH': { gdp: 512000000000, gdpPerCapita: 7200, lifeExpectancy: 78.7, literacy: 94.1, internetUsers: 85.0, co2: 3.8, birthRate: 9.0, deathRate: 7.7, medianAge: 40.1 },
      'AE': { gdp: 504000000000, gdpPerCapita: 52000, lifeExpectancy: 79.2, literacy: 95.0, internetUsers: 99.0, co2: 20.0, birthRate: 10.3, deathRate: 1.9, medianAge: 32.6 },
      'SE': { gdp: 593000000000, gdpPerCapita: 56000, lifeExpectancy: 83.2, literacy: 99.0, internetUsers: 95.0, co2: 3.4, birthRate: 10.9, deathRate: 9.2, medianAge: 41.1 },
      'NO': { gdp: 485000000000, gdpPerCapita: 87000, lifeExpectancy: 83.2, literacy: 99.0, internetUsers: 97.0, co2: 6.5, birthRate: 10.4, deathRate: 7.9, medianAge: 39.8 },
      'NZ': { gdp: 253000000000, gdpPerCapita: 48000, lifeExpectancy: 82.5, literacy: 99.0, internetUsers: 94.0, co2: 6.0, birthRate: 12.0, deathRate: 6.8, medianAge: 37.9 }
    };

    const out = {};
    
    data.forEach((c) => {
      const name = c.name?.common;
      if (!name) return;

      const cca2 = c.cca2 || '';
      const cca3 = c.cca3 || '';
      
      // Calculate languages
      const languages = c.languages ? Object.values(c.languages) : [];
      
      // Calculate currency
      let currencyStr = 'N/A';
      if (c.currencies) {
        const curKeys = Object.keys(c.currencies);
        if (curKeys.length > 0) {
          const cur = c.currencies[curKeys[0]];
          currencyStr = `${curKeys[0]} (${cur.name || ''})`;
        }
      }

      const capital = c.capital && c.capital.length > 0 ? c.capital[0] : 'N/A';
      const population = c.population || 0;
      const area = c.area || 1;
      const region = c.region || 'N/A';
      const subregion = c.subregion || 'N/A';
      const flag = c.flag || '🌍'; // Emoji flag

      // Set fallback indicator levels
      const defaultInd = {
        gdp: population * 6000, // simple gdp approximation
        gdpPerCapita: 6000,
        lifeExpectancy: 72.5,
        literacy: 85.0,
        internetUsers: 60.0,
        co2: 2.5,
        birthRate: 15.0,
        deathRate: 7.5,
        medianAge: 31.0
      };

      const mapped = indicatorsMap[cca2] || defaultInd;

      out[name] = {
        name,
        cca2,
        cca3,
        flag,
        population,
        area,
        region,
        subregion,
        capital,
        languages,
        currency: currencyStr,
        ...mapped
      };
    });

    console.log(`Parsed ${Object.keys(out).length} profiles.`);
    
    const fileContent = `// Static countries data generated offline for TVREPO
// Prevents dependency on deprecated/auth-based REST Countries API.

export interface CountryProfile {
  name: string;
  cca2: string;
  cca3: string;
  flag: string;
  population: number;
  area: number;
  region: string;
  subregion: string;
  capital: string;
  languages: string[];
  currency: string;
  // Live census/world-pop telemetry fields
  birthRate: number;
  deathRate: number;
  lifeExpectancy: number;
  medianAge: number;
  // World Bank indicators defaults
  gdp: number;
  gdpPerCapita: number;
  literacy: number;
  internetUsers: number;
  co2: number;
}

export const COUNTRIES_DATA: Record<string, CountryProfile> = ${JSON.stringify(out, null, 2)};
`;

    // Make sure parent dir exists
    if (!fs.existsSync('lib/catalog')) {
      fs.mkdirSync('lib/catalog', { recursive: true });
    }
    fs.writeFileSync('lib/catalog/countries-data.ts', fileContent, 'utf-8');
    console.log('Successfully wrote to lib/catalog/countries-data.ts');
  } catch (err) {
    console.error('Error generating country data:', err);
  }
}

main();
