import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const HowInternetWorks = dynamic(() => import('@/components/tools/education/HowInternetWorks'));
const HowHttpsWorks = dynamic(() => import('@/components/tools/education/HowHttpsWorks'));
const HowGpsWorks = dynamic(() => import('@/components/tools/education/HowGpsWorks'));
const HowUpiWorks = dynamic(() => import('@/components/tools/education/HowUpiWorks'));
const HowCloudComputingWorks = dynamic(() => import('@/components/tools/education/HowCloudComputingWorks'));
const HowBanksCreateMoney = dynamic(() => import('@/components/tools/education/HowBanksCreateMoney'));
const HumanBodyExplorer = dynamic(() => import('@/components/tools/image/HumanBodyExplorer'));
const EarthHistoryTimeline = dynamic(() => import('@/components/tools/education/EarthHistoryTimeline'));

export const educationToolRenderers: ToolRendererMap = {
  'how-internet-works': () => <HowInternetWorks />,
  'how-https-works': () => <HowHttpsWorks />,
  'how-gps-works': () => <HowGpsWorks />,
  'how-upi-works': () => <HowUpiWorks />,
  'how-cloud-computing-works': () => <HowCloudComputingWorks />,
  'how-banks-create-money': () => <HowBanksCreateMoney />,
  'human-body-explorer': (props) => <HumanBodyExplorer {...props} />,
  'earth-history-timeline': () => <EarthHistoryTimeline />,
};

