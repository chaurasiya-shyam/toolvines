import { defineToolTests } from '@/test-utils/tool-test-factory';
import InternetRouteSimulator from './InternetRouteSimulator';

defineToolTests({
  Component: InternetRouteSimulator,
  toolId: 'internet-route-simulator',
});
