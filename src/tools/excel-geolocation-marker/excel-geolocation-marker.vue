<template>
  <div class="excel-geolocation-container">
    <!-- 状态消息 -->
    <c-alert v-if="errorMessage" type="error" closable @close="errorMessage = ''">
      {{ errorMessage }}
    </c-alert>
    
  
    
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
      <c-card class="upload-section">
        <h3>{{ t('tools.excelGeolocationMarker.uploadSectionTitle') }}</h3>
        
        <!-- 文件上传 -->
        <div class="upload-area" @dragover.prevent @drop="handleDrop" @dragenter.prevent>
          <input 
            id="file-upload" 
            type="file" 
            accept=".xlsx,.xls" 
            @change="handleFileUpload" 
            ref="fileInputRef"
            class="hidden-input"
          />
          <label v-if="!selectedFile" for="file-upload" class="upload-label">
            <div class="upload-content">
              <span class="upload-text">{{ t('tools.excelGeolocationMarker.dropOrClickToUpload') }}</span>
              <c-button type="primary" size="small" @click.prevent="triggerFileSelect">
                {{ t('tools.excelGeolocationMarker.selectFile') }}
              </c-button>
            </div>
          </label>
          <div v-else class="file-selected-content">
            <span class="file-name">{{ selectedFile.name }}</span>
            <c-button type="default" size="small" @click.stop="clearFileSelection" variant="text">
              <template #icon>
                <IconMdiClose />
              </template>
            </c-button>
          </div>
        </div>
        
        <!-- 配置选项 -->
        <div class="configuration-title">
          {{ t('tools.excelGeolocationMarker.configurationTitle') }}
        </div>
        <div class="configuration-grid">
          <div class="configuration-item">
            <c-label :label="t('tools.excelGeolocationMarker.locationColumnLabel')">
              <c-input-text 
                v-model:value="locationColumn" 
                :placeholder="t('tools.excelGeolocationMarker.columnPlaceholder')"
              />
            </c-label>
          </div>
          
          <div class="configuration-item">
            <c-label :label="t('tools.excelGeolocationMarker.longitudeColumnLabel')">
              <c-input-text 
                v-model:value="longitudeColumn" 
                :placeholder="t('tools.excelGeolocationMarker.columnPlaceholder')"
              />
            </c-label>
          </div>
          
          <div class="configuration-item">
            <c-label :label="t('tools.excelGeolocationMarker.latitudeColumnLabel')">
              <c-input-text 
                v-model:value="latitudeColumn" 
                :placeholder="t('tools.excelGeolocationMarker.columnPlaceholder')"
              />
            </c-label>
          </div>
          
          <div class="configuration-item">
            <c-label :label="t('tools.excelGeolocationMarker.startRowLabel')">
              <c-input-text 
                v-model:value="startRow" 
                :placeholder="t('tools.excelGeolocationMarker.rowPlaceholder')"
              />
            </c-label>
          </div>
          
          <div class="configuration-item">
            <c-label :label="t('tools.excelGeolocationMarker.coordinateSystemLabel')">
              <c-select 
                v-model:value="coordinateSystem" 
                :options="coordinateSystemOptions"
              />
            </c-label>
          </div>
        </div>
      </c-card>
      
      <!-- 数据预览区域 -->
      <c-card class="data-section">
        <div class="section-header">
          <h3>{{ t('tools.excelGeolocationMarker.dataPreviewTitle') }}</h3>
          <div class="data-actions">
            <c-button 
              @click="toggleSelectAll" 
              size="small"
              :type="allSelected ? 'primary' : 'default'"
            >
              {{ allSelected ? t('tools.excelGeolocationMarker.unselectAll') : t('tools.excelGeolocationMarker.selectAll') }}
            </c-button>
          </div>
        </div>
        
        <!-- 表格 -->
        <div class="table-container">
          <table class="data-table" v-if="parsedData.length > 0">
            <thead>
              <tr>
                <th class="select-column">
                  <n-checkbox 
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
                :class="{ selected: selectedRows[index + currentPage * pageSize], 'has-error': hasError(row) }"
                @click="selectRow(index + currentPage * pageSize)"
              >
                <td class="select-column">
                  <n-checkbox 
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
          <c-button 
            @click="prevPage" 
            :disabled="currentPage === 0"
            size="small"
          >
            {{ t('tools.excelGeolocationMarker.prevPage') }}
          </c-button>
          <span class="page-info">
            {{ t('tools.excelGeolocationMarker.pageInfo', { current: currentPage + 1, total: totalPages }) }}
          </span>
          <c-button 
            @click="nextPage" 
            :disabled="currentPage >= totalPages - 1"
            size="small"
          >
            {{ t('tools.excelGeolocationMarker.nextPage') }}
          </c-button>
        </div>
      </c-card>
    </div>
    
    <!-- 右侧地图区域 -->
    <div class="right-panel">
      <div id="excel-geolocation-map" ref="mapContainerRef" class="map-container"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import * as XLSX from 'xlsx'
