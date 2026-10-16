<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import AMapLoader from '@amap/amap-jsapi-loader';
import { useCopy } from '@/composable/copy';
import CInputText from '@/ui/c-input-text/c-input-text.vue';
import CButton from '@/ui/c-button/c-button.vue';

// 引入高德地图API（如果尚未引入）
declare global {
  interface Window {
    AMap: any
  }
}

const { t } = useI18n();

// 响应式数据
const coordinatesInput = ref('');
const coordinateSystem = ref('WGS84');
const mapContainerRef = ref<HTMLDivElement>();
const placeSearchGroupRef = ref<HTMLDivElement>();
const clickedCoordinates = ref<{ WGS84: { lng: number; lat: number }; GCJ02: { lng: number; lat: number }; BD09: { lng: number; lat: number } } | null>(null);

// 地点搜索相关状态
const placeSearchQuery = ref('');
const suggestions = ref<any[]>([]);
const showSuggestions = ref(false);
const activeSuggestionIndex = ref(-1);
const showNoResults = ref(false);
const searchError = ref('');
const isSearching = ref(false);
let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

// 提示栏最大显示数量
const MAX_SUGGESTIONS = 10;

// 过滤后的提示列表（限制最大数量，优化渲染性能）
const filteredSuggestions = computed(() => suggestions.value.slice(0, MAX_SUGGESTIONS));

// 坐标值计算属性
const wgs84CoordinateString = computed(() => {
  if (!clickedCoordinates.value) {
    return '';
  }
  const coord = clickedCoordinates.value.WGS84;
  return `${coord.lng.toFixed(6)},${coord.lat.toFixed(6)}`;
});

const gcj02CoordinateString = computed(() => {
  if (!clickedCoordinates.value) {
    return '';
  }
  const coord = clickedCoordinates.value.GCJ02;
  return `${coord.lng.toFixed(6)},${coord.lat.toFixed(6)}`;
});

const bd09CoordinateString = computed(() => {
  if (!clickedCoordinates.value) {
    return '';
  }
  const coord = clickedCoordinates.value.BD09;
  return `${coord.lng.toFixed(6)},${coord.lat.toFixed(6)}`;
});

// 定义复制功能
const { copy: copyWGS84 } = useCopy({
  source: wgs84CoordinateString,
  text: t('tools.geolocation-marker.copySuccessNotificationWGS84'),
});
const { copy: copyGCJ02 } = useCopy({
  source: gcj02CoordinateString,
  text: t('tools.geolocation-marker.copySuccessNotificationGCJ02'),
});
const { copy: copyBD09 } = useCopy({
  source: bd09CoordinateString,
  text: t('tools.geolocation-marker.copySuccessNotificationBD09'),
});

let mapInstance: any = null;
let markerInstance: any = null;
let clickMarker: any = null; // 地图点击产生的标记

// 蓝色 pin 标记的 SVG 图标内容（与 excel-geolocation-marker 工具保持一致）
const BLUE_PIN_SVG = `<div style="width:28px;height:40px;display:flex;align-items:flex-end;justify-content:center;">
  <svg width="28" height="40" viewBox="0 0 28 40" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
    <path d="M14 0C6.27 0 0 6.27 0 14c0 9.5 14 26 14 26s14-16.5 14-26C28 6.27 21.73 0 14 0z" fill="#409eff" stroke="#fff" stroke-width="2"/>
    <circle cx="14" cy="14" r="5" fill="#fff"/>
  </svg>
</div>`;

// 通用复制坐标函数
function copyCoordinate(coordinateType: 'WGS84' | 'GCJ02' | 'BD09') {
  switch (coordinateType) {
    case 'WGS84':
      copyWGS84();
      break;
    case 'GCJ02':
      copyGCJ02();
      break;
    case 'BD09':
      copyBD09();
      break;
  }
}

// 坐标转换函数（WGS84 -> GCJ02）
function wgs84togcj02(lng: number, lat: number) {
  const ee = 0.006693421622965943;
  const a = 6378245.0;

  if (outOfChina(lat, lng)) {
    return [lng, lat];
  }

  let dLat = transformLat(lng - 105.0, lat - 35.0);
  let dLon = transformLon(lng - 105.0, lat - 35.0);
  const radLat = (lat / 180.0) * Math.PI;
  let magic = Math.sin(radLat);
  magic = 1 - ee * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  dLat = (dLat * 180.0) / (((a * (1 - ee)) / (magic * sqrtMagic)) * Math.PI);
  dLon = (dLon * 180.0) / ((a / sqrtMagic) * Math.cos(radLat) * Math.PI);
  const mgLat = lat + dLat;
  const mgLon = lng + dLon;
  return [mgLon, mgLat];
}

