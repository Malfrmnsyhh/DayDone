import { Module } from '@nestjs/common';
import { CalendarDaysController } from './calendar-days.controller.js';
import { CalendarDaysService } from './calendar-days.service.js';
import { CalendarPeriodsController } from './calendar-periods.controller.js';
import { CalendarPeriodsService } from './calendar-periods.service.js';

@Module({
  controllers: [CalendarPeriodsController, CalendarDaysController],
  providers: [CalendarPeriodsService, CalendarDaysService],
  exports: [CalendarPeriodsService, CalendarDaysService],
})
export class CalendarModule {}
