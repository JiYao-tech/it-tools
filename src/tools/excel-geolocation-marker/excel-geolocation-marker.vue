<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import * as XLSX from 'xlsx';
import AMapLoader from '@amap/amap-jsapi-loader';
import { NCheckbox } from 'naive-ui';
import { useCopy } from '@/composable/copy';
import CCard from '@/ui/c-card/c-card.vue';
import CButton from '@/ui/c-button/c-button.vue';
import CInputText from '@/ui/c-input-text/c-input-text.vue';
import CLabel from '@/ui/c-label/c-label.vue';
import CSelect from '@/ui/c-select/c-select.vue';
import CAlert from '@/ui/c-alert/c-alert.vue';
import IconMdiLoading from '~icons/mdi/loading';
import IconMdiClose from '~icons/mdi/close';
import IconMdiContentCopy from '~icons/mdi/content-copy';
import IconMdiCheck from '~icons/mdi/check';
import IconMdiMapMarker from '~icons/mdi/map-marker';

const { t } = useI18n();

// 响应式数据
const fileInputRef = ref<HTMLInputElement>();
const mapContainerRef = ref<HTMLDivElement>();
const parsedData = ref<any[][]>([]);
const rawData = ref<any[][]>([]); // 存储原始数据
const selectedRows = ref<boolean[]>([]);
const allSelected = ref(false);
const selectedFile = ref<File | null>(null);

// 状态管理
const isLoading = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

// ============ 地点搜索与定位功能 ============
const placeSearchQuery = ref('');
const suggestions = ref<any[]>([]);
const showSuggestions = ref(false);
const activeSuggestionIndex = ref(-1);
const showNoResults = ref(false);
const searchError = ref('');
const isSearching = ref(false);
let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let searchMarker: any = null; // 搜索产生的定位标记
const MAX_SUGGESTIONS = 10;
const filteredSuggestions = computed(() => suggestions.value.slice(0, MAX_SUGGESTIONS));

// 地图定位与点击交互相关状态
const isLocating = ref(false); // 设备定位加载状态
const locatingMessage = ref(''); // 定位状态提示文本
const clickMarker = ref<any>(null); // 地图点击产生的标记
// 点击位置坐标（三坐标系，与 geolocation-marker 工具保持一致）
const clickedCoordinates = ref<{ WGS84: { lng: number; lat: number }; GCJ02: { lng: number; lat: number }; BD09: { lng: number; lat: number } } | null>(null);

// 配置选项
const locationColumn = ref('1'); // 默认第1列
const longitudeColumn = ref('2'); // 默认第2列
const latitudeColumn = ref('3'); // 默认第3列
const startRow = ref('2'); // 默认从第2行开始
const coordinateSystem = ref('WGS84');

// 监听配置选项的变化，当配置变化时重新解析数据
watch([locationColumn, longitudeColumn, latitudeColumn, startRow, coordinateSystem], () => {
  if (rawData.value.length > 0) { // 确保有原始数据才重新解析
    parseDataWithConfig();
  }
}, { deep: true });

// 分页相关
const currentPage = ref(0);
const pageSize = 10;

// 坐标系统选项
const coordinateSystemOptions = [
  { label: 'WGS84', value: 'WGS84' },
  { label: 'GCJ02', value: 'GCJ02' },
  { label: 'BD09', value: 'BD09' },
];

// 计算属性
const locationColumnIndex = computed(() => Number.parseInt(locationColumn.value) - 1);
const longitudeColumnIndex = computed(() => Number.parseInt(longitudeColumn.value) - 1);
const latitudeColumnIndex = computed(() => Number.parseInt(latitudeColumn.value) - 1);

const paginatedData = computed(() => {
  const start = currentPage.value * pageSize;
  const end = start + pageSize;
  return parsedData.value.slice(start, end);
});

const totalPages = computed(() => Math.ceil(parsedData.value.length / pageSize));

// 点击坐标三坐标系字符串（用于复制）
const wgs84CoordinateString = computed(() => {
  if (!clickedCoordinates.value) {
    return '';
  }
  const c = clickedCoordinates.value.WGS84;
  return `${c.lng.toFixed(6)},${c.lat.toFixed(6)}`;
});

const gcj02CoordinateString = computed(() => {
  if (!clickedCoordinates.value) {
    return '';
  }
  const c = clickedCoordinates.value.GCJ02;
  return `${c.lng.toFixed(6)},${c.lat.toFixed(6)}`;
});

const bd09CoordinateString = computed(() => {
  if (!clickedCoordinates.value) {
    return '';
  }
  const c = clickedCoordinates.value.BD09;
  return `${c.lng.toFixed(6)},${c.lat.toFixed(6)}`;
});

const { copy: copyWGS84, isJustCopied: isWGS84Copied } = useCopy({
  source: wgs84CoordinateString,
  text: 'WGS84 坐标已复制',
});
const { copy: copyGCJ02, isJustCopied: isGCJ02Copied } = useCopy({
  source: gcj02CoordinateString,
  text: 'GCJ02 坐标已复制',
});
const { copy: copyBD09, isJustCopied: isBD09Copied } = useCopy({
  source: bd09CoordinateString,
  text: 'BD09 坐标已复制',
});