// 坐标转换函数（GCJ02 -> WGS84）
function gcj02towgs84(lng: number, lat: number) {
  const d = wgs84togcj02(lng, lat);
  const lngX = lng * 2 - d[0];
  const latY = lat * 2 - d[1];
  return [lngX, latY];
}

// 坐标转换函数（GCJ02 -> BD09）
function gcj02tobd09(lng: number, lat: number) {
  const xPi = (Math.PI * 3000.0) / 180.0;
  const z = Math.sqrt(lng * lng + lat * lat) + 0.00002 * Math.sin(lat * xPi);
  const theta = Math.atan2(lat, lng) + 0.00003 * Math.cos(lng * xPi);
  const bd_lng = z * Math.cos(theta) + 0.004686;
  const bd_lat = z * Math.sin(theta) + 0.006014;
  return [bd_lng, bd_lat];
}

// 坐标转换函数（BD09 -> GCJ02）
function bd09togcj02(lng: number, lat: number) {
  const xPi = (Math.PI * 3000.0) / 180.0;
  const x = lng - 0.0065;
  const y = lat - 0.006;
  const z = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * xPi);
  const theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * xPi);
  const gg_lng = z * Math.cos(theta);
  const gg_lat = z * Math.sin(theta);
  return [gg_lng, gg_lat];
}

// 坐标转换函数（BD09 -> WGS84）
function bd09towgs84(lng: number, lat: number) {
  const gcj02 = bd09togcj02(lng, lat);
  return gcj02towgs84(gcj02[0], gcj02[1]);
}

// 坐标转换函数（WGS84 -> BD09）
function wgs84tobd09(lng: number, lat: number) {
  const gcj02 = wgs84togcj02(lng, lat);
  return gcj02tobd09(gcj02[0], gcj02[1]);
}

// 辅助函数：判断是否在中国范围内
function outOfChina(lat: number, lng: number) {
  return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
}

// 辅助转换函数
function transformLat(x: number, y: number) {
  let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  ret += ((20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(y * Math.PI) + 40.0 * Math.sin((y / 3.0) * Math.PI)) * 2.0) / 3.0;
  ret += ((160.0 * Math.sin((y / 12.0) * Math.PI) + 320 * Math.sin((y * Math.PI) / 30.0)) * 2.0) / 3.0;
  return ret;
}

function transformLon(x: number, y: number) {
  let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.06 * Math.sqrt(Math.abs(x));
  ret += ((20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(x * Math.PI) + 40.0 * Math.sin((x / 3.0) * Math.PI)) * 2.0) / 3.0;
  ret += ((150.0 * Math.sin((x / 12.0) * Math.PI) + 300.0 * Math.sin((x / 30.0) * Math.PI)) * 2.0) / 3.0;
  return ret;
}

// 统一坐标转换函数
function convertCoordinate(lng: number, lat: number, from: string, to: string) {
  if (from === to) {
    return [lng, lat];
  }

  // 将输入的坐标转换为WGS84作为中间格式
  let wgsLng = lng;
  let wgsLat = lat;

  if (from === 'GCJ02') {
    [wgsLng, wgsLat] = gcj02towgs84(lng, lat);
  }
  else if (from === 'BD09') {
    [wgsLng, wgsLat] = bd09towgs84(lng, lat);
  }

  // 将WGS84转换为目标坐标系
  if (to === 'GCJ02') {
    return wgs84togcj02(wgsLng, wgsLat);
  }
  else if (to === 'BD09') {
    return wgs84tobd09(wgsLng, wgsLat);
  }
  else {
    return [wgsLng, wgsLat]; // 返回WGS84
  }
}

