import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const EmiLoanCalculator = dynamic(() => import('@/components/tools/finance/EmiLoanCalculator'));
const InvestmentCalculators = dynamic(() => import('@/components/tools/finance/InvestmentCalculators'));
const InterestInflationCalculators = dynamic(() => import('@/components/tools/finance/InterestInflationCalculators'));
const BusinessTaxCalculators = dynamic(() => import('@/components/tools/finance/BusinessTaxCalculators'));

const AdvancedSalaryCalculator = dynamic(() => import('@/components/tools/finance/AdvancedSalaryCalculator'));
const AdvancedTaxCalculator = dynamic(() => import('@/components/tools/finance/AdvancedTaxCalculator'));
const PayrollBenefitsCalculator = dynamic(() => import('@/components/tools/finance/PayrollBenefitsCalculator'));
const RetirementSwitchCalculator = dynamic(() => import('@/components/tools/finance/RetirementSwitchCalculator'));
const FreelancerBusinessTaxCalculator = dynamic(() => import('@/components/tools/finance/FreelancerBusinessTaxCalculator'));
const AdvancedWealthCalculator = dynamic(() => import('@/components/tools/finance/AdvancedWealthCalculator'));

export const financeToolRenderers: ToolRendererMap = {
  'emi-calculator': () => <EmiLoanCalculator />,
  'loan-eligibility-calculator': () => <EmiLoanCalculator />,
  'sip-calculator': () => <InvestmentCalculators />,
  'swp-calculator': () => <InvestmentCalculators />,
  'fd-calculator': () => <InvestmentCalculators />,
  'rd-calculator': () => <InvestmentCalculators />,
  'cagr-calculator': () => <InterestInflationCalculators />,
  'inflation-calculator': () => <InterestInflationCalculators />,
  'compound-interest-calculator': () => <InterestInflationCalculators />,
  'gst-calculator': () => <BusinessTaxCalculators />,
  'salary-calculator': () => <BusinessTaxCalculators />,
  'tax-calculator': () => <BusinessTaxCalculators />,
  'margin-calculator': () => <BusinessTaxCalculators />,
  'profit-calculator': () => <BusinessTaxCalculators />,
  
  'advanced-salary-calculator': () => <AdvancedSalaryCalculator />,
  'advanced-tax-calculator': () => <AdvancedTaxCalculator />,
  'payroll-benefits-calculator': () => <PayrollBenefitsCalculator />,
  'retirement-switch-calculator': () => <RetirementSwitchCalculator />,
  'freelancer-business-tax-calculator': () => <FreelancerBusinessTaxCalculator />,
  'advanced-wealth-calculator': () => <AdvancedWealthCalculator />,
};