function copyCoordinate(type: 'WGS84' | 'GCJ02' | 'BD09') {
  switch (type) {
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

// 方法
function triggerFileSelect() {
  const fileInput = document.getElementById('file-upload') as HTMLInputElement;
  if (fileInput) {
    fileInput.click();
  }
}

function clearFileSelection() {
  selectedFile.value = null;
  if (fileInputRef.value) {
    fileInputRef.value.value = ''; // 清空input的值
  }

  // 清空相关数据
  rawData.value = [];
  parsedData.value = [];
  selectedRows.value = [];
  successMessage.value = '';

  // 清空地图标记
  clearMarkers();
}

function handleFileUpload(event: Event) {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    const file = target.files[0];
    selectedFile.value = file;
    processFile(file);
  }
}

function handleDrop(event: DragEvent) {
  event.preventDefault();
  if (event.dataTransfer && event.dataTransfer.files.length > 0) {
    const file = event.dataTransfer.files[0];
    selectedFile.value = file;
    processFile(file);
  }
}

function processFile(file: File) {
  // 重置消息
  errorMessage.value = '';
  successMessage.value = '';
  isLoading.value = true;

  // 检查文件类型
  const fileExtension = file.name.split('.').pop()?.toLowerCase();
  if (!['xls', 'xlsx'].includes(fileExtension || '')) {
    errorMessage.value = t('tools.excelGeolocationMarker.invalidFileType');
    isLoading.value = false;
    return;
  }

  // 检查文件大小（限制为10MB）
  if (file.size > 10 * 1024 * 1024) {
    errorMessage.value = t('tools.excelGeolocationMarker.fileTooLarge');
    isLoading.value = false;
    return;
  }

  const reader = new FileReader();

  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target?.result as ArrayBuffer);
      const workbook = XLSX.read(data, { type: 'array' });

      // 获取第一个工作表
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];

      // 将工作表转换为JSON数组
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      // 存储原始数据
      rawData.value = jsonData as any[][];

      // 重置分页
      currentPage.value = 0;
      selectedRows.value = [];
      allSelected.value = false;

      // 根据配置解析数据
      parseDataWithConfig();

      successMessage.value = t('tools.excelGeolocationMarker.fileProcessedSuccessfully');
      // 在 nextTick 中设置加载结束，确保所有 DOM 更新完成
      nextTick(() => {
        isLoading.value = false;
      });
    }
    catch (error) {
      console.error('Error processing Excel file:', error);
      errorMessage.value = t('tools.excelGeolocationMarker.processingError');
    }
    finally {
      // 确保在任何情况下都结束加载状态
      if (isLoading.value) {
        isLoading.value = false;
      }
    }
  };

  reader.onerror = () => {
    errorMessage.value = t('tools.excelGeolocationMarker.readFileError');
    isLoading.value = false;
  };

  reader.readAsArrayBuffer(file);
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

// 地图实例与标记相关函数
let mapInstance: any = null;
const markers = ref<any[]>([]);

function clearMarkers() {
  try {
    // 清除普通标记
    if (mapInstance && markers.value.length > 0) {
      mapInstance.remove(markers.value);
    }
    markers.value = [];
  }
  catch (error) {
    console.error('Error clearing markers:', error);
  }
}

function addMarkersToMap() {
  try {
    // 先清除之前的标记
    clearMarkers();

    if (!mapInstance) {
      return;
    }

    // 创建标记数据数组
    const markerDataList: any[] = [];

    // 遍历选中的行，收集标记数据
    selectedRows.value.forEach((selected, rowIndex) => {
      if (selected && rowIndex < parsedData.value.length) {
        const row = parsedData.value[rowIndex];

        // 获取经纬度
        const lngStr = row[longitudeColumnIndex.value];
        const latStr = row[latitudeColumnIndex.value];
        const locationName = row[locationColumnIndex.value];

        // 验证并解析经纬度
        const lng = Number.parseFloat(lngStr);
        const lat = Number.parseFloat(latStr);

        if (!Number.isNaN(lng) && !Number.isNaN(lat)) {
          // 根据坐标系转换坐标
          const convertedCoords = convertCoordinate(lng, lat, coordinateSystem.value, 'GCJ02');

          // 将标记数据添加到数组
          markerDataList.push({
            position: convertedCoords,
            name: locationName,
            originalRowIndex: rowIndex,
          });
        }
      }
    });

    // 创建一个对象来存储相同坐标的地点名称
    const coordinateMap = new Map();

    // 收集相同坐标的地点
    markerDataList.forEach((data) => {
      // 将坐标转换为字符串作为键值（保留一定精度以处理浮点数比较）
      const coordKey = `${data.position[0].toFixed(6)},${data.position[1].toFixed(6)}`;

      if (coordinateMap.has(coordKey)) {
        // 如果坐标已存在，将新地点名称添加到数组中
        coordinateMap.get(coordKey).names.push(data.name);
      }
      else {
        // 如果是新坐标，创建新的条目
        coordinateMap.set(coordKey, {
          coords: data.position,
          names: [data.name],
        });
      }
    });

    // 为每个唯一坐标创建标记，聚合地点名称
    coordinateMap.forEach((coordData, _coordKey) => {
      // 如果只有一个地点名称，则不换行，如果有多个地点名称，则用换行符连接
      const aggregatedNames = coordData.names.length === 1
        ? coordData.names[0]
        : coordData.names.join('<br>');

      // 创建标记配置对象 - 使用简单配置确保兼容性
      const marker = new window.AMap.Marker({
        position: coordData.coords,
        title: aggregatedNames, // 鼠标悬停时显示名称
      });

      // 添加点击事件
      marker.on('click', () => {
        // 设置地图中心点和缩放级别为500米范围
        mapInstance.setZoomAndCenter(18, coordData.coords); // zoom 18 大约是500米范围

        // 创建信息窗口显示位置名称
        const infoWindow = new window.AMap.InfoWindow({
          content: `<div style="padding: 8px 12px; font-size: 14px; white-space: nowrap;">${aggregatedNames}</div>`,
          position: coordData.coords,
          autoMove: true,
          closeWhenClickMap: true,
          offset: new window.AMap.Pixel(0, -35), // 向上偏移35像素，确保在标记正上方
        });

        // 打开信息窗口
        infoWindow.open(mapInstance);
      });

      // 添加到地图
      mapInstance.add(marker);

      // 保存标记引用
      markers.value.push(marker);
    });

    // 如果有选中的标记，调整地图视野
    if (markers.value.length > 0) {
      if (markers.value.length === 1) {
        // 单个标记：定位到该标记并设置500米范围
        const markerPos = markers.value[0].getPosition();
        mapInstance.setZoomAndCenter(18, markerPos); // zoom 18 大约是500米范围
      }
      else {
        // 多个标记：调整地图以适应所有标记
        const bounds = new window.AMap.Bounds();
        markers.value.forEach((marker) => {
          const pos = marker.getPosition();
          bounds.extend(pos);
        });

        // 使用fitBounds方法自适应所有标记
        mapInstance.setFitView(markers.value, {
          animateEnable: true,
          duration: 1000, // 1秒动画时间
          bounds,
          padding: [40, 40, 40, 40], // 地图边距，单位像素
        });
      }
    }
  }
  catch (error) {
    console.error('Error adding markers to map:', error);
  }
}