// 初始化地图
function initMap() {
  if (!window.AMap) {
    console.error('高德地图API未加载');
    return;
  }

  // 首先创建地图实例
  mapInstance = new window.AMap.Map(mapContainerRef.value, {
    zoom: 4,
    center: [108.946869, 34.260073], // 临时中心点
    mapStyle: 'amap://styles/normal',
    resizeEnable: true,
  });

  // 使用浏览器原生 Geolocation API 获取用户位置
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        // 成功获取用户位置，以用户位置为中心显示2公里范围
        const { latitude, longitude } = position.coords;
        mapInstance.setZoomAndCenter(15, [longitude, latitude]);
      },
      (error) => {
        // 获取用户位置失败，使用默认位置（北京故宫）
        console.warn('无法获取用户当前位置，使用默认位置:', error.message);
        mapInstance.setZoomAndCenter(15, [116.3972, 39.9181]);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  }
  else {
    // 如果浏览器不支持Geolocation API，则使用默认位置
    console.warn('浏览器不支持Geolocation API，使用默认位置');
    mapInstance.setZoomAndCenter(15, [116.3972, 39.9181]);
  }

  // 添加比例尺插件
  window.AMap.plugin(['AMap.Scale'], () => {
    const scale = new window.AMap.Scale();
    mapInstance.addControl(scale);
  });

  // 添加鹰眼图插件
  window.AMap.plugin(['AMap.HawkEye'], () => {
    const hawkEye = new window.AMap.HawkEye({ autoMove: true });
    mapInstance.addControl(hawkEye);
  });

  // 添加地图点击事件监听器
  mapInstance.on('click', (event: any) => {
    // 点击地图空白区域时关闭地点提示栏
    closeSuggestions();
    // event.lnglat.lng 和 event.lnglat.lat 是点击位置的GCJ02坐标
    const gcj02Lng = event.lnglat.lng;
    const gcj02Lat = event.lnglat.lat;

    // 将GCJ02坐标转换为其他坐标系
    const wgs84Coords = convertCoordinate(gcj02Lng, gcj02Lat, 'GCJ02', 'WGS84');
    const bd09Coords = convertCoordinate(gcj02Lng, gcj02Lat, 'GCJ02', 'BD09');

    // 存储点击的坐标结果
    clickedCoordinates.value = {
      WGS84: { lng: wgs84Coords[0], lat: wgs84Coords[1] },
      GCJ02: { lng: gcj02Lng, lat: gcj02Lat },
      BD09: { lng: bd09Coords[0], lat: bd09Coords[1] },
    };

    // 互斥逻辑：点击地图时移除搜索/定位产生的标记，确保地图上只保留一个标记
    if (markerInstance) {
      mapInstance.remove(markerInstance);
      markerInstance = null;
    }

    // 移除之前创建的点击标记（如果存在）
    if (clickMarker) {
      mapInstance.remove(clickMarker);
    }

    // 在点击位置添加蓝色 pin 标记
    clickMarker = new window.AMap.Marker({
      position: [gcj02Lng, gcj02Lat],
      content: BLUE_PIN_SVG,
      anchor: 'bottom-center',
      title: `点击位置: ${gcj02Lng.toFixed(6)}, ${gcj02Lat.toFixed(6)}`,
    });

    // 添加标记到地图
    mapInstance.add(clickMarker);
  });
}

// 解析坐标输入
function parseCoordinates(): [number, number] | null {
  if (!coordinatesInput.value) {
    alert(t('tools.geolocation-marker.coordinatesRequired'));
    return null;
  }

  // 支持多种格式："lng,lat", "lng lat", "lng|lat" 等
  const parts = coordinatesInput.value.split(/[,，|\s]+/).filter(part => part.trim() !== '');

  if (parts.length !== 2) {
    alert(t('tools.geolocation-marker.invalidCoordinates'));
    return null;
  }

  const lng = Number.parseFloat(parts[0].trim());
  const lat = Number.parseFloat(parts[1].trim());

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    alert(t('tools.geolocation-marker.invalidCoordinates'));
    return null;
  }

  // 验证坐标范围
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    alert(t('tools.geolocation-marker.coordinatesOutOfRange'));
    return null;
  }

  return [lng, lat];
}

// 在地图上定位
function parseAndLocateOnMap() {
  const coords = parseCoordinates();
  if (!coords) {
    return;
  }

  const [lng, lat] = coords;

  // 高德地图使用GCJ02坐标系，将输入的坐标转换为GCJ02用于地图显示
  const targetCoords = convertCoordinate(lng, lat, coordinateSystem.value, 'GCJ02');
  const targetLng = targetCoords[0];
  const targetLat = targetCoords[1];

  // 互斥逻辑：输入坐标定位时移除点击产生的标记，确保地图上只保留一个标记
  if (clickMarker) {
    mapInstance.remove(clickMarker);
    clickMarker = null;
  }

  // 移除之前的标记
  if (markerInstance) {
    mapInstance.remove(markerInstance);
  }

  // 设置地图中心点和缩放级别（约500米范围）
  mapInstance.setZoomAndCenter(16, [targetLng, targetLat]);

  // 创建蓝色 pin 标记
  markerInstance = new window.AMap.Marker({
    position: [targetLng, targetLat],
    content: BLUE_PIN_SVG,
    anchor: 'bottom-center',
    title: `${targetLng}, ${targetLat}`,
  });

  // 添加标记到地图
  mapInstance.add(markerInstance);
}

