<template>
  <div class="coordinate-converter">
    <c-card>
      <h3>{{ t('tools.coordinateConverter.title') }}</h3>
      
      <!-- 输入区域 -->
      <div class="input-section">
        <div class="input-row">
          <c-input-text
            v-model:value="inputCoordinates"
            :placeholder="t('tools.coordinateConverter.inputPlaceholder')"
            @keydown.enter="convertCoordinates"
            class="coordinates-input"
          />
          
          <c-button @click="convertCoordinates" type="primary" class="convert-btn">
            {{ t('tools.coordinateConverter.convertButton') }}
          </c-button>
        </div>
        
        <!-- 坐标系选择 -->
        <div class="coordinate-system-selection">
          <span class="label">{{ t('tools.coordinateConverter.inputCoordinateSystem') }}:</span>
          <c-button 
            v-for="system in coordinateSystems" 
            :key="system.value"
            @click="setInputCoordinateSystem(system.value)" 
            :type="inputCoordinateSystem === system.value ? 'primary' : 'default'"
            size="small"
            class="system-btn"
          >
            {{ system.label }}
          </c-button>
        </div>
      </div>
      
      <!-- 错误提示 -->
      <c-alert v-if="error" type="error" closable @close="error = ''">
        {{ error }}
      </c-alert>
      
      <!-- 结果显示区域 -->
      <div v-if="conversionResults" class="results-section">
        <h4>{{ t('tools.coordinateConverter.resultsTitle') }}</h4>
        
        <!-- WGS84结果 -->
        <div class="result-item">
          <div class="result-header">
            <span class="result-label">WGS84:</span>
            <c-button size="small" @click="copyResult('WGS84')" class="copy-btn">
              {{ t('tools.coordinateConverter.copyButton') }}
            </c-button>
          </div>
          <div class="result-value">{{ conversionResults.WGS84.lng.toFixed(6) }}, {{ conversionResults.WGS84.lat.toFixed(6) }}</div>
        </div>
        
        <!-- GCJ02结果 -->
        <div class="result-item">
          <div class="result-header">
            <span class="result-label">GCJ02:</span>
            <c-button size="small" @click="copyResult('GCJ02')" class="copy-btn">
              {{ t('tools.coordinateConverter.copyButton') }}
            </c-button>
          </div>
          <div class="result-value">{{ conversionResults.GCJ02.lng.toFixed(6) }}, {{ conversionResults.GCJ02.lat.toFixed(6) }}</div>
        </div>
        
        <!-- BD09结果 -->
        <div class="result-item">
          <div class="result-header">
            <span class="result-label">BD09:</span>
            <c-button size="small" @click="copyResult('BD09')" class="copy-btn">
              {{ t('tools.coordinateConverter.copyButton') }}
            </c-button>
          </div>
          <div class="result-value">{{ conversionResults.BD09.lng.toFixed(6) }}, {{ conversionResults.BD09.lat.toFixed(6) }}</div>
        </div>
      </div>
    </c-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCopy } from '@/composable/copy'
import CCard from '@/ui/c-card/c-card.vue'
import CInputText from '@/ui/c-input-text/c-input-text.vue'
import CButton from '@/ui/c-button/c-button.vue'
import CAlert from '@/ui/c-alert/c-alert.vue'

const { t } = useI18n()

// 响应式数据
const inputCoordinates = ref('')
const inputCoordinateSystem = ref('WGS84')
const error = ref('')
const conversionResults = ref<{
  WGS84: { lng: number; lat: number };
  GCJ02: { lng: number; lat: number };
  BD09: { lng: number; lat: number };
} | null>(null)

// 坐标系统选项
const coordinateSystems = [
  { label: 'WGS84', value: 'WGS84' },
  { label: 'GCJ02', value: 'GCJ02' },
  { label: 'BD09', value: 'BD09' }
]

// 计算属性 - 各坐标系结果的字符串形式，用于复制
const wgs84ResultString = computed(() => {
  if (!conversionResults.value) return ''
  const coord = conversionResults.value.WGS84
  return `${coord.lng.toFixed(6)},${coord.lat.toFixed(6)}`
})

const gcj02ResultString = computed(() => {
  if (!conversionResults.value) return ''
  const coord = conversionResults.value.GCJ02
  return `${coord.lng.toFixed(6)},${coord.lat.toFixed(6)}`
})

const bd09ResultString = computed(() => {
  if (!conversionResults.value) return ''
  const coord = conversionResults.value.BD09
  return `${coord.lng.toFixed(6)},${coord.lat.toFixed(6)}`
})

// 复制功能
const { copy: copyWGS84 } = useCopy({
  source: wgs84ResultString,
  text: t('tools.coordinateConverter.copySuccessWGS84')
})

const { copy: copyGCJ02 } = useCopy({
  source: gcj02ResultString,
  text: t('tools.coordinateConverter.copySuccessGCJ02')
})

