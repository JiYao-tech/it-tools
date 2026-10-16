import { Map } from '@vicons/tabler';
import { defineTool } from '../tool';
import { translate } from '@/plugins/i18n.plugin';

export const tool = defineTool({
  name: translate('tools.geolocation-marker.title'),
  path: '/geolocation-marker',
  description: translate('tools.geolocation-marker.description'),
  keywords: ['geolocation', 'coordinates', 'map', 'wgs84', 'gcj02', 'bd09', 'latitude', 'longitude', 'location', 'marker'],
  component: () => import('./geolocation-marker.vue'),
  icon: Map,
});