// 设置坐标系
function setCoordinateSystem(system: string) {
  coordinateSystem.value = system;
}

// ============ 地点搜索与定位功能 ============

// 关键词高亮（避免 XSS，仅对文本节点进行转义后高亮）
function escapeHtml(str: string) {
  if (!str) {
    return '';
  }
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function highlightKeyword(name: string) {
  const safeName = escapeHtml(name);
  const keyword = placeSearchQuery.value.trim();
  if (!keyword) {
    return safeName;
  }
  const safeKeyword = escapeHtml(keyword);
  // 转义正则特殊字符
  const escaped = safeKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const reg = new RegExp(`(${escaped})`, 'gi');
  return safeName.replace(reg, '<em class="suggestion-highlight">$1</em>');
}

// 防抖搜索：监听输入变化，300ms 内仅触发一次请求
function handleSearchInput(newQuery: string) {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = null;
  }
  // 重置键盘选中索引与错误提示
  activeSuggestionIndex.value = -1;
  searchError.value = '';

  const query = newQuery.trim();
  if (!query) {
    suggestions.value = [];
    showSuggestions.value = false;
    showNoResults.value = false;
    isSearching.value = false;
    return;
  }

  // 显示下拉框，进入"搜索中"状态
  showSuggestions.value = true;
  showNoResults.value = false;
  isSearching.value = true;

  searchDebounceTimer = setTimeout(() => {
    performSearch(query);
  }, 300);
}

// 获取地图当前中心点所在的城市（用于 AutoComplete 城市优先级排序，对齐高德首页行为）
// 返回城市名（如"北京"）或空字符串。使用 Geocoder 反向地理编码。
function getMapCenterCity(): Promise<string> {
  return new Promise((resolve) => {
    if (!window.AMap || !mapInstance || typeof mapInstance.getCenter !== 'function') {
      resolve('');
      return;
    }
    const geocoder = new window.AMap.Geocoder();
    const center = mapInstance.getCenter();
    geocoder.getAddress(center, (status: string, result: any) => {
      if (status === 'complete' && result && result.regeocode && result.regeocode.addressComponent) {
        // 城市字段：直辖市是空字符串（用 province 替代），其他城市返回城市名
        const comp = result.regeocode.addressComponent;
        const city = comp.city || comp.province || '';
        resolve(city.replace(/[省市自治区特别行政区]$/, '') || '');
      }
      else {
        resolve('');
      }
    });
  });
}

// 创建 AutoComplete 实例：用地图中心所在城市做优先级（不硬限制），对齐高德首页行为
function createAutoComplete(city: string) {
  if (!window.AMap) {
    return null;
  }
  return new window.AMap.AutoComplete({
    city: city || '', // 城市优先级：该城市内的结果排在前面；空则全国
    datatype: 'all', // POI、公交、行政区等混合
    citylimit: false, // 不硬限制，只做优先级排序
  });
}

// 将 AutoComplete tips 统一映射为提示项结构
function normalizeTips(tips: any[]) {
  return tips
    .filter((tip: any) => tip && tip.location && (tip.location.lng || tip.location.getLng?.()))
    .map((tip: any, idx: number) => ({
      ...tip,
      lng: tip.location.lng ?? tip.location.getLng?.(),
      lat: tip.location.lat ?? tip.location.getLat?.(),
      uid: tip.uid || `${tip.name}-${idx}`,
      district: tip.district || tip.address || [tip.province, tip.city, tip.adcode].filter(Boolean).join(''),
    }));
}

