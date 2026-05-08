<template>
  <div class="geolocation-marker-container">
    <div id="geolocation-map" ref="mapContainerRef" class="map-container">
      <!-- 地图控件覆盖层 -->
      <div class="map-controls-overlay">
        <div class="coordinates-input-group">
          <c-input-text
            v-model:value="coordinatesInput"
            :placeholder="t('tools.geolocation-marker.coordinatesPlaceholder')"
            @keydown.enter="parseAndLocateOnMap"
            class="coordinate-input"
          />
          <div class="coordinate-system-buttons">
            <c-button 
              @click="setCoordinateSystem('WGS84')" 
              :type="coordinateSystem === 'WGS84' ? 'primary' : 'default'"
              size="small"
            >
              {{ t('tools.geolocation-marker.wgs84Label') }}
            </c-button>
            <c-button 
              @click="setCoordinateSystem('GCJ02')" 
              :type="coordinateSystem === 'GCJ02' ? 'primary' : 'default'"
              size="small"
            >
              {{ t('tools.geolocation-marker.gcj02Label') }}
            </c-button>
            <c-button 
              @click="setCoordinateSystem('BD09')" 
              :type="coordinateSystem === 'BD09' ? 'primary' : 'default'"
              size="small"
            >
              {{ t('tools.geolocation-marker.bd09Label') }}
            </c-button>
          </div>
          <c-button @click="parseAndLocateOnMap" type="primary" size="small">
            {{ t('tools.geolocation-marker.locateButton') }}
          </c-button>
        </div>
        
        <!-- 点击坐标结果显示区域 -->
        <div v-if="clickedCoordinates" class="clicked-coordinates-result">
          <h4>{{ t('tools.geolocation-marker.clickResultTitle') }}</h4>
          <div class="coordinate-item">
            <span class="coordinate-label">WGS84:</span>
            <div class="coordinate-value-with-button">
              <span class="coordinate-value">{{ clickedCoordinates.WGS84.lng.toFixed(6) }},{{ clickedCoordinates.WGS84.lat.toFixed(6) }}</span>
              <c-button size="small" @click="copyCoordinate('WGS84')" class="copy-btn">
                {{ t('tools.geolocation-marker.copyButton') }}
              </c-button>
            </div>
          </div>
          <div class="coordinate-item">
            <span class="coordinate-label">GCJ02:</span>
            <div class="coordinate-value-with-button">
              <span class="coordinate-value">{{ clickedCoordinates.GCJ02.lng.toFixed(6) }},{{ clickedCoordinates.GCJ02.lat.toFixed(6) }}</span>
              <c-button size="small" @click="copyCoordinate('GCJ02')" class="copy-btn">
                {{ t('tools.geolocation-marker.copyButton') }}
              </c-button>
            </div>
          </div>
          <div class="coordinate-item">
            <span class="coordinate-label">BD09:</span>
            <div class="coordinate-value-with-button">
              <span class="coordinate-value">{{ clickedCoordinates.BD09.lng.toFixed(6) }},{{ clickedCoordinates.BD09.lat.toFixed(6) }}</span>
              <c-button size="small" @click="copyCoordinate('BD09')" class="copy-btn">
                {{ t('tools.geolocation-marker.copyButton') }}
              </c-button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCopy } from '@/composable/copy'
import AMapLoader from '@amap/amap-jsapi-loader'
import CInputText from '@/ui/c-input-text/c-input-text.vue'
import CButton from '@/ui/c-button/c-button.vue'

// 引入高德地图API（如果尚未引入）
declare global {
  interface Window {
    AMap: any
  }
}

const { t } = useI18n()

// 响应式数据
const coordinatesInput = ref('')
const coordinateSystem = ref('WGS84')
const mapContainerRef = ref<HTMLDivElement>()
const clickedCoordinates = ref<{ WGS84: { lng: number, lat: number }, GCJ02: { lng: number, lat: number }, BD09: { lng: number, lat: number } } | null>(null)

// 坐标值计算属性
const wgs84CoordinateString = computed(() => {
  if (!clickedCoordinates.value) return '';
  const coord = clickedCoordinates.value.WGS84;
  return `${coord.lng.toFixed(6)},${coord.lat.toFixed(6)}`;
});

