import type { ToolGuide, ToolGuideMap } from './types';
import { filesCodeTimeGuides } from './files-code-time';
import { healthEducationGuides } from './health-education';
import { homeVehicleGuides } from './home-vehicle';
import { moneyBusinessGuides } from './money-business';

export const TOOL_GUIDES: ToolGuideMap = {
  ...healthEducationGuides,
  ...moneyBusinessGuides,
  ...homeVehicleGuides,
  ...filesCodeTimeGuides,
};

export function getToolGuide(toolId: string): ToolGuide | undefined {
  return TOOL_GUIDES[toolId];
}
