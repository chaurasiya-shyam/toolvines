import { defineToolTests } from '@/test-utils/tool-test-factory';
import RocketLaunchSimulator from './RocketLaunchSimulator';

defineToolTests({
  Component: RocketLaunchSimulator,
  toolId: 'rocket-launch-simulator',
});