const gcj02CoordinateString = computed(() => {
  if (!clickedCoordinates.value) return '';
  const coord = clickedCoordinates.value.GCJ02;
  return `${coord.lng.toFixed(6)},${coord.lat.toFixed(6)}`;
});

const bd09CoordinateString = computed(() => {
  if (!clickedCoordinates.value) return '';
  const coord = clickedCoordinates.value.BD09;
  return `${coord.lng.toFixed(6)},${coord.lat.toFixed(6)}`;
});

// 定义复制功能
const { copy: copyWGS84 } = useCopy({ 
  source: wgs84CoordinateString, 
  text: t('tools.geolocation-marker.copySuccessNotificationWGS84') 
});
const { copy: copyGCJ02 } = useCopy({ 
  source: gcj02CoordinateString, 
  text: t('tools.geolocation-marker.copySuccessNotificationGCJ02') 
});
const { copy: copyBD09 } = useCopy({ 
  source: bd09CoordinateString, 
  text: t('tools.geolocation-marker.copySuccessNotificationBD09') 
});

let mapInstance: any = null
let markerInstance: any = null

// 坐标系统选项
const coordinateSystems = [
  { label: 'WGS84', value: 'WGS84' },
  { label: 'GCJ02', value: 'GCJ02' },
  { label: 'BD09', value: 'BD09' }
]

// 通用复制坐标函数
const copyCoordinate = (coordinateType: 'WGS84' | 'GCJ02' | 'BD09') => {
  switch(coordinateType) {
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
};

// 坐标转换函数（WGS84 -> GCJ02）
const wgs84togcj02 = (lng: number, lat: number) => {
  const ee = 0.00669342162296594323
  const a = 6378245.0
  
  if (outOfChina(lat, lng)) {
    return [lng, lat]
  }
  
  let dLat = transformLat(lng - 105.0, lat - 35.0)
  let dLon = transformLon(lng - 105.0, lat - 35.0)
  const radLat = (lat / 180.0) * Math.PI
  let magic = Math.sin(radLat)
  magic = 1 - ee * magic * magic
  const sqrtMagic = Math.sqrt(magic)
  dLat = (dLat * 180.0) / (((a * (1 - ee)) / (magic * sqrtMagic)) * Math.PI)
  dLon = (dLon * 180.0) / ((a / sqrtMagic) * Math.cos(radLat) * Math.PI)
  const mgLat = lat + dLat
  const mgLon = lng + dLon
  return [mgLon, mgLat]
}

// 坐标转换函数（GCJ02 -> WGS84）
const gcj02towgs84 = (lng: number, lat: number) => {
  const d = wgs84togcj02(lng, lat)
  const lngX = lng * 2 - d[0]
  const latY = lat * 2 - d[1]
  return [lngX, latY]
}

// 坐标转换函数（GCJ02 -> BD09）
const gcj02tobd09 = (lng: number, lat: number) => {
  const xPi = (3.14159265358979324 * 3000.0) / 180.0
  const z = Math.sqrt(lng * lng + lat * lat) + 0.00002 * Math.sin(lat * xPi)
  const theta = Math.atan2(lat, lng) + 0.00003 * Math.cos(lng * xPi)
  const bd_lng = z * Math.cos(theta) + 0.004686
  const bd_lat = z * Math.sin(theta) + 0.006014
  return [bd_lng, bd_lat]
}

// 坐标转换函数（BD09 -> GCJ02）
const bd09togcj02 = (lng: number, lat: number) => {
  const xPi = (3.14159265358979324 * 3000.0) / 180.0
  const x = lng - 0.0065
  const y = lat - 0.006
  const z = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * xPi)
  const theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * xPi)
  const gg_lng = z * Math.cos(theta)
  const gg_lat = z * Math.sin(theta)
  return [gg_lng, gg_lat]
}

// 坐标转换函数（BD09 -> WGS84）
const bd09towgs84 = (lng: number, lat: number) => {
  const gcj02 = bd09togcj02(lng, lat)
  return gcj02towgs84(gcj02[0], gcj02[1])
}