import AMapLoader from '@amap/amap-jsapi-loader'
import CCard from '@/ui/c-card/c-card.vue'
import CButton from '@/ui/c-button/c-button.vue'
import CInputText from '@/ui/c-input-text/c-input-text.vue'
import CLabel from '@/ui/c-label/c-label.vue'
import CCollapse from '@/ui/c-collapse/c-collapse.vue'
import CSelect from '@/ui/c-select/c-select.vue'
import CAlert from '@/ui/c-alert/c-alert.vue'
import { NCheckbox } from 'naive-ui'
import IconMdiCloudUpload from '~icons/mdi/cloud-upload'
import IconMdiLoading from '~icons/mdi/loading'
import IconMdiClose from '~icons/mdi/close'

const { t } = useI18n()

// 响应式数据
const fileInputRef = ref<HTMLInputElement>()
const mapContainerRef = ref<HTMLDivElement>()
const parsedData = ref<any[][]>([])
const rawData = ref<any[][]>([]) // 存储原始数据
const selectedRows = ref<boolean[]>([])
const allSelected = ref(false)
const selectedFile = ref<File | null>(null)

// 状态管理
const isLoading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

// 配置选项
const locationColumn = ref('1') // 默认第1列
const longitudeColumn = ref('2') // 默认第2列
const latitudeColumn = ref('3') // 默认第3列
const startRow = ref('2') // 默认从第2行开始
const coordinateSystem = ref('WGS84')

// 监听配置选项的变化，当配置变化时重新解析数据
watch([locationColumn, longitudeColumn, latitudeColumn, startRow, coordinateSystem], () => {
  if (rawData.value.length > 0) { // 确保有原始数据才重新解析
    parseDataWithConfig();
  }
}, { deep: true });

// 分页相关
const currentPage = ref(0)
const pageSize = 10

// 坐标系统选项
const coordinateSystemOptions = [
  { label: 'WGS84', value: 'WGS84' },
  { label: 'GCJ02', value: 'GCJ02' },
  { label: 'BD09', value: 'BD09' }
]

// 计算属性
const locationColumnIndex = computed(() => parseInt(locationColumn.value) - 1)
const longitudeColumnIndex = computed(() => parseInt(longitudeColumn.value) - 1)
const latitudeColumnIndex = computed(() => parseInt(latitudeColumn.value) - 1)
const startIndex = computed(() => parseInt(startRow.value) - 1)

const paginatedData = computed(() => {
  const start = currentPage.value * pageSize
  const end = start + pageSize
  return parsedData.value.slice(start, end)
})

const totalPages = computed(() => Math.ceil(parsedData.value.length / pageSize))

// 方法
const triggerFileSelect = () => {
  const fileInput = document.getElementById('file-upload') as HTMLInputElement;
  if (fileInput) {
    fileInput.click();
  }
};

const clearFileSelection = () => {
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
};

const handleFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target.files && target.files.length > 0) {
    const file = target.files[0]
    selectedFile.value = file
    processFile(file)
  }
}

const handleDrop = (event: DragEvent) => {
  event.preventDefault()
  if (event.dataTransfer && event.dataTransfer.files.length > 0) {
    const file = event.dataTransfer.files[0]
    selectedFile.value = file
    processFile(file)
  }
}

