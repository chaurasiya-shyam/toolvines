import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const HowItWorks = dynamic(() => import('@/components/tools/education/HowItWorks'));

export const educationToolRenderers: ToolRendererMap = {
  'how-internet-works': () => <HowItWorks id="how-internet-works" />,
  'how-https-works': () => <HowItWorks id="how-https-works" />,
  'how-gps-works': () => <HowItWorks id="how-gps-works" />,
  'how-upi-works': () => <HowItWorks id="how-upi-works" />,
  'how-cloud-computing-works': () => <HowItWorks id="how-cloud-computing-works" />,
  'how-banks-create-money': () => <HowItWorks id="how-banks-create-money" />,
};