// 坐标转换函数（WGS84 -> BD09）
const wgs84tobd09 = (lng: number, lat: number) => {
  const gcj02 = wgs84togcj02(lng, lat)
  return gcj02tobd09(gcj02[0], gcj02[1])
}

// 辅助函数：判断是否在中国范围内
const outOfChina = (lat: number, lng: number) => {
  return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271
}

// 辅助转换函数
const transformLat = (x: number, y: number) => {
  let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x))
  ret += ((20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0) / 3.0
  ret += ((20.0 * Math.sin(y * Math.PI) + 40.0 * Math.sin((y / 3.0) * Math.PI)) * 2.0) / 3.0
  ret += ((160.0 * Math.sin((y / 12.0) * Math.PI) + 320 * Math.sin((y * Math.PI) / 30.0)) * 2.0) / 3.0
  return ret
}

const transformLon = (x: number, y: number) => {
  let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.06 * Math.sqrt(Math.abs(x))
  ret += ((20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0) / 3.0
  ret += ((20.0 * Math.sin(x * Math.PI) + 40.0 * Math.sin((x / 3.0) * Math.PI)) * 2.0) / 3.0
  ret += ((150.0 * Math.sin((x / 12.0) * Math.PI) + 300.0 * Math.sin((x / 30.0) * Math.PI)) * 2.0) / 3.0
  return ret
}

// 统一坐标转换函数
const convertCoordinate = (lng: number, lat: number, from: string, to: string) => {
  if (from === to) {
    return [lng, lat]
  }
  
  // 将输入的坐标转换为WGS84作为中间格式
  let wgsLng = lng
  let wgsLat = lat
  
  if (from === 'GCJ02') {
    [wgsLng, wgsLat] = gcj02towgs84(lng, lat)
  } else if (from === 'BD09') {
    [wgsLng, wgsLat] = bd09towgs84(lng, lat)
  }
  
  // 将WGS84转换为目标坐标系
  if (to === 'GCJ02') {
    return wgs84togcj02(wgsLng, wgsLat)
  } else if (to === 'BD09') {
    return wgs84tobd09(wgsLng, wgsLat)
  } else {
    return [wgsLng, wgsLat] // 返回WGS84
  }
}

// 初始化地图
const initMap = () => {
  if (!window.AMap) {
    console.error('高德地图API未加载')
    return
  }

  // 首先创建地图实例
  mapInstance = new window.AMap.Map(mapContainerRef.value, {
    zoom: 4,
    center: [108.946869, 34.260073], // 临时中心点
    mapStyle: 'amap://styles/normal',
    resizeEnable: true
  });

  // 使用高德地图的异步插件加载方式
  window.AMap.plugin('AMap.Geolocation', () => {
    // 然后尝试获取用户当前位置
    const geolocation = new window.AMap.Geolocation({
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
      convert: true
    });
  
    geolocation.getCurrentPosition((status: string, result: any) => {
      if (status === 'complete' && result.info === 'SUCCESS') {
        // 成功获取用户位置，以用户位置为中心显示2公里范围
        mapInstance.setZoomAndCenter(15, [result.position.lng, result.position.lat]);
      } else {
        // 获取用户位置失败，使用默认位置（北京故宫）
        console.warn('无法获取用户当前位置，使用默认位置:', result.info);
        mapInstance.setZoomAndCenter(15, [116.3972, 39.9181]); // 北京故宫博物院坐标
      }
    });
  });

  // 如果浏览器不支持Geolocation API，则使用默认位置
  if (!navigator.geolocation) {
    console.warn('浏览器不支持Geolocation API，使用默认位置');
    mapInstance.setZoomAndCenter(15, [116.3972, 39.9181]); // 北京故宫博物院坐标
  }

  // 添加比例尺插件
  window.AMap.plugin(['AMap.Scale'], () => {
    const scale = new window.AMap.Scale()
    mapInstance.addControl(scale)
  });
  
  // 添加鹰眼图插件
  window.AMap.plugin(['AMap.HawkEye'], () => {
    const hawkEye = new window.AMap.HawkEye({ autoMove: true })
    mapInstance.addControl(hawkEye)
  });
  
  // 用于存储点击位置的标记
  let clickMarker: any = null;
  
  // 添加地图点击事件监听器
  mapInstance.on('click', (event: any) => {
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
      BD09: { lng: bd09Coords[0], lat: bd09Coords[1] }
    };
    
    // 移除之前创建的点击标记（如果存在）
    if (clickMarker) {
      mapInstance.remove(clickMarker);
    }
    
    // 在点击位置添加持久标记
    clickMarker = new window.AMap.Marker({
      position: [gcj02Lng, gcj02Lat],
      title: `点击位置: ${gcj02Lng.toFixed(6)}, ${gcj02Lat.toFixed(6)}`,
      label: {
        content: '点击点',
        offset: new window.AMap.Pixel(0, 0)
      }
    });
    
    // 添加标记到地图
    mapInstance.add(clickMarker);
  });
}

