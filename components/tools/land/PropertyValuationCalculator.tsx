'use client';

import { useMemo, useState, useEffect } from 'react';
import { usePdfLib } from '@/lib/hooks/usePdfLib';
import { useToast } from '@/lib/hooks/useToast';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { Download, Building2, TrendingUp, HelpCircle } from 'lucide-react';
import { exportOutputFile } from '@/lib/tool-utils';
import { getLocalCurrencySymbol, numberLocale } from '@/lib/currency-detection';

export default function PropertyValuationCalculator() {
  const { success, error: toastError, info } = useToast();
  const { loadPdfLib, loading: pdfLoading } = usePdfLib();

  const [currencySymbol, setCurrencySymbol] = useState('₹');

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrencySymbol(getLocalCurrencySymbol());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Property details state
  const [landArea, setLandArea] = useState('2000');
  const [builtUpArea, setBuiltUpArea] = useState('1500');
  const [baseLandRate, setBaseLandRate] = useState('150');
  const [baseConstructionCost, setBaseConstructionCost] = useState('80');
  
  const [locationTier, setLocationTier] = useState<'tier1' | 'tier2' | 'tier3'>('tier2');
  const [constructionQuality, setConstructionQuality] = useState<'economy' | 'standard' | 'premium' | 'luxury'>('standard');
  const [buildingAge, setBuildingAge] = useState('10');
  const [projectionPeriod, setProjectionPeriod] = useState('10');

  // Rates adjustments
  const [appreciationRate, setAppreciationRate] = useState('6.5'); // Annual land appreciation %
  const [depreciationRate, setDepreciationRate] = useState('2.5'); // Annual building depreciation %

  // Factors
  const LOCATION_FACTORS = {
    tier1: { label: 'Tier 1 (Metro - 1.5x)', factor: 1.5 },
    tier2: { label: 'Tier 2 (Urban - 1.2x)', factor: 1.2 },
    tier3: { label: 'Tier 3 (Semi-Urban/Rural - 1.0x)', factor: 1.0 },
  };

  const QUALITY_FACTORS = {
    economy: { label: 'Economy (0.8x)', factor: 0.8 },
    standard: { label: 'Standard (1.0x)', factor: 1.0 },
    premium: { label: 'Premium (1.3x)', factor: 1.3 },
    luxury: { label: 'Luxury (1.8x)', factor: 1.8 },
  };

  const results = useMemo(() => {
    const lArea = parseFloat(landArea);
    const bArea = parseFloat(builtUpArea);
    const lRate = parseFloat(baseLandRate);
    const cRate = parseFloat(baseConstructionCost);
    const age = parseFloat(buildingAge);
    const projYrs = parseFloat(projectionPeriod);
    const appRate = parseFloat(appreciationRate);
    const depRate = parseFloat(depreciationRate);

    if (
      isNaN(lArea) || isNaN(bArea) || isNaN(lRate) || isNaN(cRate) ||
      isNaN(age) || isNaN(projYrs) || isNaN(appRate) || isNaN(depRate) ||
      lArea <= 0 || bArea <= 0 || lRate <= 0 || cRate <= 0 ||
      age < 0 || projYrs < 0 || appRate < 0 || depRate < 0
    ) {
      return { error: 'Please fill in all inputs with valid positive values.' };
    }

    const locFactor = LOCATION_FACTORS[locationTier].factor;
    const qualFactor = QUALITY_FACTORS[constructionQuality].factor;

    // Initial values
    const initialLandCost = lArea * lRate * locFactor;
    const initialBuildingCost = bArea * cRate * qualFactor;
    const initialTotalCost = initialLandCost + initialBuildingCost;

    // Current values (depreciated/appreciated over building age)
    const currentLandValue = initialLandCost * Math.pow(1 + appRate / 100, age);
    // Standard building depreciation: V = P * (1 - r)^t (limit to minimum 10% salvage value)
    const buildingDepValue = initialBuildingCost * Math.pow(1 - depRate / 100, age);
    const currentBuildingValue = Math.max(initialBuildingCost * 0.1, buildingDepValue);
    const currentTotalValue = currentLandValue + currentBuildingValue;

    // Future values projected over projectionPeriod
    const projectedLandValue = currentLandValue * Math.pow(1 + appRate / 100, projYrs);
    const buildingProjValue = currentBuildingValue * Math.pow(1 - depRate / 100, projYrs);
    const projectedBuildingValue = Math.max(initialBuildingCost * 0.1, buildingProjValue);
    const projectedTotalValue = projectedLandValue + projectedBuildingValue;

    return {
      error: '',
      initialLandCost,
      initialBuildingCost,
      initialTotalCost,
      currentLandValue,
      currentBuildingValue,
      currentTotalValue,
      projectedLandValue,
      projectedBuildingValue,
      projectedTotalValue,
    };
  }, [
    landArea, builtUpArea, baseLandRate, baseConstructionCost,
    locationTier, constructionQuality, buildingAge, projectionPeriod,
    appreciationRate, depreciationRate
  ]);

  const handleExportPdf = async () => {
    if (results.error || !results.initialLandCost) return;
    info('Generating property valuation PDF...');

    try {
      const pdfLib = await loadPdfLib();
      const doc = await pdfLib.PDFDocument.create();
      
      // Page size A4 (595.276 x 841.89 points)
      const page: any = doc.addPage([595.28, 841.89]);
      const { width, height } = page.getSize();
      
      const primaryColor = { r: 0.1, g: 0.23, b: 0.47 }; // Dark Blue
      const secondaryColor = { r: 0.39, g: 0.45, b: 0.55 }; // Gray
      const borderThemeColor = { r: 0.88, g: 0.91, b: 0.94 };

      // Helper to draw clean grid lines
      const drawHorizontalLine = (y: number) => {
        page.drawLine({
          start: { x: 50, y },
          end: { x: width - 50, y },
          thickness: 1,
          color: borderThemeColor,
        });
      };

      // Title header
      page.drawText('TOOLVINES PROPERTY VALUATION REPORT', {
        x: 50,
        y: height - 60,
        size: 16,
        color: primaryColor,
      });

      page.drawText(`Generated on: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, {
        x: 50,
        y: height - 76,
        size: 9,
        color: secondaryColor,
      });

      drawHorizontalLine(height - 90);

      // Section 1: Property Description
      page.drawText('1. PROPERTY PROFILE & ASSUMPTIONS', {
        x: 50,
        y: height - 115,
        size: 12,
        color: primaryColor,
      });

      const pdfCurrency = currencySymbol === '₹' ? 'INR ' : currencySymbol;

      const profileParams = [
        ['Land Area', `${landArea} Sq Ft`, 'Location Tier', LOCATION_FACTORS[locationTier].label],
        ['Built-up Area', `${builtUpArea} Sq Ft`, 'Construction Quality', QUALITY_FACTORS[constructionQuality].label],
        ['Land Rate', `${pdfCurrency}${baseLandRate}/Sq Ft`, 'Annual Appreciation', `${appreciationRate}%`],
        ['Construction Cost', `${pdfCurrency}${baseConstructionCost}/Sq Ft`, 'Annual Depreciation', `${depreciationRate}%`],
        ['Building Age', `${buildingAge} Years`, 'Projection Period', `${projectionPeriod} Years`],
      ];

      let currentY = height - 135;
      profileParams.forEach(([lbl1, val1, lbl2, val2]) => {
        page.drawText(`${lbl1}:`, { x: 50, y: currentY, size: 9, color: secondaryColor });
        page.drawText(val1, { x: 160, y: currentY, size: 9, color: { r: 0.1, g: 0.1, b: 0.1 } });
        
        page.drawText(`${lbl2}:`, { x: 300, y: currentY, size: 9, color: secondaryColor });
        page.drawText(val2, { x: 420, y: currentY, size: 9, color: { r: 0.1, g: 0.1, b: 0.1 } });
        
        currentY -= 18;
      });

      drawHorizontalLine(currentY - 5);

      // Section 2: Valuation Summary Table
      currentY -= 30;
      page.drawText('2. PROPERTY VALUATION BREAKDOWN', {
        x: 50,
        y: currentY,
        size: 12,
        color: primaryColor,
      });

      currentY -= 25;
      
      // Table Header
      page.drawText('Valuation Phase', { x: 50, y: currentY, size: 10, color: primaryColor });
      page.drawText('Land Value', { x: 200, y: currentY, size: 10, color: primaryColor });
      page.drawText('Building Value', { x: 340, y: currentY, size: 10, color: primaryColor });
      page.drawText('Total Valuation', { x: 470, y: currentY, size: 10, color: primaryColor });

      drawHorizontalLine(currentY - 6);

      // Row 1: Initial Cost
      currentY -= 20;
      page.drawText('Initial Valuation', { x: 50, y: currentY, size: 9, color: { r: 0.15, g: 0.15, b: 0.15 } });
      page.drawText(`${pdfCurrency}${results.initialLandCost?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}`, { x: 200, y: currentY, size: 9 });
      page.drawText(`${pdfCurrency}${results.initialBuildingCost?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}`, { x: 340, y: currentY, size: 9 });
      page.drawText(`${pdfCurrency}${results.initialTotalCost?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}`, { x: 470, y: currentY, size: 9 });

      // Row 2: Current Value
      currentY -= 20;
      page.drawText(`Current (${buildingAge} Yr)`, { x: 50, y: currentY, size: 9, color: { r: 0.15, g: 0.15, b: 0.15 } });
      page.drawText(`${pdfCurrency}${results.currentLandValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}`, { x: 200, y: currentY, size: 9 });
      page.drawText(`${pdfCurrency}${results.currentBuildingValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}`, { x: 340, y: currentY, size: 9 });
      page.drawText(`${pdfCurrency}${results.currentTotalValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}`, { x: 470, y: currentY, size: 9 });

      // Row 3: Future Projected Value
      currentY -= 20;
      page.drawText(`Projected (+${projectionPeriod} Yr)`, { x: 50, y: currentY, size: 9, color: { r: 0.15, g: 0.15, b: 0.15 } });
      page.drawText(`${pdfCurrency}${results.projectedLandValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}`, { x: 200, y: currentY, size: 9 });
      page.drawText(`${pdfCurrency}${results.projectedBuildingValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}`, { x: 340, y: currentY, size: 9 });
      page.drawText(`${pdfCurrency}${results.projectedTotalValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}`, { x: 470, y: currentY, size: 9 });

      drawHorizontalLine(currentY - 8);

      // Section 3: Summary Highlights
      currentY -= 45;
      page.drawText('3. VALUATION INSIGHTS & FORECASTS', {
        x: 50,
        y: currentY,
        size: 12,
        color: primaryColor,
      });

      currentY -= 20;
      page.drawText(`• Over the last ${buildingAge} years, land value grew by ${pdfCurrency}${(results.currentLandValue - results.initialLandCost).toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })} due to appreciation.`, { x: 50, y: currentY, size: 9 });
      
      currentY -= 15;
      page.drawText(`• Structure depreciated by ${pdfCurrency}${(results.initialBuildingCost - results.currentBuildingValue).toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })} based on structural age constraints.`, { x: 50, y: currentY, size: 9 });
      
      currentY -= 15;
      page.drawText(`• Ten-year forward valuation estimates the combined property will reach ${pdfCurrency}${results.projectedTotalValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}.`, { x: 50, y: currentY, size: 9 });

      drawHorizontalLine(currentY - 15);

      // Disclaimer footer
      currentY -= 45;
      page.drawText('REPORT DISCLAIMER', {
        x: 50,
        y: currentY,
        size: 9,
        color: primaryColor,
      });
      
      currentY -= 15;
      page.drawText('This report is generated purely for preliminary estimation purposes using static input ratios. Real estate values', { x: 50, y: currentY, size: 8, color: secondaryColor });
      currentY -= 12;
      page.drawText('are highly volatile and dependent on micro-location indices, local zoning, and physical conditions.', { x: 50, y: currentY, size: 8, color: secondaryColor });

      const pdfBytes = await doc.save();
      const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
      const reportName = `property_valuation_report_${Date.now()}.pdf`;
      exportOutputFile({ blob, filename: reportName, mimeType: 'application/pdf' });
      success('Valuation report downloaded successfully.');
    } catch (err: any) {
      toastError('Failed to generate valuation PDF document.');
    }
  };

  const copyText = useMemo(() => {
    if (results.error) return '';
    return `Property Valuation Projections:\n- Current Valuation: ${currencySymbol}${results.currentTotalValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}\n- Land Component: ${currencySymbol}${results.currentLandValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}\n- Building Component: ${currencySymbol}${results.currentBuildingValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}\n- Future Valuation (+${projectionPeriod} Yr): ${currencySymbol}${results.projectedTotalValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}`;
  }, [results, projectionPeriod, currencySymbol]);

  return (
    <div className="space-y-6">
      <div className="grid gap-5 md:grid-cols-2">
        {/* Core parameters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
            <Building2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide dark:text-slate-200">Property Profile</h4>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="prop-land-area" className="tv-label">Land Area (Sq Ft)</label>
              <input id="prop-land-area" type="number" value={landArea} onChange={(e) => setLandArea(e.target.value)} className="tv-input mt-1" min="1" />
            </div>
            <div>
              <label htmlFor="prop-built-area" className="tv-label">Built-up Area (Sq Ft)</label>
              <input id="prop-built-area" type="number" value={builtUpArea} onChange={(e) => setBuiltUpArea(e.target.value)} className="tv-input mt-1" min="1" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="prop-land-rate" className="tv-label">Base Land Rate ({currencySymbol}/Sq Ft)</label>
              <input id="prop-land-rate" type="number" value={baseLandRate} onChange={(e) => setBaseLandRate(e.target.value)} className="tv-input mt-1" min="1" />
            </div>
            <div>
              <label htmlFor="prop-construction-cost" className="tv-label">Base Cost ({currencySymbol}/Sq Ft)</label>
              <input id="prop-construction-cost" type="number" value={baseConstructionCost} onChange={(e) => setBaseConstructionCost(e.target.value)} className="tv-input mt-1" min="1" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="prop-location-tier" className="tv-label">Location Tier</label>
              <select
                id="prop-location-tier"
                value={locationTier}
                onChange={(e) => setLocationTier(e.target.value as any)}
                className="tv-input mt-1"
              >
                <option value="tier1">Tier 1 Metro (1.5x)</option>
                <option value="tier2">Tier 2 Urban (1.2x)</option>
                <option value="tier3">Tier 3 Rural (1.0x)</option>
              </select>
            </div>
            <div>
              <label htmlFor="prop-quality" className="tv-label">Quality Grade</label>
              <select
                id="prop-quality"
                value={constructionQuality}
                onChange={(e) => setConstructionQuality(e.target.value as any)}
                className="tv-input mt-1"
              >
                <option value="economy">Economy (0.8x)</option>
                <option value="standard">Standard (1.0x)</option>
                <option value="premium">Premium (1.3x)</option>
                <option value="luxury">Luxury (1.8x)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Appreciation rates parameters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
            <TrendingUp className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide dark:text-slate-200">Growth and age</h4>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="prop-building-age" className="tv-label">Building Age (Years)</label>
              <input id="prop-building-age" type="number" value={buildingAge} onChange={(e) => setBuildingAge(e.target.value)} className="tv-input mt-1" min="0" />
            </div>
            <div>
              <label htmlFor="prop-projection" className="tv-label">Forecast Period (Yrs)</label>
              <input id="prop-projection" type="number" value={projectionPeriod} onChange={(e) => setProjectionPeriod(e.target.value)} className="tv-input mt-1" min="0" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="prop-apprec-rate" className="tv-label">Land Appreciation (%)</label>
              <input id="prop-apprec-rate" type="number" value={appreciationRate} onChange={(e) => setAppreciationRate(e.target.value)} className="tv-input mt-1" min="0" step="0.1" />
            </div>
            <div>
              <label htmlFor="prop-deprec-rate" className="tv-label">Structure Deprec (%)</label>
              <input id="prop-deprec-rate" type="number" value={depreciationRate} onChange={(e) => setDepreciationRate(e.target.value)} className="tv-input mt-1" min="0" step="0.1" />
            </div>
          </div>
        </div>
      </div>

      {/* Calculations output */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 space-y-5 dark:border-slate-800 dark:bg-slate-950/40">
        {results.error ? (
          <StatusBadge type="error">{results.error}</StatusBadge>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-3.5 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Initial Valuation</span>
                <span className="text-xl font-bold text-slate-700 block mt-1 dark:text-slate-300">
                  {currencySymbol}{results.initialTotalCost?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}
                </span>
                <span className="text-[10px] text-slate-400 block mt-1">
                  Land: {currencySymbol}{results.initialLandCost?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })} | Struct: {currencySymbol}{results.initialBuildingCost?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}
                </span>
              </div>
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 dark:border-indigo-900 dark:bg-indigo-950/40">
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider block">Current Valuation</span>
                <span className="text-2xl font-bold text-indigo-700 block mt-0.5 dark:text-indigo-300">
                  {currencySymbol}{results.currentTotalValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}
                </span>
                <span className="text-[10px] text-indigo-400 block mt-1">
                  Land: {currencySymbol}{results.currentLandValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })} | Struct: {currencySymbol}{results.currentBuildingValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}
                </span>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 dark:bg-emerald-950/40 dark:border-emerald-900">
                <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider block">Projected (+{projectionPeriod} Yrs)</span>
                <span className="text-2xl font-bold text-emerald-700 block mt-0.5 dark:text-emerald-300">
                  {currencySymbol}{results.projectedTotalValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}
                </span>
                <span className="text-[10px] text-emerald-400 block mt-1">
                  Land: {currencySymbol}{results.projectedLandValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })} | Struct: {currencySymbol}{results.projectedBuildingValue?.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 })}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-3 border-t border-slate-200/60 pt-4 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <HelpCircle className="h-4 w-4 shrink-0 text-slate-400" />
                <span>Building values are floored at 10% salvage/recovery value.</span>
              </div>
              <div className="flex gap-2">
                {copyText && <CopyBtn value={copyText} />}
                <ActionBtn
                  onClick={handleExportPdf}
                  disabled={pdfLoading}
                  className="py-2 px-4 text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Download className="h-4 w-4" />
                  {pdfLoading ? 'Loading PDF...' : 'Download Report PDF'}
                </ActionBtn>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