// 执行搜索：以地图中心点所在城市为优先级搜索，无结果时全国兜底
// 这是高德首页 ditu.amap.com 的真实行为：同城优先 + 全国匹配
async function performSearch(query: string) {
  if (!window.AMap) {
    isSearching.value = false;
    searchError.value = t('tools.geolocation-marker.searchError');
    return;
  }

  const run = (city: string) => {
    const instance = createAutoComplete(city);
    if (!instance) {
      isSearching.value = false;
      searchError.value = t('tools.geolocation-marker.searchError');
      return;
    }
    isSearching.value = true;
    instance.search(query, (status: string, result: any) => {
      isSearching.value = false;
      if (status === 'complete' && result && result.tips) {
        const validTips = normalizeTips(result.tips);
        if (validTips.length > 0) {
          suggestions.value = validTips;
          showSuggestions.value = true;
          showNoResults.value = false;
          activeSuggestionIndex.value = -1;
          return;
        }
      }
      // 城市级无结果 → 全国兜底（去掉 city 限制）
      if (city) {
        run('');
        return;
      }
      suggestions.value = [];
      showSuggestions.value = true;
      showNoResults.value = true;
    });
  };

  // 先反地理编码拿到地图中心所在城市，再以该城市为优先级搜索
  const city = await getMapCenterCity();
  if (typeof window.AMap.AutoComplete === 'function') {
    run(city);
  }
  else {
    window.AMap.plugin('AMap.AutoComplete', () => run(city));
  }
}

// 键盘事件：上下键选择、回车确认、ESC 关闭
function handleSearchKeydown(event: KeyboardEvent) {
  // ESC 关闭提示栏
  if (event.key === 'Escape') {
    event.preventDefault();
    showSuggestions.value = false;
    return;
  }

  const hasItems = showSuggestions.value && filteredSuggestions.value.length > 0;

  if (event.key === 'ArrowDown') {
    if (!hasItems) {
      return;
    }
    event.preventDefault();
    activeSuggestionIndex.value
      = (activeSuggestionIndex.value + 1) % filteredSuggestions.value.length;
    return;
  }

  if (event.key === 'ArrowUp') {
    if (!hasItems) {
      return;
    }
    event.preventDefault();
    activeSuggestionIndex.value
      = activeSuggestionIndex.value <= 0
        ? filteredSuggestions.value.length - 1
        : activeSuggestionIndex.value - 1;
    return;
  }

  if (event.key === 'Enter') {
    event.preventDefault();
    // 优先选择当前键盘选中的提示项
    if (activeSuggestionIndex.value >= 0 && hasItems) {
      selectSuggestion(filteredSuggestions.value[activeSuggestionIndex.value]);
    }
    else {
      searchAndLocate();
    }
  }
}

// 选中提示项：填充输入框并平滑跳转
function selectSuggestion(suggestion: any) {
  if (!suggestion) {
    return;
  }
  const lng = suggestion.lng ?? suggestion.location?.lng;
  const lat = suggestion.lat ?? suggestion.location?.lat;
  placeSearchQuery.value = suggestion.name || placeSearchQuery.value;
  showSuggestions.value = false;
  showNoResults.value = false;
  activeSuggestionIndex.value = -1;
  searchError.value = '';

  if (lng && lat) {
    locateOnMapSmoothly(Number(lng), Number(lat), suggestion.name);
  }
  else {
    searchError.value = t('tools.geolocation-marker.placeNotFound');
  }
}

// 平滑跳转地图到指定 GCJ02 经纬度并添加标记
function locateOnMapSmoothly(lng: number, lat: number, label?: string) {
  if (!mapInstance || !window.AMap) {
    return;
  }

  // 互斥逻辑：选择搜索结果时移除点击产生的标记，确保地图上只保留一个标记
  if (clickMarker) {
    mapInstance.remove(clickMarker);
    clickMarker = null;
  }

  // 移除之前创建的定位标记
  if (markerInstance) {
    mapInstance.remove(markerInstance);
    markerInstance = null;
  }

  // 平滑过渡：immediately=false 启用动画，duration 控制时长（毫秒）
  mapInstance.setZoomAndCenter(16, [lng, lat], false, 500);

  markerInstance = new window.AMap.Marker({
    position: [lng, lat],
    content: BLUE_PIN_SVG,
    anchor: 'bottom-center',
    title: label || `${lng.toFixed(6)}, ${lat.toFixed(6)}`,
  });
  mapInstance.add(markerInstance);

  // 将搜索结果坐标（GCJ02）转换为三坐标系并输出到坐标结果面板
  const wgs84Coords = convertCoordinate(lng, lat, 'GCJ02', 'WGS84');
  const bd09Coords = convertCoordinate(lng, lat, 'GCJ02', 'BD09');
  clickedCoordinates.value = {
    WGS84: { lng: wgs84Coords[0], lat: wgs84Coords[1] },
    GCJ02: { lng, lat },
    BD09: { lng: bd09Coords[0], lat: bd09Coords[1] },
  };
}

