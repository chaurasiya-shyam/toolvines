import { defineToolTests } from '@/test-utils/tool-test-factory';
import ResumeBuilder from './ResumeBuilder';

defineToolTests({
  Component: ResumeBuilder,
  toolId: 'resume-builder',
});