function parseDataWithConfig() {
  // 根据配置解析数据
  if (rawData.value.length > 0) {
    // 从配置的起始行开始提取数据
    const startIndexNum = Math.max(0, Number.parseInt(startRow.value) - 1);
    if (startIndexNum < rawData.value.length) {
      parsedData.value = rawData.value.slice(startIndexNum);
      // 确保selectedRows数组长度与parsedData一致
    }
  }
  else {
    parsedData.value = [];
    selectedRows.value = [];
  }

  // 重新添加地图标记
  nextTick(() => {
    clearMarkers();
    addMarkersToMap();
  });
}

function toggleSelectAll() {
  allSelected.value = !allSelected.value;
  if (allSelected.value) {
    // 选择所有行
    selectedRows.value = parsedData.value.map(() => true);
  }
  else {
    // 清除所有选择
    selectedRows.value = parsedData.value.map(() => false);
  }

  // 更新地图标记
  addMarkersToMap();
}

function toggleRowSelection(index: number, checked: boolean) {
  selectedRows.value[index] = checked;
  // 更新全选状态
  allSelected.value = selectedRows.value.every(Boolean) && selectedRows.value.length > 0;

  // 更新地图标记
  addMarkersToMap();
}

function selectRow(index: number) {
  // 切换行选择状态
  selectedRows.value[index] = !selectedRows.value[index];
  // 更新全选状态
  allSelected.value = selectedRows.value.every(Boolean) && selectedRows.value.length > 0;

  // 更新地图标记
  addMarkersToMap();
}

function prevPage() {
  if (currentPage.value > 0) {
    currentPage.value--;
  }
}

function nextPage() {
  if (currentPage.value < totalPages.value - 1) {
    currentPage.value++;
  }
}

function hasError(row: any[]) {
  // 检查行数据是否有错误（例如无效的经纬度）
  if (longitudeColumnIndex.value >= row.length || latitudeColumnIndex.value >= row.length) {
    return true; // 列索引超出范围
  }

  const lonStr = row[longitudeColumnIndex.value];
  const latStr = row[latitudeColumnIndex.value];

  const lon = Number.parseFloat(lonStr);
  const lat = Number.parseFloat(latStr);

  return Number.isNaN(lon) || Number.isNaN(lat)
         || lon < -180 || lon > 180
         || lat < -90 || lat > 90;
}

// 蓝色 pin 标记的 SVG 图标内容（与 geolocation-marker 工具保持一致）
const BLUE_PIN_SVG = `<div style="width:28px;height:40px;display:flex;align-items:flex-end;justify-content:center;">
  <svg width="28" height="40" viewBox="0 0 28 40" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
    <path d="M14 0C6.27 0 0 6.27 0 14c0 9.5 14 26 14 26s14-16.5 14-26C28 6.27 21.73 0 14 0z" fill="#409eff" stroke="#fff" stroke-width="2"/>
    <circle cx="14" cy="14" r="5" fill="#fff"/>
  </svg>
</div>`;