// 直接输入完整地点名称并确认搜索
async function searchAndLocate() {
  const query = placeSearchQuery.value.trim();
  if (!query) {
    searchError.value = t('tools.geolocation-marker.placeSearchRequired');
    showSuggestions.value = false;
    return;
  }
  searchError.value = '';

  // 若提示栏已有结果，直接使用第一个有效提示项
  if (suggestions.value.length > 0) {
    selectSuggestion(suggestions.value[0]);
    return;
  }

  // 否则按高德首页逻辑：城市优先 + 全国兜底，命中则跳转
  if (!window.AMap) {
    searchError.value = t('tools.geolocation-marker.searchError');
    return;
  }

  const run = (city: string) => {
    const instance = createAutoComplete(city);
    if (!instance) {
      isSearching.value = false;
      searchError.value = t('tools.geolocation-marker.searchError');
      return;
    }
    isSearching.value = true;
    showSuggestions.value = true;
    showNoResults.value = false;
    instance.search(query, (status: string, result: any) => {
      isSearching.value = false;
      if (status === 'complete' && result && result.tips) {
        const validTips = normalizeTips(result.tips);
        const validTip = validTips[0];
        if (validTip) {
          placeSearchQuery.value = validTip.name || query;
          showSuggestions.value = false;
          showNoResults.value = false;
          locateOnMapSmoothly(Number(validTip.lng), Number(validTip.lat), validTip.name);
          return;
        }
      }
      // 城市级无结果 → 全国兜底
      if (city) {
        run('');
        return;
      }
      suggestions.value = [];
      showSuggestions.value = true;
      showNoResults.value = true;
    });
  };

  const city = await getMapCenterCity();
  if (typeof window.AMap.AutoComplete === 'function') {
    run(city);
  }
  else {
    window.AMap.plugin('AMap.AutoComplete', () => run(city));
  }
}

// 关闭提示栏（供地图点击等外部事件调用）
function closeSuggestions() {
  showSuggestions.value = false;
}

// 监听输入框内容变化，触发防抖搜索
watch(placeSearchQuery, (newVal) => {
  handleSearchInput(newVal);
});

// 加载高德地图API
function loadAMapApi() {
  return new Promise<void>((resolve, reject) => {
    try {
      if (window.AMap) {
        resolve();
        return;
      }

      // 检查是否配置了API密钥
      const apiKey = import.meta.env.VITE_AMAP_API_KEY;
      if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
        alert('请先配置高德地图API密钥。在项目根目录创建 .env 文件并添加: VITE_AMAP_API_KEY=your_key_here');
        reject(new Error('未配置高德地图API密钥'));
        return;
      }

      // 配置 JS API 安全密钥（高德 2.0 要求：未配置时地图底图可用，但 AutoComplete/Geocoder 等服务类插件会失败）
      const securityCode = import.meta.env.VITE_AMAP_SECURITY_CODE;
      if (securityCode) {
        (window as any)._AMapSecurityConfig = { securityJsCode: securityCode };
      }

      // 使用高德地图官方的JS API Loader
      AMapLoader.load({
        key: apiKey, // 申请好的Web端开发者Key
        version: '2.0', // 指定要加载的JSAPI的版本
        plugins: ['AMap.Scale', 'AMap.HawkEye', 'AMap.Geocoder', 'AMap.AutoComplete'], // 插件列表
      })
        .then((AMap) => {
        // 将AMap对象挂载到window对象上，以便其他地方可以访问
          window.AMap = AMap;
          resolve();
        })
        .catch((error) => {
          console.error('高德地图API加载失败:', error);
          reject(new Error('高德地图API加载失败，请检查网络连接或API密钥是否有效'));
        });
    }
    catch (error) {
      console.error('Error loading AMap API:', error);
      reject(error);
    }
  });
}

onMounted(async () => {
  try {
    await loadAMapApi();
    initMap();
  }
  catch (error) {
    console.error('地图初始化失败:', error);
  }
});

onUnmounted(() => {
  // 清理防抖定时器，避免组件卸载后触发状态更新
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = null;
  }
  if (mapInstance) {
    mapInstance.destroy();
  }
});
</script>

