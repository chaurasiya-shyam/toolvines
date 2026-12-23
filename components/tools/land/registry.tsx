import dynamic from 'next/dynamic';
import { ClientOnly } from '@/components/ui/ClientOnly';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const UniversalLandUnitConverter = dynamic(() => import('@/components/tools/land/UniversalLandUnitConverter'));
const BighaStateConverter = dynamic(() => import('@/components/tools/land/BighaStateConverter'));
const LandAreaCalculator = dynamic(() => import('@/components/tools/land/LandAreaCalculator'));
const PropertyConstructionCalculators = dynamic(() => import('@/components/tools/land/PropertyConstructionCalculators'));
const SurveyGisTools = dynamic(() => import('@/components/tools/land/SurveyGisTools'));
const GovernmentRevenueTools = dynamic(() => import('@/components/tools/land/GovernmentRevenueTools'));
const ProfessionalConstructionCalculator = dynamic(() => import('@/components/tools/land/ProfessionalConstructionCalculator'));

export const landToolRenderers: ToolRendererMap = {
  'land-unit-converter': () => <ClientOnly><UniversalLandUnitConverter /></ClientOnly>,
  'bigha-state-converter': () => <BighaStateConverter />,
  'land-area-calculator': () => <LandAreaCalculator />,
  'property-construction-calculators': () => <PropertyConstructionCalculators />,
  'survey-gis-tools': () => <SurveyGisTools />,
  'government-revenue-tools': () => <GovernmentRevenueTools />,
  'professional-construction-calculator': () => <ProfessionalConstructionCalculator />,
};
