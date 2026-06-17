import { defineToolTests } from '@/test-utils/tool-test-factory';
import FlightJetlagOptimizer from './FlightJetlagOptimizer';

defineToolTests({
  Component: FlightJetlagOptimizer,
  toolId: 'flight-jetlag-optimizer',
});
