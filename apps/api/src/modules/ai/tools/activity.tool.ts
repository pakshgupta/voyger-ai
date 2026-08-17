import { Injectable } from '@nestjs/common';
import { ActivityService } from 'src/modules/activity/activity.service';
import { AITool } from './tool.interface';

export interface ActivityToolInput {
  tripDayId: string;
}

@Injectable()
export class ActivityTool implements AITool<ActivityToolInput, unknown> {
  readonly definition = {
    name: 'activities',
    description: 'Retrieves activities planned for a specific trip day.',
  };

  constructor(private readonly activityService: ActivityService) {}

  execute(userId: string, input: ActivityToolInput): Promise<unknown> {
    return this.activityService.findAll(userId, input.tripDayId);
  }
}
