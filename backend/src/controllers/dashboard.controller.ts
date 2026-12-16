import { NextFunction, Request, Response } from 'express';
import { dashboardService } from '../services/dashboard.service';

export class DashboardController {
  public async getSummary(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const [summary, activity] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getRecentActivity(),
      ]);

      res.status(200).json({
        success: true,
        data: {
          ...summary,
          ...activity,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const dashboardController = new DashboardController();