const { copy: copyBD09 } = useCopy({
  source: bd09ResultString,
  text: t('tools.coordinateConverter.copySuccessBD09')
})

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

// 解析输入的坐标
const parseCoordinates = (): [number, number] | null => {
  if (!inputCoordinates.value) {
    error.value = t('tools.coordinateConverter.coordinatesRequired')
    return null
  }

  // 支持多种格式："lng,lat", "lng lat", "lng|lat" 等
  let parts = inputCoordinates.value.split(/[,，|\s]+/).filter(part => part.trim() !== '')
  
  if (parts.length !== 2) {
    error.value = t('tools.coordinateConverter.invalidFormat')
    return null
  }

  let lng = parseFloat(parts[0].trim())
  let lat = parseFloat(parts[1].trim())

  if (isNaN(lat) || isNaN(lng)) {
    error.value = t('tools.coordinateConverter.invalidCoordinates')
    return null
  }

  // 验证坐标范围
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    error.value = t('tools.coordinateConverter.coordinatesOutOfRange')
    return null
  }

  return [lng, lat]
}

// 执行坐标转换
const convertCoordinates = () => {
  error.value = ''
  
  const coords = parseCoordinates()
  if (!coords) {
    conversionResults.value = null
    return
  }
  
  const [lng, lat] = coords
  
  try {
    // 根据输入坐标系转换为三种坐标系的值
    const wgs84 = inputCoordinateSystem.value === 'WGS84' 
      ? { lng, lat } 
      : { lng: convertCoordinate(lng, lat, inputCoordinateSystem.value, 'WGS84')[0], lat: convertCoordinate(lng, lat, inputCoordinateSystem.value, 'WGS84')[1] }
    
    const gcj02 = inputCoordinateSystem.value === 'GCJ02' 
      ? { lng, lat } 
      : { lng: convertCoordinate(lng, lat, inputCoordinateSystem.value, 'GCJ02')[0], lat: convertCoordinate(lng, lat, inputCoordinateSystem.value, 'GCJ02')[1] }
    
    const bd09 = inputCoordinateSystem.value === 'BD09' 
      ? { lng, lat } 
      : { lng: convertCoordinate(lng, lat, inputCoordinateSystem.value, 'BD09')[0], lat: convertCoordinate(lng, lat, inputCoordinateSystem.value, 'BD09')[1] }
    
    // 最终统一转换为三种坐标系
    conversionResults.value = {
      WGS84: {
        lng: convertCoordinate(lng, lat, inputCoordinateSystem.value, 'WGS84')[0],
        lat: convertCoordinate(lng, lat, inputCoordinateSystem.value, 'WGS84')[1]
      },
      GCJ02: {
        lng: convertCoordinate(lng, lat, inputCoordinateSystem.value, 'GCJ02')[0],
        lat: convertCoordinate(lng, lat, inputCoordinateSystem.value, 'GCJ02')[1]
      },
      BD09: {
        lng: convertCoordinate(lng, lat, inputCoordinateSystem.value, 'BD09')[0],
        lat: convertCoordinate(lng, lat, inputCoordinateSystem.value, 'BD09')[1]
      }
    }
  } catch (err) {
    error.value = t('tools.coordinateConverter.conversionError')
    console.error('坐标转换错误:', err)
  }
}

// 设置输入坐标系
const setInputCoordinateSystem = (system: string) => {
  inputCoordinateSystem.value = system
  // 当更改坐标系时，自动重新转换
  if (inputCoordinates.value) {
    convertCoordinates()
  }
}

// 复制指定坐标系的结果
const copyResult = (coordinateType: 'WGS84' | 'GCJ02' | 'BD09') => {
  switch (coordinateType) {
    case 'WGS84':
      copyWGS84()
      break
    case 'GCJ02':
      copyGCJ02()
      break
    case 'BD09':
      copyBD09()
      break
  }
}
</script>

<style scoped>
.coordinate-converter {
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
}

.input-section {
  margin-bottom: 20px;
}

.input-row {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
  flex-wrap: wrap;
}

.coordinates-input {
  flex: 1;
  min-width: 200px;
}

.convert-btn {
  align-self: stretch;
  white-space: nowrap;
}

.coordinate-system-selection {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.label {
  font-weight: bold;
  margin-right: 8px;
  white-space: nowrap;
}

.system-btn {
  margin-right: 5px;
}

.results-section {
  margin-top: 20px;
}

.result-item {
  margin-bottom: 15px;
  padding: 12px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background-color: #fafafa;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 5px;
}

.result-label {
  font-weight: bold;
  color: #606266;
}

.result-value {
  font-family: monospace;
  word-break: break-all;
  padding: 5px;
  background-color: white;
  border-radius: 3px;
  font-size: 14px;
}

.copy-btn {
  flex-shrink: 0;
  height: 26px;
  padding: 2px 8px;
  font-size: 12px;
}
</style>