// 处理地图点击事件：在点击位置生成蓝色 pin 标记并显示坐标
function handleMapClick(e: any) {
  if (!mapInstance || !window.AMap) {
    return;
  }

  // 点击地图空白区域时关闭搜索提示栏
  closeSuggestions();

  // 获取点击位置的经纬度（高德地图使用 GCJ02 坐标系）
  const gcj02Lng = e.lnglat.getLng();
  const gcj02Lat = e.lnglat.getLat();

  // 将 GCJ02 转换为 WGS84 和 BD09，统一展示三坐标系（与 geolocation-marker 工具保持一致）
  const wgs84Coords = convertCoordinate(gcj02Lng, gcj02Lat, 'GCJ02', 'WGS84');
  const bd09Coords = convertCoordinate(gcj02Lng, gcj02Lat, 'GCJ02', 'BD09');

  // 存储点击的坐标结果
  clickedCoordinates.value = {
    WGS84: { lng: wgs84Coords[0], lat: wgs84Coords[1] },
    GCJ02: { lng: gcj02Lng, lat: gcj02Lat },
    BD09: { lng: bd09Coords[0], lat: bd09Coords[1] },
  };

  // 互斥逻辑：点击地图时移除搜索产生的标记，确保地图上只保留一个标记
  if (searchMarker) {
    mapInstance.remove(searchMarker);
    searchMarker = null;
  }

  // 移除之前的点击标记（多次点击时更新标记位置）
  if (clickMarker.value) {
    mapInstance.remove(clickMarker.value);
    clickMarker.value = null;
  }

  // 创建蓝色 pin 标记，使用 anchor 使针尖底部中心精准对准点击位置
  // 注意：anchor 与 offset 不能同时使用，否则会产生双重偏移
  const marker = new window.AMap.Marker({
    position: [gcj02Lng, gcj02Lat],
    content: BLUE_PIN_SVG,
    anchor: 'bottom-center',
  });

  // 添加标记到地图
  mapInstance.add(marker);
  clickMarker.value = marker;
}

// 清除点击标记
function clearClickMarker() {
  try {
    if (mapInstance && clickMarker.value) {
      mapInstance.remove(clickMarker.value);
    }
    clickMarker.value = null;
    clickedCoordinates.value = null;
  }
  catch (error) {
    console.error('Error clearing click marker:', error);
  }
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

  showSuggestions.value = true;
  showNoResults.value = false;
  isSearching.value = true;

  searchDebounceTimer = setTimeout(() => {
    performSearch(query);
  }, 300);
}

// 获取地图当前中心点所在的城市（用于 AutoComplete 城市优先级排序，对齐高德首页行为）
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