<template>
  <div class="geolocation-marker-container">
    <div id="geolocation-map" ref="mapContainerRef" class="map-container">
      <!-- 地图控件覆盖层（搜索框 + 坐标输入统一在同一面板内） -->
      <div class="map-controls-overlay">
        <!-- 地点搜索框：与坐标输入框使用相同的 c-input-text + c-button 组件模式 -->
        <div ref="placeSearchGroupRef" class="place-search-group">
          <div class="search-input-row">
            <CInputText
              v-model:value="placeSearchQuery"
              :placeholder="t('tools.geolocation-marker.placeSearchPlaceholder')"
              class="place-search-input"
              autocomplete="off"
              raw-text
              clearable
              @keydown="handleSearchKeydown"
            />
            <CButton type="primary" size="small" @click="searchAndLocate">
              {{ t('tools.geolocation-marker.searchButton') }}
            </CButton>
          </div>

          <!-- 地点提示下拉框 -->
          <div v-if="showSuggestions" class="suggestions-dropdown">
            <div v-if="isSearching" class="search-status-tip">
              {{ t('tools.geolocation-marker.searching') }}
            </div>
            <template v-else-if="filteredSuggestions.length > 0">
              <div
                v-for="(suggestion, index) in filteredSuggestions"
                :key="suggestion.uid || index"
                class="suggestion-item"
                :class="{ 'suggestion-active': index === activeSuggestionIndex }"
                @click="selectSuggestion(suggestion)"
                @mouseenter="activeSuggestionIndex = index"
              >
                <div class="suggestion-name" v-html="highlightKeyword(suggestion.name)" />
                <div v-if="suggestion.district" class="suggestion-district">
                  {{ suggestion.district }}
                </div>
              </div>
            </template>
            <div v-else-if="showNoResults" class="search-status-tip">
              {{ t('tools.geolocation-marker.noResults') }}
            </div>
          </div>

          <div v-if="searchError" class="search-error-tip">
            {{ searchError }}
          </div>
        </div>

        <div class="coordinates-input-group">
          <CInputText
            v-model:value="coordinatesInput"
            :placeholder="t('tools.geolocation-marker.coordinatesPlaceholder')"
            class="coordinate-input"
            @keydown.enter="parseAndLocateOnMap"
          />
          <div class="coordinate-system-buttons">
            <CButton
              :type="coordinateSystem === 'WGS84' ? 'primary' : 'default'"
              size="small"
              @click="setCoordinateSystem('WGS84')"
            >
              {{ t('tools.geolocation-marker.wgs84Label') }}
            </CButton>
            <CButton
              :type="coordinateSystem === 'GCJ02' ? 'primary' : 'default'"
              size="small"
              @click="setCoordinateSystem('GCJ02')"
            >
              {{ t('tools.geolocation-marker.gcj02Label') }}
            </CButton>
            <CButton
              :type="coordinateSystem === 'BD09' ? 'primary' : 'default'"
              size="small"
              @click="setCoordinateSystem('BD09')"
            >
              {{ t('tools.geolocation-marker.bd09Label') }}
            </CButton>
          </div>
          <CButton type="primary" size="small" @click="parseAndLocateOnMap">
            {{ t('tools.geolocation-marker.locateButton') }}
          </CButton>
        </div>

        <!-- 点击坐标结果显示区域 -->
        <div v-if="clickedCoordinates" class="clicked-coordinates-result">
          <h4>{{ t('tools.geolocation-marker.clickResultTitle') }}</h4>
          <div class="coordinate-item">
            <span class="coordinate-label">WGS84:</span>
            <div class="coordinate-value-with-button">
              <span class="coordinate-value">{{ clickedCoordinates.WGS84.lng.toFixed(6) }},{{ clickedCoordinates.WGS84.lat.toFixed(6) }}</span>
              <CButton size="small" class="copy-btn" @click="copyCoordinate('WGS84')">
                {{ t('tools.geolocation-marker.copyButton') }}
              </CButton>
            </div>
          </div>
          <div class="coordinate-item">
            <span class="coordinate-label">GCJ02:</span>
            <div class="coordinate-value-with-button">
              <span class="coordinate-value">{{ clickedCoordinates.GCJ02.lng.toFixed(6) }},{{ clickedCoordinates.GCJ02.lat.toFixed(6) }}</span>
              <CButton size="small" class="copy-btn" @click="copyCoordinate('GCJ02')">
                {{ t('tools.geolocation-marker.copyButton') }}
              </CButton>
            </div>
          </div>
          <div class="coordinate-item">
            <span class="coordinate-label">BD09:</span>
            <div class="coordinate-value-with-button">
              <span class="coordinate-value">{{ clickedCoordinates.BD09.lng.toFixed(6) }},{{ clickedCoordinates.BD09.lat.toFixed(6) }}</span>
              <CButton size="small" class="copy-btn" @click="copyCoordinate('BD09')">
                {{ t('tools.geolocation-marker.copyButton') }}
              </CButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.geolocation-marker-container {
  width: 100%;
  height: calc(100vh - 200px);
  position: relative;
  flex: 1 1 auto !important;
  min-height: auto;
  margin: 0;
  padding: 0;
  overflow: hidden;
  z-index: 0;
}

