import { Location } from '@vicons/tabler';
import { defineTool } from '../tool';
import { translate } from '@/plugins/i18n.plugin';

export const tool = defineTool({
  name: translate('tools.excel-geolocation-marker.title'),
  path: '/excel-geolocation-marker',
  description: translate('tools.excel-geolocation-marker.description'),
  keywords: ['excel', 'geolocation', 'marker', 'map', 'coordinates', 'latitude', 'longitude', 'location'],
  component: () => import('./excel-geolocation-marker.vue'),
  icon: Location,
  createdAt: new Date('2024-12-20'),
});