// 创建 AutoComplete 实例：用地图中心所在城市做优先级（不硬限制）
function createAutoComplete(city: string) {
  if (!window.AMap) {
    return null;
  }
  return new window.AMap.AutoComplete({
    city: city || '',
    datatype: 'all',
    citylimit: false,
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
async function performSearch(query: string) {
  if (!window.AMap) {
    isSearching.value = false;
    searchError.value = t('tools.excelGeolocationMarker.searchError');
    return;
  }

  const run = (city: string) => {
    const instance = createAutoComplete(city);
    if (!instance) {
      isSearching.value = false;
      searchError.value = t('tools.excelGeolocationMarker.searchError');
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

// 键盘事件：上下键选择、回车确认、ESC 关闭
function handleSearchKeydown(event: KeyboardEvent) {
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
    searchError.value = t('tools.excelGeolocationMarker.placeNotFound');
  }
}

// 平滑跳转地图到指定 GCJ02 经纬度并添加标记
function locateOnMapSmoothly(lng: number, lat: number, label?: string) {
  if (!mapInstance || !window.AMap) {
    return;
  }

  // 互斥逻辑：选择搜索结果时移除点击产生的标记，确保地图上只保留一个标记
  if (clickMarker.value) {
    mapInstance.remove(clickMarker.value);
    clickMarker.value = null;
  }

  // 移除之前创建的搜索定位标记
  if (searchMarker) {
    mapInstance.remove(searchMarker);
    searchMarker = null;
  }

  // 平滑过渡：immediately=false 启用动画，duration 控制时长（毫秒）
  mapInstance.setZoomAndCenter(16, [lng, lat], false, 500);

  searchMarker = new window.AMap.Marker({
    position: [lng, lat],
    content: BLUE_PIN_SVG,
    anchor: 'bottom-center',
    title: label || `${lng.toFixed(6)}, ${lat.toFixed(6)}`,
  });
  mapInstance.add(searchMarker);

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
    searchError.value = t('tools.excelGeolocationMarker.placeSearchRequired');
    showSuggestions.value = false;
    return;
  }
  searchError.value = '';

  // 若提示栏已有结果，直接使用第一个有效提示项
  if (suggestions.value.length > 0) {
    selectSuggestion(suggestions.value[0]);
    return;
  }

  if (!window.AMap) {
    searchError.value = t('tools.excelGeolocationMarker.searchError');
    return;
  }

  const run = (city: string) => {
    const instance = createAutoComplete(city);
    if (!instance) {
      isSearching.value = false;
      searchError.value = t('tools.excelGeolocationMarker.searchError');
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
    animateEnable: true, // 启用平滑过渡动画
  });

  // 添加地图点击事件监听器，用于在点击位置生成红色 pin 标记
  mapInstance.on('click', handleMapClick);

  // 使用浏览器原生 HTML5 Geolocation API 获取设备精确经纬度坐标
  if (navigator.geolocation) {
    isLocating.value = true;
    locatingMessage.value = '正在获取设备位置...';
    navigator.geolocation.getCurrentPosition(
      (position) => {
        // 成功获取设备位置
        const { latitude, longitude } = position.coords;
        // HTML5 Geolocation 返回 WGS84 坐标，需转换为 GCJ02（高德地图使用的坐标系）
        const [gcj02Lng, gcj02Lat] = wgs84togcj02(longitude, latitude);
        // 平滑过渡到设备位置，确保该位置处于地图视口中央
        mapInstance.setZoomAndCenter(15, [gcj02Lng, gcj02Lat]);
        isLocating.value = false;
        locatingMessage.value = '已定位到您的位置';
        // 3 秒后隐藏提示
        setTimeout(() => {
          locatingMessage.value = '';
        }, 3000);
      },
      (error) => {
        // 获取设备位置失败，根据错误类型给出明确提示并回退到默认位置
        isLocating.value = false;
        let errorMsg = '';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMsg = '定位权限被拒绝，使用默认位置';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMsg = '位置信息不可用，使用默认位置';
            break;
          case error.TIMEOUT:
            errorMsg = '定位超时，使用默认位置';
            break;
          default:
            errorMsg = `定位失败：${error.message}`;
        }
        locatingMessage.value = errorMsg;
        console.warn('无法获取用户当前位置:', errorMsg);
        // 回退到默认位置（北京故宫）
        mapInstance.setZoomAndCenter(15, [116.3972, 39.9181]);
        // 5 秒后隐藏提示
        setTimeout(() => {
          locatingMessage.value = '';
        }, 5000);
      },
      {
        enableHighAccuracy: true, // 启用高精度定位
        timeout: 10000, // 10 秒超时
        maximumAge: 0, // 不使用缓存位置
      },
    );
  }
  else {
    // 浏览器不支持 Geolocation API
    locatingMessage.value = '浏览器不支持定位功能，使用默认位置';
    console.warn('浏览器不支持Geolocation API，使用默认位置');
    mapInstance.setZoomAndCenter(15, [116.3972, 39.9181]);
    setTimeout(() => {
      locatingMessage.value = '';
    }, 5000);
  }
}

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
        errorMessage.value = '请先配置高德地图API密钥。在项目根目录创建 .env 文件并添加: VITE_AMAP_API_KEY=your_key_here';
        reject(new Error('未配置高德地图API密钥'));
        return;
      }

      // 配置 JS API 安全密钥（高德 2.0 要求：未配置时 AutoComplete/Geocoder 等服务类插件会失败）
      const securityCode = import.meta.env.VITE_AMAP_SECURITY_CODE;
      if (securityCode) {
        (window as any)._AMapSecurityConfig = { securityJsCode: securityCode };
      }

      // 使用高德地图官方的JS API Loader
      AMapLoader.load({
        key: apiKey, // 申请好的Web端开发者Key
        version: '2.0', // 指定要加载的JSAPI的版本
        plugins: ['AMap.Scale', 'AMap.HawkEye', 'AMap.Geolocation', 'AMap.Geocoder', 'AMap.AutoComplete'], // 插件列表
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
  // 清理搜索防抖定时器
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = null;
  }
  // 清理搜索标记
  if (mapInstance && searchMarker) {
    mapInstance.remove(searchMarker);
    searchMarker = null;
  }
  // 清理点击标记
  clearClickMarker();
  if (mapInstance) {
    mapInstance.destroy();
  }
});
</script>

<template>
  <div class="excel-geolocation-container">
    <!-- 状态消息 -->
    <CAlert v-if="errorMessage" type="error" closable @close="errorMessage = ''">
      {{ errorMessage }}
    </CAlert>

    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading-overlay">
      <div class="loading-spinner">
        <IconMdiLoading class="loading-icon" />
        <span>{{ t('tools.excelGeolocationMarker.loading') }}</span>
      </div>
    </div>

    <!-- 左侧配置和数据区域 -->
    <div class="left-panel">
      <!-- 上传和配置区域 -->
      <CCard class="upload-section">
        <h3>{{ t('tools.excelGeolocationMarker.uploadSectionTitle') }}</h3>

        <!-- 文件上传 -->
        <div class="upload-area" @dragover.prevent @drop="handleDrop" @dragenter.prevent>
          <input
            id="file-upload"
            ref="fileInputRef"
            type="file"
            accept=".xlsx,.xls"
            class="hidden-input"
            @change="handleFileUpload"
          >
          <label v-if="!selectedFile" for="file-upload" class="upload-label">
            <div class="upload-content">
              <span class="upload-text">{{ t('tools.excelGeolocationMarker.dropOrClickToUpload') }}</span>
              <CButton type="primary" size="small" @click.prevent="triggerFileSelect">
                {{ t('tools.excelGeolocationMarker.selectFile') }}
              </CButton>
            </div>
          </label>
          <div v-else class="file-selected-content">
            <span class="file-name">{{ selectedFile.name }}</span>
            <CButton type="default" size="small" variant="text" @click.stop="clearFileSelection">
              <template #icon>
                <IconMdiClose />
              </template>
            </CButton>
          </div>
        </div>

        <!-- 配置选项 -->
        <div class="configuration-title">
          {{ t('tools.excelGeolocationMarker.configurationTitle') }}
        </div>
        <div class="configuration-grid">
          <div class="configuration-item">
            <CLabel :label="t('tools.excelGeolocationMarker.locationColumnLabel')">
              <CInputText
                v-model:value="locationColumn"
                :placeholder="t('tools.excelGeolocationMarker.columnPlaceholder')"
              />
            </CLabel>
          </div>

          <div class="configuration-item">
            <CLabel :label="t('tools.excelGeolocationMarker.longitudeColumnLabel')">
              <CInputText
                v-model:value="longitudeColumn"
                :placeholder="t('tools.excelGeolocationMarker.columnPlaceholder')"
              />
            </CLabel>
          </div>

          <div class="configuration-item">
            <CLabel :label="t('tools.excelGeolocationMarker.latitudeColumnLabel')">
              <CInputText
                v-model:value="latitudeColumn"
                :placeholder="t('tools.excelGeolocationMarker.columnPlaceholder')"
              />
            </CLabel>
          </div>

          <div class="configuration-item">
            <CLabel :label="t('tools.excelGeolocationMarker.startRowLabel')">
              <CInputText
                v-model:value="startRow"
                :placeholder="t('tools.excelGeolocationMarker.rowPlaceholder')"
              />
            </CLabel>
          </div>

          <div class="configuration-item">
            <CLabel :label="t('tools.excelGeolocationMarker.coordinateSystemLabel')">
              <CSelect
                v-model:value="coordinateSystem"
                :options="coordinateSystemOptions"
              />
            </CLabel>
          </div>
        </div>
      </CCard>

      <!-- 数据预览区域 -->
      <CCard class="data-section">
        <div class="section-header">
          <h3>{{ t('tools.excelGeolocationMarker.dataPreviewTitle') }}</h3>
          <div class="data-actions">
            <CButton
              size="small"
              :type="allSelected ? 'primary' : 'default'"
              @click="toggleSelectAll"
            >
              {{ allSelected ? t('tools.excelGeolocationMarker.unselectAll') : t('tools.excelGeolocationMarker.selectAll') }}
            </CButton>
          </div>
        </div>

        <!-- 表格 -->
        <div class="table-container">
          <table v-if="parsedData.length > 0" class="data-table">
            <thead>
              <tr>
                <th class="select-column">
                  <NCheckbox
                    :checked="allSelected"
                    :indeterminate="selectedRows.some(Boolean) && !allSelected"
                    @update:checked="toggleSelectAll"
                  />
                </th>
                <th>{{ t('tools.excelGeolocationMarker.locationHeader') }}</th>
                <th>{{ t('tools.excelGeolocationMarker.longitudeHeader') }}</th>
                <th>{{ t('tools.excelGeolocationMarker.latitudeHeader') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(row, index) in paginatedData"
                :key="index"
                :class="{ 'selected': selectedRows[index + currentPage * pageSize], 'has-error': hasError(row) }"
                @click="selectRow(index + currentPage * pageSize)"
              >
                <td class="select-column">
                  <NCheckbox
                    :checked="!!selectedRows[index + currentPage * pageSize]"
                    @update:checked="(checked) => toggleRowSelection(index + currentPage * pageSize, checked)"
                    @click.stop
                  />
                </td>
                <td>{{ row[locationColumnIndex] }}</td>
                <td>{{ row[longitudeColumnIndex] }}</td>
                <td>{{ row[latitudeColumnIndex] }}</td>
              </tr>
            </tbody>
          </table>

          <div v-else class="empty-state">
            {{ t('tools.excelGeolocationMarker.noDataMessage') }}
          </div>
        </div>

        <!-- 分页 -->
        <div v-if="parsedData.length > 0" class="pagination">
          <CButton
            :disabled="currentPage === 0"
            size="small"
            @click="prevPage"
          >
            {{ t('tools.excelGeolocationMarker.prevPage') }}
          </CButton>
          <span class="page-info">
            {{ t('tools.excelGeolocationMarker.pageInfo', { current: currentPage + 1, total: totalPages }) }}
          </span>
          <CButton
            :disabled="currentPage >= totalPages - 1"
            size="small"
            @click="nextPage"
          >
            {{ t('tools.excelGeolocationMarker.nextPage') }}
          </CButton>
        </div>
      </CCard>
    </div>

    <!-- 右侧地图区域 -->
    <div class="right-panel">
      <div id="excel-geolocation-map" ref="mapContainerRef" class="map-container" />

      <!-- 地点搜索框浮层（与高德首页风格一致，左上角 banner） -->
      <div class="search-overlay">
        <div class="search-input-row">
          <CInputText
            v-model:value="placeSearchQuery"
            :placeholder="t('tools.excelGeolocationMarker.placeSearchPlaceholder')"
            @keydown="handleSearchKeydown"
            class="place-search-input"
            autocomplete="off"
            raw-text
            clearable
          />
          <CButton type="primary" size="small" @click="searchAndLocate">
            {{ t('tools.excelGeolocationMarker.searchButton') }}
          </CButton>
        </div>

        <!-- 地点提示下拉框 -->
        <div v-if="showSuggestions" class="suggestions-dropdown">
          <div v-if="isSearching" class="search-status-tip">
            {{ t('tools.excelGeolocationMarker.searching') }}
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
              <div class="suggestion-name" v-html="highlightKeyword(suggestion.name)"></div>
              <div v-if="suggestion.district" class="suggestion-district">{{ suggestion.district }}</div>
            </div>
          </template>
          <div v-else-if="showNoResults" class="search-status-tip">
            {{ t('tools.excelGeolocationMarker.noResults') }}
          </div>
        </div>

        <div v-if="searchError" class="search-error-tip">
          {{ searchError }}
        </div>

        <!-- 坐标结果面板（点击点或搜索结果，放在搜索框下方） -->
        <div v-if="clickedCoordinates" class="click-info-panel" role="region" aria-label="坐标结果">
          <div class="info-header">
            <IconMdiMapMarker class="info-header-icon" />
            <span class="info-title">坐标结果</span>
            <button
              class="info-close-btn"
              title="清除标记"
              aria-label="清除标记"
              @click="clearClickMarker"
            >
              <IconMdiClose />
            </button>
          </div>

          <div class="info-coords">
            <div class="coordinate-item">
              <span class="coordinate-label">WGS84</span>
              <span
                class="coordinate-value"
                :title="`${clickedCoordinates.WGS84.lng.toFixed(6)}, ${clickedCoordinates.WGS84.lat.toFixed(6)}`"
              >{{ clickedCoordinates.WGS84.lng.toFixed(6) }},{{ clickedCoordinates.WGS84.lat.toFixed(6) }}</span>
              <CButton
                size="small"
                class="copy-btn"
                :class="{ 'is-copied': isWGS84Copied }"
                aria-label="复制 WGS84 坐标"
                @click="copyCoordinate('WGS84')"
              >
                <template #icon>
                  <IconMdiCheck v-if="isWGS84Copied" />
                  <IconMdiContentCopy v-else />
                </template>
                {{ isWGS84Copied ? '已复制' : '复制' }}
              </CButton>
            </div>

            <div class="coordinate-item">
              <span class="coordinate-label">GCJ02</span>
              <span
                class="coordinate-value"
                :title="`${clickedCoordinates.GCJ02.lng.toFixed(6)}, ${clickedCoordinates.GCJ02.lat.toFixed(6)}`"
              >{{ clickedCoordinates.GCJ02.lng.toFixed(6) }},{{ clickedCoordinates.GCJ02.lat.toFixed(6) }}</span>
              <CButton
                size="small"
                class="copy-btn"
                :class="{ 'is-copied': isGCJ02Copied }"
                aria-label="复制 GCJ02 坐标"
                @click="copyCoordinate('GCJ02')"
              >
                <template #icon>
                  <IconMdiCheck v-if="isGCJ02Copied" />
                  <IconMdiContentCopy v-else />
                </template>
                {{ isGCJ02Copied ? '已复制' : '复制' }}
              </CButton>
            </div>

            <div class="coordinate-item">
              <span class="coordinate-label">BD09</span>
              <span
                class="coordinate-value"
                :title="`${clickedCoordinates.BD09.lng.toFixed(6)}, ${clickedCoordinates.BD09.lat.toFixed(6)}`"
              >{{ clickedCoordinates.BD09.lng.toFixed(6) }},{{ clickedCoordinates.BD09.lat.toFixed(6) }}</span>
              <CButton
                size="small"
                class="copy-btn"
                :class="{ 'is-copied': isBD09Copied }"
                aria-label="复制 BD09 坐标"
                @click="copyCoordinate('BD09')"
              >
                <template #icon>
                  <IconMdiCheck v-if="isBD09Copied" />
                  <IconMdiContentCopy v-else />
                </template>
                {{ isBD09Copied ? '已复制' : '复制' }}
              </CButton>
            </div>
          </div>
        </div>
      </div>

      <!-- 设备定位状态提示 -->
      <div v-if="isLocating || locatingMessage" class="locating-status" :class="{ 'is-loading': isLocating }">
        <IconMdiLoading v-if="isLocating" class="locating-icon spinning" />
        <IconMdiMapMarker v-else class="locating-icon" />
        <span>{{ locatingMessage }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.excel-geolocation-container {
  display: flex;
  flex-direction: row;
  height: calc(100vh - 150px);
  gap: 16px;
  position: relative;
  width: 100%;
  flex: 1 1 auto !important; /* 覆盖父级的flex: 0 1 600px限制 */
}

.left-panel {
  flex: 0 0 300px; /* 固定宽度为300px */
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
}

.right-panel {
  flex: 1; /* 占据剩余空间 */
  min-width: 0; /* 允许flex项目收缩到其内容的大小以下 */
  border-radius: 8px;
  overflow: hidden;
}

.map-container {
  width: 100%;
  height: 100%;
  min-height: 500px;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(255, 255, 255, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
}

.loading-spinner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 24px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.loading-icon {
  font-size: 32px;
  color: #409eff;
}

.left-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
}

.right-panel {
  flex: 1;
  min-width: 400px;
  border-radius: 8px;
  overflow: hidden;
}

.map-container {
  width: 100%;
  height: 100%;
  min-height: 500px;
}

.upload-section {
  flex: 0 0 auto;
}

.data-section {
  flex: 1;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.section-header h3 {
  margin: 0;
}

.data-actions {
  display: flex;
  gap: 8px;
}

.upload-area {
  border: 2px dashed #ccc;
  border-radius: 8px;
  padding: 6px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.3s;
  min-height: auto;
}

.upload-area:hover {
  border-color: #409eff;
}

.upload-label {
  cursor: pointer;
}

.upload-content {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
}

.file-selected-content {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  background-color: #f5f5f5;
  border-radius: 4px;
  min-height: 40px;
}

.file-selected-content :deep(.c-button) {
  height: 24px !important;
  width: 24px !important;
  min-width: 24px;
  padding: 0;
  font-size: 12px;
  background-color: #ff6b6b !important;
  color: white !important;
  border-radius: 50% !important;
  display: flex;
  align-items: center;
  justify-content: center;
}

.file-selected-content :deep(.c-button:hover) {
  background-color: #ff5252 !important;
}

.file-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  color: #333;
}

.hidden-input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
  z-index: -1;
}

.upload-text {
  font-size: 14px;
  color: #606266;
}

.configuration-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.configuration-item {
  flex: 1;
  min-width: 100px;
  max-width: 140px;
}

.configuration-item :deep(.c-input-text), .configuration-item :deep(.c-select) {
  font-size: 12px;
  min-height: 32px;
}

.configuration-item :deep(.c-input-text) input {
  padding: 4px 8px;
  height: 32px;
}

.configuration-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
  color: #303133;
}

.table-container {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 8px;
  font-size: 13px;
}

.data-table th,
.data-table td {
  padding: 6px 8px;
  text-align: left;
  border-bottom: 1px solid #ebeef5;
}

.data-table th {
  background-color: #f5f7fa;
  font-weight: 600;
}

.data-table tbody tr {
  cursor: pointer;
  transition: background-color 0.2s;
}

.data-table tbody tr:hover {
  background-color: #f5f7fa;
}

.data-table tbody tr.selected {
  background-color: #e6f7ff;
}

.data-table tbody tr.has-error {
  background-color: #fff2f0;
  color: #f56c6c;
}

.select-column {
  width: 40px;
  text-align: center;
}

.empty-state {
  text-align: center;
  padding: 40px;
  color: #909399;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 16px;
}

.page-info {
  color: #606266;
}

/* 响应式设计：小屏幕上垂直堆叠 */
@media (max-width: 768px) {
  .excel-geolocation-container {
    flex-direction: column;
    height: auto;
  }

  .left-panel {
    flex: 0 0 auto; /* 在小屏幕上自适应高度 */
    width: 100%;
  }

  .right-panel {
    width: 100%;
    min-width: auto;
    height: 400px;
  }

  .configuration-grid {
    grid-template-columns: 1fr;
  }
}

/* 覆盖工具布局的宽度限制 */
:deep(.tool-layout) {
  max-width: none;
  width: 100%;
}

/* 高德地图标记标签样式 */
:deep(.amap-marker-label) {
  padding: 6px 12px !important;
  white-space: nowrap !important;
  line-height: 1.4 !important;
  max-width: 300px !important;
  min-width: 120px !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  box-sizing: border-box !important;
  background-color: rgba(255, 255, 255, 0.9) !important;
  border: 1px solid #ccc !important;
  border-radius: 4px !important;
  font-size: 12px !important;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2) !important;
}

:deep(.tool-content) {
  flex-direction: column;
}

:deep(.tool-content > *) {
  flex: 1;
  width: 100%;
}

@media (min-width: 1200px) {
  :deep(.tool-content) {
    flex-direction: row;
  }

  :deep(.tool-content > *) {
    flex: 1;
  }
}

/* 右侧地图区域需要相对定位以承载浮层 */
.right-panel {
  position: relative;
}

/* ============ 地点搜索框浮层 ============ */
.search-overlay {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 1000;
  background: rgba(255, 255, 255, 0.95);
  padding: 8px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  width: 320px;
}

.search-input-row {
  display: flex;
  flex-direction: row;
  gap: 8px;
  align-items: center;
}

.place-search-input {
  flex: 1;
  min-width: 200px;
}

/* 地点提示下拉框 */
.suggestions-dropdown {
  position: relative;
  margin-top: 4px;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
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
  padding: 6px 12px;
  margin-top: 4px;
  font-size: 12px;
  color: #e74c3c;
  text-align: left;
}

/* 设备定位状态提示 */
.locating-status {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  font-size: 13px;
  color: #303133;
  z-index: 1000;
  pointer-events: none;
  max-width: 90%;
}

.locating-status.is-loading {
  color: #409eff;
}

.locating-icon {
  font-size: 16px;
  flex-shrink: 0;
}

.locating-icon.spinning {
  animation: locating-spin 1s linear infinite;
}

@keyframes locating-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* ============ 坐标结果面板（位于搜索框下方，与 geolocation-marker 工具风格统一） ============ */
.click-info-panel {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #eee;
  box-sizing: border-box;
  animation: click-panel-in 0.2s ease-out;
}

@keyframes click-panel-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.info-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #909399;
  margin-bottom: 10px;
  font-weight: 600;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
}