const processFile = (file: File) => {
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
      rawData.value = jsonData;
      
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
    } catch (error) {
      console.error('Error processing Excel file:', error);
      errorMessage.value = t('tools.excelGeolocationMarker.processingError');
    } finally {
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

// 地图标记相关函数
const markers = ref<any[]>([]);

const clearMarkers = () => {
  try {
    // 清除普通标记
    if (mapInstance && markers.value.length > 0) {
      mapInstance.remove(markers.value);
    }
    markers.value = [];
  } catch (error) {
    console.error('Error clearing markers:', error);
  }
}

const addMarkersToMap = () => {
  try {
    // 先清除之前的标记
    clearMarkers();
    
    if (!mapInstance) return;
    
    // 创建标记数据数组
    const markerDataList = [];
    
    // 遍历选中的行，收集标记数据
    selectedRows.value.forEach((selected, rowIndex) => {
      if (selected && rowIndex < parsedData.value.length) {
        const row = parsedData.value[rowIndex];
        
        // 获取经纬度
        const lngStr = row[longitudeColumnIndex.value];
        const latStr = row[latitudeColumnIndex.value];
        const locationName = row[locationColumnIndex.value];
        
        // 验证并解析经纬度
        const lng = parseFloat(lngStr);
        const lat = parseFloat(latStr);
        
        if (!isNaN(lng) && !isNaN(lat)) {
          // 根据坐标系转换坐标
          const convertedCoords = convertCoordinate(lng, lat, coordinateSystem.value, 'GCJ02');
          
          // 将标记数据添加到数组
          markerDataList.push({
            position: convertedCoords,
            name: locationName,
            originalRowIndex: rowIndex
          });
        }
      }
    });
    
    // 创建一个对象来存储相同坐标的地点名称
    const coordinateMap = new Map();
    
    // 收集相同坐标的地点
    markerDataList.forEach(data => {
      // 将坐标转换为字符串作为键值（保留一定精度以处理浮点数比较）
      const coordKey = `${data.position[0].toFixed(6)},${data.position[1].toFixed(6)}`;
      
      if (coordinateMap.has(coordKey)) {
        // 如果坐标已存在，将新地点名称添加到数组中
        coordinateMap.get(coordKey).names.push(data.name);
      } else {
        // 如果是新坐标，创建新的条目
        coordinateMap.set(coordKey, {
          coords: data.position,
          names: [data.name]
        });
      }
    });
    
    // 为每个唯一坐标创建标记，聚合地点名称
    coordinateMap.forEach((coordData, coordKey) => {
      // 如果只有一个地点名称，则不换行，如果有多个地点名称，则用换行符连接
      const aggregatedNames = coordData.names.length === 1 ? 
        coordData.names[0] : 
        coordData.names.join('<br>');
      
      // 创建标记配置对象 - 使用简单配置确保兼容性
      const marker = new window.AMap.Marker({
        position: coordData.coords,
        title: aggregatedNames // 鼠标悬停时显示名称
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
          offset: new window.AMap.Pixel(0, -35) // 向上偏移35像素，确保在标记正上方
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
      } else {
        // 多个标记：调整地图以适应所有标记
        const bounds = new window.AMap.Bounds();
        markers.value.forEach(marker => {
          const pos = marker.getPosition();
          bounds.extend(pos);
        });
        
        // 使用fitBounds方法自适应所有标记
        mapInstance.setFitView(markers.value, {
          animateEnable: true,
          duration: 1000, // 1秒动画时间
          bounds: bounds,
          padding: [40, 40, 40, 40] // 地图边距，单位像素
        });
      }
    }
  } catch (error) {
    console.error('Error adding markers to map:', error);
  }
}



const parseDataWithConfig = () => {
  // 根据配置解析数据
  if (rawData.value.length > 0) {
    // 从配置的起始行开始提取数据
    const startIndexNum = Math.max(0, parseInt(startRow.value) - 1)
    if (startIndexNum < rawData.value.length) {
      parsedData.value = rawData.value.slice(startIndexNum)
      // 确保selectedRows数组长度与parsedData一致
      selectedRows.value = new Array(parsedData.value.length).fill(false)
    }
  } else {
    parsedData.value = []
    selectedRows.value = []
  }
  
  // 重新添加地图标记
  nextTick(() => {
    clearMarkers();
    addMarkersToMap();
  });
}

const toggleSelectAll = () => {
  allSelected.value = !allSelected.value
  if (allSelected.value) {
    // 选择所有行
    selectedRows.value = parsedData.value.map(() => true)
  } else {
    // 清除所有选择
    selectedRows.value = parsedData.value.map(() => false)
  }
  
  // 更新地图标记
  addMarkersToMap();
}

const toggleRowSelection = (index: number, checked: boolean) => {
  selectedRows.value[index] = checked
  // 更新全选状态
  allSelected.value = selectedRows.value.every(Boolean) && selectedRows.value.length > 0
  
  // 更新地图标记
  addMarkersToMap();
}

const selectRow = (index: number) => {
  // 切换行选择状态
  selectedRows.value[index] = !selectedRows.value[index]
  // 更新全选状态
  allSelected.value = selectedRows.value.every(Boolean) && selectedRows.value.length > 0
  
  // 更新地图标记
  addMarkersToMap();
}

const prevPage = () => {
  if (currentPage.value > 0) {
    currentPage.value--
  }
}

const nextPage = () => {
  if (currentPage.value < totalPages.value - 1) {
    currentPage.value++
  }
}

const hasError = (row: any[]) => {
  // 检查行数据是否有错误（例如无效的经纬度）
  if (longitudeColumnIndex.value >= row.length || latitudeColumnIndex.value >= row.length) {
    return true; // 列索引超出范围
  }
  
  const lonStr = row[longitudeColumnIndex.value];
  const latStr = row[latitudeColumnIndex.value];
  
  const lon = parseFloat(lonStr);
  const lat = parseFloat(latStr);
  
  return isNaN(lon) || isNaN(lat) || 
         lon < -180 || lon > 180 || 
         lat < -90 || lat > 90
}

// 地图相关变量
let mapInstance: any = null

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
        maximumAge: 0
      }
    );
  } else {
    // 如果浏览器不支持Geolocation API，则使用默认位置
    console.warn('浏览器不支持Geolocation API，使用默认位置');
    mapInstance.setZoomAndCenter(15, [116.3972, 39.9181]);
  }

  // 添加地图事件监听器的函数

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
        plugins: ['AMap.Scale', 'AMap.HawkEye', 'AMap.Geolocation'], // 插件列表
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
}</style>