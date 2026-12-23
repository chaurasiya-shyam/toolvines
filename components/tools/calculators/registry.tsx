import dynamic from 'next/dynamic';
import { ClientOnly } from '@/components/ui/ClientOnly';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const AgeCalculator = dynamic(() => import('@/components/tools/calculators/AgeCalculator'));
const BmiCalculator = dynamic(() => import('@/components/tools/calculators/BmiCalculator'));

const HealthFamilyCalculators = dynamic(() => import('@/components/tools/calculators/HealthFamilyCalculators'));
const EducationCalculators = dynamic(() => import('@/components/tools/calculators/EducationCalculators'));
const PercentageCalculator = dynamic(() => import('@/components/tools/calculators/PercentageCalculator'));
const BusinessCreatorCalculators = dynamic(() => import('@/components/tools/calculators/BusinessCreatorCalculators'));
const PropertyConstructionCalculators = dynamic(() => import('@/components/tools/calculators/PropertyConstructionCalculators'));
const RentVsBuySimulator = dynamic(() => import('@/components/tools/calculators/RentVsBuySimulator'));
const VehicleEnergyCalculators = dynamic(() => import('@/components/tools/calculators/VehicleEnergyCalculators'));
const EvVsPetrolSimulator = dynamic(() => import('@/components/tools/calculators/EvVsPetrolSimulator'));
const LifeTimelineSimulator = dynamic(() => import('@/components/tools/calculators/LifeTimelineSimulator'));
const EcommerceCreatorCalculators = dynamic(() => import('@/components/tools/calculators/EcommerceCreatorCalculators'));

export const calculatorToolRenderers: ToolRendererMap = {
  'age-calculator': (props) => <ClientOnly><AgeCalculator {...props} /></ClientOnly>,
  'bmi-calculator': (props) => <BmiCalculator {...props} />,

  // Hub A: Health, Fitness & Family Engine
  'calorie-calculator': (props) => <HealthFamilyCalculators {...props} />,
  'bmr-calculator': (props) => <HealthFamilyCalculators {...props} />,
  'body-fat-calculator': (props) => <HealthFamilyCalculators {...props} />,
  'ideal-weight-calculator': (props) => <HealthFamilyCalculators {...props} />,
  'pregnancy-due-date-calculator': (props) => <ClientOnly><HealthFamilyCalculators {...props} /></ClientOnly>,
  'ovulation-calculator': (props) => <ClientOnly><HealthFamilyCalculators {...props} /></ClientOnly>,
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
  'startup-runway-calculator': (props) => <ClientOnly><BusinessCreatorCalculators {...props} /></ClientOnly>,
  'cac-ltv-calculator': (props) => <BusinessCreatorCalculators {...props} />,
  'saas-pricing-calculator': (props) => <BusinessCreatorCalculators {...props} />,
  'business-valuation-calculator': (props) => <BusinessCreatorCalculators {...props} />,
  'home-loan-emi-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'property-tax-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'rent-vs-buy-calculator': (props) => <RentVsBuySimulator {...props} />,
  'down-payment-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'mortgage-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'rental-yield-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'property-appreciation-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'construction-cost-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'home-renovation-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'interior-cost-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'concrete-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'cement-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'sand-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'brick-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'tile-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'paint-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'steel-weight-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'excavation-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'plaster-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'aggregate-calculator': (props) => <PropertyConstructionCalculators {...props} />,
  'solar-panel-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'battery-backup-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'ups-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'inverter-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'power-consumption-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'kw-to-hp-converter': (props) => <VehicleEnergyCalculators {...props} />,
  'energy-cost-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'ev-charging-cost-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'mileage-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'trip-cost-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'car-loan-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'bike-loan-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'vehicle-depreciation-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'ev-savings-calculator': (props) => <EvVsPetrolSimulator {...props} />,
  'life-timeline-simulator': (props) => <ClientOnly><LifeTimelineSimulator {...props} /></ClientOnly>,
  'road-trip-planner-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'fuel-efficiency-converter': (props) => <VehicleEnergyCalculators {...props} />,
  'car-affordability-calculator': (props) => <VehicleEnergyCalculators {...props} />,
  'amazon-fee-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'flipkart-fee-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'shopify-profit-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'product-margin-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'break-even-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'roi-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'selling-price-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'commission-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'shipping-cost-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'marketplace-fee-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'youtube-thumbnail-downloader': (props) => <EcommerceCreatorCalculators {...props} />,
  'youtube-tag-generator': (props) => <EcommerceCreatorCalculators {...props} />,
  'youtube-title-generator': (props) => <EcommerceCreatorCalculators {...props} />,
  'instagram-engagement-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'tiktok-engagement-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'hashtag-generator': (props) => <EcommerceCreatorCalculators {...props} />,
  'thumbnail-aspect-ratio-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'influencer-rate-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'cpm-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'ctr-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'roas-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'burn-rate-calculator': (props) => <ClientOnly><EcommerceCreatorCalculators {...props} /></ClientOnly>,
  'profit-forecast-calculator': (props) => <EcommerceCreatorCalculators {...props} />,
  'invoice-generator': (props) => <ClientOnly><EcommerceCreatorCalculators {...props} /></ClientOnly>,
  'quote-generator': (props) => <ClientOnly><EcommerceCreatorCalculators {...props} /></ClientOnly>,
  'marks-percentage-calculator': (props) => <EducationCalculators {...props} />,
  'study-hours-calculator': (props) => <EducationCalculators {...props} />,
  'exam-score-predictor': (props) => <EducationCalculators {...props} />,
  'rank-predictor': (props) => <EducationCalculators {...props} />,
  'protein-intake-calculator': (props) => <HealthFamilyCalculators {...props} />,
  'pregnancy-week-calculator': (props) => <ClientOnly><HealthFamilyCalculators {...props} /></ClientOnly>,
};
