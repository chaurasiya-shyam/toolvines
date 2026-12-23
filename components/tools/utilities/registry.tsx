'use client';

import dynamic from 'next/dynamic';
import { ClientOnly } from '@/components/ui/ClientOnly';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const TemperatureConverter = dynamic(() => import('@/components/tools/utilities/TemperatureConverter'));
const WorldClock = dynamic(() => import('@/components/tools/utilities/WorldClock'));
const MeetingTimezoneCoordinator = dynamic(() => import('@/components/tools/utilities/MeetingTimezoneCoordinator'));
const UnixTimestampConverter = dynamic(() => import('@/components/tools/utilities/UnixTimestampConverter'));
const BatchTimestampConverter = dynamic(() => import('@/components/tools/utilities/BatchTimestampConverter'));
const BusinessDaysCalculator = dynamic(() => import('@/components/tools/utilities/BusinessDaysCalculator'));
const DaysCountdownTimer = dynamic(() => import('@/components/tools/utilities/DaysCountdownTimer'));
const TimeDurationCalculator = dynamic(() => import('@/components/tools/utilities/TimeDurationCalculator'));
const MilitaryTimeConverter = dynamic(() => import('@/components/tools/utilities/MilitaryTimeConverter'));
const LeapYearChecker = dynamic(() => import('@/components/tools/utilities/LeapYearChecker'));
const WeekNumberFinder = dynamic(() => import('@/components/tools/utilities/WeekNumberFinder'));
const TimecardCalculator = dynamic(() => import('@/components/tools/utilities/TimecardCalculator'));
const FlightJetlagOptimizer = dynamic(() => import('@/components/tools/utilities/FlightJetlagOptimizer'));
const HijriGregorianConverter = dynamic(() => import('@/components/tools/utilities/HijriGregorianConverter'));
const DecimalTimeConverter = dynamic(() => import('@/components/tools/utilities/DecimalTimeConverter'));
const ConversionEngine = dynamic(() => import('@/components/tools/utilities/ConversionEngine'));
const CurrencyConverter = dynamic(() => import('@/components/tools/utilities/CurrencyConverter'));
const SatelliteTracker = dynamic(() => import('@/components/tools/utilities/SatelliteTracker'), { ssr: false });
const RandomCuriosityGenerator = dynamic(() => import('@/components/tools/utilities/RandomCuriosityGenerator'));

const BirthdayUniverseExplorer = dynamic(() => import('@/components/tools/space/BirthdayUniverseExplorer'), { ssr: false });
const SkyAtYourBirth = dynamic(() => import('@/components/tools/space/SkyAtYourBirth'), { ssr: false });
const SolarSystemExplorer = dynamic(() => import('@/components/tools/space/SolarSystemExplorer'), { ssr: false });
const RocketLaunchSimulator = dynamic(() => import('@/components/tools/space/RocketLaunchSimulator'), { ssr: false });

const EarthDayNightSimulator = dynamic(() => import('@/components/tools/earth/EarthDayNightSimulator'), { ssr: false });
const AntipodeFinder = dynamic(() => import('@/components/tools/earth/AntipodeFinder'), { ssr: false });
const InternetRouteSimulator = dynamic(() => import('@/components/tools/earth/InternetRouteSimulator'), { ssr: false });
const FloodSimulator = dynamic(() => import('@/components/tools/earth/FloodSimulator'), { ssr: false });
const WorldPopulationSimulator = dynamic(() => import('@/components/tools/earth/WorldPopulationSimulator'), { ssr: false });
const WhatIfTemplate = dynamic(() => import('@/components/tools/earth/WhatIfTemplate'), { ssr: false });
const CountryStatsEngine = dynamic(() => import('@/components/tools/earth/CountryStatsEngine'), { ssr: false });