.info-header-icon {
  font-size: 16px;
  color: #409eff;
  flex-shrink: 0;
}

.info-title {
  flex: 1;
}

.info-close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  background: transparent;
  border-radius: 50%;
  cursor: pointer;
  color: #909399;
  font-size: 14px;
  flex-shrink: 0;
  transition: background-color 0.2s, color 0.2s, box-shadow 0.2s;
}

.info-close-btn:hover {
  background: #f5f5f5;
  color: #f56c6c;
}

.info-close-btn:focus-visible {
  outline: none;
  background: #f5f5f5;
  color: #f56c6c;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.5);
}

.info-coords {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.coordinate-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.coordinate-label {
  font-weight: 600;
  color: #606266;
  width: 52px;
  flex-shrink: 0;
  font-size: 12px;
}

.coordinate-value {
  flex: 1;
  font-family: 'Courier New', Consolas, monospace;
  font-size: 13px;
  color: #303133;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  letter-spacing: 0.2px;
  min-width: 0;
}

/* 复制按钮：与 geolocation-marker 工具保持一致的浅蓝绿风格 */
.info-coords :deep(.copy-btn) {
  flex-shrink: 0;
  background-color: #f0f9ff;
  border-color: #b3d8ff;
  color: #2e8b57;
}

.info-coords :deep(.copy-btn:hover) {
  background-color: #e1f3ef;
  border-color: #2e8b57;
  color: #2e8b57;
}

.info-coords :deep(.copy-btn:focus-visible) {
  outline: none;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.5);
}

/* 复制成功状态：强调绿色反馈 */
.info-coords :deep(.copy-btn.is-copied) {
  background-color: #f0f9eb;
  border-color: #67c23a;
  color: #67c23a;
}

/* 响应式：小屏幕下坐标项允许换行，避免溢出 */
@media (max-width: 768px) {
  .coordinate-item {
    flex-wrap: wrap;
  }

  .coordinate-value {
    min-width: 120px;
  }
}
</style>
