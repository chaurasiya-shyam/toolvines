import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const EmiLoanCalculator = dynamic(() => import('@/components/tools/finance/EmiLoanCalculator'));
const EmiCalculator = dynamic(() => import('@/components/tools/finance/EmiCalculator'));
const SipCalculator = dynamic(() => import('@/components/tools/finance/SipCalculator'));
const GstCalculator = dynamic(() => import('@/components/tools/finance/GstCalculator'));
const InvestmentCalculators = dynamic(() => import('@/components/tools/finance/InvestmentCalculators'));
const InterestInflationCalculators = dynamic(() => import('@/components/tools/finance/InterestInflationCalculators'));
const CompoundInterestSimulator = dynamic(() => import('@/components/tools/finance/CompoundInterestSimulator'));
const BusinessTaxCalculators = dynamic(() => import('@/components/tools/finance/BusinessTaxCalculators'));

const AdvancedSalaryCalculator = dynamic(() => import('@/components/tools/finance/AdvancedSalaryCalculator'));
const AdvancedTaxCalculator = dynamic(() => import('@/components/tools/finance/AdvancedTaxCalculator'));
const PayrollBenefitsCalculator = dynamic(() => import('@/components/tools/finance/PayrollBenefitsCalculator'));
const RetirementSwitchCalculator = dynamic(() => import('@/components/tools/finance/RetirementSwitchCalculator'));
const FreelancerBusinessTaxCalculator = dynamic(() => import('@/components/tools/finance/FreelancerBusinessTaxCalculator'));
const AdvancedWealthCalculator = dynamic(() => import('@/components/tools/finance/AdvancedWealthCalculator'));

export const financeToolRenderers: ToolRendererMap = {
  'emi-calculator': (props) => <EmiCalculator {...props} />,
  'loan-eligibility-calculator': (props) => <EmiLoanCalculator {...props} />,
  'sip-calculator': (props) => <SipCalculator {...props} />,
  'swp-calculator': (props) => <InvestmentCalculators {...props} />,
  'fd-calculator': (props) => <InvestmentCalculators {...props} />,
  'rd-calculator': (props) => <InvestmentCalculators {...props} />,
  'cagr-calculator': (props) => <InterestInflationCalculators {...props} />,
  'inflation-calculator': (props) => <InterestInflationCalculators {...props} />,
  'compound-interest-calculator': (props) => <CompoundInterestSimulator {...props} />,
  'gst-calculator': (props) => <GstCalculator {...props} />,
  'salary-calculator': (props) => <BusinessTaxCalculators {...props} />,
  'tax-calculator': (props) => <BusinessTaxCalculators {...props} />,
  'margin-calculator': (props) => <BusinessTaxCalculators {...props} />,
  'profit-calculator': (props) => <BusinessTaxCalculators {...props} />,
  
  'advanced-salary-calculator': (props) => <AdvancedSalaryCalculator {...props} />,
  'advanced-tax-calculator': (props) => <AdvancedTaxCalculator {...props} />,
  'payroll-benefits-calculator': (props) => <PayrollBenefitsCalculator {...props} />,
  'retirement-switch-calculator': (props) => <RetirementSwitchCalculator {...props} />,
  'freelancer-business-tax-calculator': (props) => <FreelancerBusinessTaxCalculator {...props} />,
  'advanced-wealth-calculator': (props) => <AdvancedWealthCalculator {...props} />,
};
