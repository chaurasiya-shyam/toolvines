import { defineToolTests } from '@/test-utils/tool-test-factory';
import EducationCalculators from './EducationCalculators';

defineToolTests({
  Component: EducationCalculators,
  toolId: 'marks-percentage-calculator',
});