export const utilityToolRenderers: ToolRendererMap = {
  'temperature-converter': () => <ClientOnly><TemperatureConverter /></ClientOnly>,
  'world-clock': () => <WorldClock />,
  'meeting-timezone-coordinator': () => <ClientOnly><MeetingTimezoneCoordinator /></ClientOnly>,
  'unix-timestamp-converter': () => <ClientOnly><UnixTimestampConverter /></ClientOnly>,
  'batch-timestamp-converter': () => <BatchTimestampConverter />,
  'business-days-calculator': () => <ClientOnly><BusinessDaysCalculator /></ClientOnly>,
  'days-countdown-timer': () => <ClientOnly><DaysCountdownTimer /></ClientOnly>,
  'time-duration-calculator': () => <ClientOnly><TimeDurationCalculator /></ClientOnly>,
  'military-time-converter': () => <MilitaryTimeConverter />,
  'leap-year-checker': () => <ClientOnly><LeapYearChecker /></ClientOnly>,
  'week-number-finder': () => <ClientOnly><WeekNumberFinder /></ClientOnly>,
  'timecard-calculator': () => <ClientOnly><TimecardCalculator /></ClientOnly>,
  'flight-jetlag-optimizer': () => <ClientOnly><FlightJetlagOptimizer /></ClientOnly>,
  'hijri-gregorian-converter': () => <ClientOnly><HijriGregorianConverter /></ClientOnly>,
  'decimal-time-converter': () => <DecimalTimeConverter />,
  'length-converter': (props) => <ConversionEngine {...props} />,
  'weight-converter': (props) => <ConversionEngine {...props} />,
  'volume-converter': (props) => <ConversionEngine {...props} />,
  'speed-converter': (props) => <ConversionEngine {...props} />,
  'pressure-converter': (props) => <ConversionEngine {...props} />,
  'energy-converter': (props) => <ConversionEngine {...props} />,
  'power-converter': (props) => <ConversionEngine {...props} />,
  'torque-converter': (props) => <ConversionEngine {...props} />,
  'density-converter': (props) => <ConversionEngine {...props} />,
  'fuel-economy-converter': (props) => <ConversionEngine {...props} />,
  'data-storage-converter': (props) => <ConversionEngine {...props} />,
  'frequency-converter': (props) => <ConversionEngine {...props} />,
  'angle-converter': (props) => <ConversionEngine {...props} />,
  'area-converter': (props) => <ConversionEngine {...props} />,
  'currency-converter': () => <ClientOnly><CurrencyConverter /></ClientOnly>,
  'satellite-tracker': () => <SatelliteTracker />,
  'random-curiosity-generator': () => <ClientOnly><RandomCuriosityGenerator /></ClientOnly>,
  'birthday-universe-explorer': () => <BirthdayUniverseExplorer />,
  'sky-at-your-birth': () => <SkyAtYourBirth />,
  'solar-system-explorer': () => <SolarSystemExplorer />,
  'rocket-launch-simulator': () => <RocketLaunchSimulator />,
  'earth-day-night-simulator': () => <EarthDayNightSimulator />,
  'antipode-finder': () => <AntipodeFinder />,
  'internet-route-simulator': () => <InternetRouteSimulator />,
  'flood-simulator': (props) => <FloodSimulator {...props} />,
  'world-population-simulator': (props) => <WorldPopulationSimulator {...props} />,
  'country-stats': (props) => <CountryStatsEngine {...props} />,
  'what-if-earth-stopped-spinning': (props) => <WhatIfTemplate scenario="stopped-spinning" {...props} />,
  'what-if-moon-disappeared': (props) => <WhatIfTemplate scenario="moon-disappeared" {...props} />,
  'what-if-gravity-doubled': (props) => <WhatIfTemplate scenario="gravity-doubled" {...props} />,
  'what-if-earth-was-twice-bigger': (props) => <WhatIfTemplate scenario="earth-twice-bigger" {...props} />,
  'what-if-humans-lived-200-years': (props) => <WhatIfTemplate scenario="lived-200-years" {...props} />,
  'what-if-dinosaurs-never-went-extinct': (props) => <WhatIfTemplate scenario="dinosaurs-never-went-extinct" {...props} />,
};
