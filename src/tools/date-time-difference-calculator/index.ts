import { CalendarTime } from '@vicons/tabler';
import { defineTool } from '../tool';
import { translate } from '@/plugins/i18n.plugin';

export const tool = defineTool({
  name: translate('tools.date-time-difference-calculator.title'),
  path: '/date-time-difference-calculator',
  description: translate('tools.date-time-difference-calculator.description'),
  keywords: ['date', 'time', 'difference', 'calculator', 'date-time', 'diff', 'years', 'months', 'days'],
  component: () => import('./date-time-difference-calculator.vue'),
  icon: CalendarTime,
});