// 解析坐标输入
const parseCoordinates = (): [number, number] | null => {
  if (!coordinatesInput.value) {
    alert(t('tools.geolocation-marker.coordinatesRequired'))
    return null
  }

  // 支持多种格式："lng,lat", "lng lat", "lng|lat" 等
  let parts = coordinatesInput.value.split(/[,，|\s]+/).filter(part => part.trim() !== '')
  
  if (parts.length !== 2) {
    alert(t('tools.geolocation-marker.invalidCoordinates'))
    return null
  }

  let lng = parseFloat(parts[0].trim())
  let lat = parseFloat(parts[1].trim())

  if (isNaN(lat) || isNaN(lng)) {
    alert(t('tools.geolocation-marker.invalidCoordinates'))
    return null
  }

  // 验证坐标范围
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    alert(t('tools.geolocation-marker.coordinatesOutOfRange'))
    return null
  }

  return [lng, lat]
}

// 在地图上定位
const parseAndLocateOnMap = () => {
  const coords = parseCoordinates()
  if (!coords) return
  
  const [lng, lat] = coords

  // 高德地图使用GCJ02坐标系，将输入的坐标转换为GCJ02用于地图显示
  let targetCoords = convertCoordinate(lng, lat, coordinateSystem.value, 'GCJ02')
  let targetLng = targetCoords[0]
  let targetLat = targetCoords[1]

  // 移除之前的标记
  if (markerInstance) {
    mapInstance.remove(markerInstance)
  }

  // 设置地图中心点和缩放级别（约500米范围）
  mapInstance.setZoomAndCenter(16, [targetLng, targetLat])

  // 创建标记
  markerInstance = new window.AMap.Marker({
    position: [targetLng, targetLat],
    title: `${targetLng}, ${targetLat}`,
    label: {
      content: '定位点',
      offset: new window.AMap.Pixel(0, 0)
    }
  })

  // 添加标记到地图
  mapInstance.add(markerInstance)
}

// 设置坐标系
const setCoordinateSystem = (system: string) => {
  coordinateSystem.value = system
}

// 加载高德地图API
const loadAMapApi = () => {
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
      
      // 使用高德地图官方的JS API Loader
      AMapLoader.load({
        key: apiKey, // 申请好的Web端开发者Key
        version: '2.0', // 指定要加载的JSAPI的版本
        plugins: ['AMap.Scale', 'AMap.HawkEye', 'AMap.Geocoder'], // 插件列表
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
    } catch (error) {
      console.error('Error loading AMap API:', error);
      reject(error);
    }
  });
}

onMounted(async () => {
  try {
    await loadAMapApi()
    initMap()
  } catch (error) {
    console.error('地图初始化失败:', error)
  }
})

onUnmounted(() => {
  if (mapInstance) {
    mapInstance.destroy()
  }
})
</script>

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
}

.map-container {
  width: 100%;
  height: 100%;
  min-height: auto;
  position: relative;
}

.map-controls-overlay {
  position: absolute;
  top: 20px;
  left: 20px;
  z-index: 1000;
  background: rgba(255, 255, 255, 0.9);
  padding: 15px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  backdrop-filter: blur(10px);
  min-width: 300px;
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