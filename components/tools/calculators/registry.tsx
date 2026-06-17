import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const AgeCalculator = dynamic(() => import('@/components/tools/calculators/AgeCalculator'));
const BmiCalculator = dynamic(() => import('@/components/tools/calculators/BmiCalculator'));

const HealthFamilyCalculators = dynamic(() => import('@/components/tools/calculators/HealthFamilyCalculators'));
const EducationCalculators = dynamic(() => import('@/components/tools/calculators/EducationCalculators'));
const BusinessCreatorCalculators = dynamic(() => import('@/components/tools/calculators/BusinessCreatorCalculators'));

export const calculatorToolRenderers: ToolRendererMap = {
  'age-calculator': () => <AgeCalculator />,
  'bmi-calculator': () => <BmiCalculator />,

  // Hub A: Health, Fitness & Family Engine
  'calorie-calculator': (props) => <HealthFamilyCalculators {...props} />,
  'bmr-calculator': (props) => <HealthFamilyCalculators {...props} />,
  'body-fat-calculator': (props) => <HealthFamilyCalculators {...props} />,
  'ideal-weight-calculator': (props) => <HealthFamilyCalculators {...props} />,
  'pregnancy-due-date-calculator': (props) => <HealthFamilyCalculators {...props} />,
  'ovulation-calculator': (props) => <HealthFamilyCalculators {...props} />,
  'water-intake-calculator': (props) => <HealthFamilyCalculators {...props} />,

  // Hub B: Education & Grade Engine
  'gpa-calculator': (props) => <EducationCalculators {...props} />,
  'cgpa-calculator': (props) => <EducationCalculators {...props} />,
  'percentage-calculator': (props) => <EducationCalculators {...props} />,
  'grade-calculator': (props) => <EducationCalculators {...props} />,
  'attendance-calculator': (props) => <EducationCalculators {...props} />,

  // Hub C: Creator & Business Startup Engine
  'youtube-money-calculator': (props) => <BusinessCreatorCalculators {...props} />,
  'electricity-bill-calculator': (props) => <BusinessCreatorCalculators {...props} />,
  'solar-roi-calculator': (props) => <BusinessCreatorCalculators {...props} />,
  'fuel-cost-calculator': (props) => <BusinessCreatorCalculators {...props} />,
  'startup-runway-calculator': (props) => <BusinessCreatorCalculators {...props} />,
  'cac-ltv-calculator': (props) => <BusinessCreatorCalculators {...props} />,
  'saas-pricing-calculator': (props) => <BusinessCreatorCalculators {...props} />,
  'business-valuation-calculator': (props) => <BusinessCreatorCalculators {...props} />,
};
