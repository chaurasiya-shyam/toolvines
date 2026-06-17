import { defineToolTests } from '@/test-utils/tool-test-factory';
import MeetingTimezoneCoordinator from './MeetingTimezoneCoordinator';

defineToolTests({
  Component: MeetingTimezoneCoordinator,
  toolId: 'meeting-timezone-coordinator',
});
