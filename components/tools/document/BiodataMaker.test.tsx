import { defineToolTests } from '@/test-utils/tool-test-factory';
import BiodataMaker from './BiodataMaker';

defineToolTests({
  Component: BiodataMaker,
  toolId: 'biodata-maker',
});