.map-container {
  width: 100%;
  height: 100%;
  min-height: auto;
  position: relative;
  z-index: 0;
}

.map-container :deep(.amap-container),
.map-container :deep(.amap-maps),
.map-container :deep(.amap-layers) {
  z-index: 0 !important;
}

.map-controls-overlay {
  position: absolute;
  top: 20px;
  left: 20px;
  z-index: 1;
  background: rgba(255, 255, 255, 0.95);
  padding: 15px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  min-width: 300px;
}

/* ============ 地点搜索相关样式（与坐标输入框统一） ============ */
.place-search-group {
  position: relative;
  margin-bottom: 15px;
  padding-bottom: 15px;
  border-bottom: 1px solid #eee;
}

.search-input-row {
  display: flex;
  flex-direction: row;
  gap: 10px;
  align-items: center;
}

.place-search-input {
  flex: 1;
  min-width: 200px;
}

/* 地点提示下拉框：宽度跟随输入框 */
.suggestions-dropdown {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 10;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  max-height: 320px;
  overflow-y: auto;
}

.suggestion-item {
  padding: 8px 12px;
  cursor: pointer;
  border-bottom: 1px solid #f5f5f5;
  transition: background-color 0.15s ease;
}

.suggestion-item:last-child {
  border-bottom: none;
}

.suggestion-item:hover,
.suggestion-item.suggestion-active {
  background-color: #f0f7ff;
}

.suggestion-name {
  font-size: 14px;
  color: #333;
  line-height: 1.4;
  word-break: break-all;
}

.suggestion-name :deep(.suggestion-highlight) {
  color: #2e8b57;
  font-style: normal;
  font-weight: 600;
}

.suggestion-district {
  font-size: 12px;
  color: #999;
  margin-top: 2px;
  line-height: 1.4;
  word-break: break-all;
}

.search-status-tip {
  padding: 10px 12px;
  font-size: 13px;
  color: #999;
  text-align: center;
}

.search-error-tip {
  padding: 8px 12px;
  margin-top: 6px;
  font-size: 12px;
  color: #e74c3c;
  text-align: left;
}

.coordinates-input-group {
  display: flex;
  flex-direction: row;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}

.coordinate-input {
  flex: 1;
  min-width: 200px;
}

.coordinate-system-buttons {
  display: flex;
  gap: 5px;
}

.coordinate-system-buttons .c-button {
  flex: 1;
  min-width: 70px;
}

/* 响应式设计：小屏幕上的优化 */
@media (max-width: 768px) {
  .map-controls-overlay {
    left: 10px;
    right: 10px;
    top: 10px;
    min-width: auto;
  }

  .coordinate-system-buttons {
    flex-wrap: wrap;
  }

  .coordinate-system-buttons .c-button {
    flex: 0 0 calc(33% - 3px);
  }
}

.clicked-coordinates-result {
  margin-top: 15px;
  padding: 10px;
  border-top: 1px solid #eee;
}

.clicked-coordinates-result h4 {
  margin: 0 0 10px 0;
  font-size: 14px;
  font-weight: bold;
}

.coordinate-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 5px;
  font-size: 13px;
}

.coordinate-label {
  font-weight: bold;
  color: #666;
  width: 60px;
}

.coordinate-value {
  color: #333;
  word-break: break-all;
  flex: 1;
  text-align: right;
  margin-right: 10px;
}

.coordinate-value-with-button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: 1;
  width: 100%;
}

.copy-btn {
  flex-shrink: 0;
  margin-left: 10px;
  background-color: #f0f9ff;
  border-color: #b3d8ff;
  color: #2e8b57;
}

.copy-btn:hover {
  background-color: #e1f3ef;
  border-color: #2e8b57;
  color: #2e8b57;
}
</style>
