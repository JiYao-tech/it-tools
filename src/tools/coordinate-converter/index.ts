import { Location } from '@vicons/tabler';
import { defineTool } from '../tool';
import { translate } from '@/plugins/i18n.plugin';

export const tool = defineTool({
  name: translate('tools.coordinate-converter.title'),
  path: '/coordinate-converter',
  description: translate('tools.coordinate-converter.description'),
  keywords: ['coordinate', 'converter', 'wgs84', 'gcj02', 'bd09', 'latitude', 'longitude', 'location'],
  component: () => import('./coordinate-converter.vue'),
  icon: Location,
  createdAt: new Date('2024-01-01'),
});
