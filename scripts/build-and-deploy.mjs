import { execSync } from 'child_process';
import { existsSync, rmSync, cpSync } from 'fs';
import { resolve } from 'path';

// 定义Spring Boot项目的静态资源目录
const SPRING_BOOT_STATIC_PATH = 'E:/project/device/src/main/resources/static/it-tools';

try {
  console.log('开始构建IT Tools项目...');
  
  // 执行构建命令，兼容Windows环境
  const isWindows = process.platform === 'win32';
  
  // 设置生产环境的基础路径
  process.env.BASE_URL = '/device-api/it-tools/';
  
  if (isWindows) {
    // 在Windows上设置环境变量
    process.env.NODE_OPTIONS = '--max_old_space_size=4096';
    execSync('cross-env BASE_URL="/device-api/it-tools/" vue-tsc --noEmit && vite build', { stdio: 'inherit' });
  } else {
    // 在非Windows系统上设置环境变量
    execSync('cross-env BASE_URL="/device-api/it-tools/" vue-tsc --noEmit && vite build', { stdio: 'inherit', shell: true });
  }
  console.log('IT Tools项目构建完成');
  
  // 检查构建产物是否存在
  const distPath = resolve('dist');
  if (!existsSync(distPath)) {
    throw new Error('构建产物目录不存在，请先执行构建');
  }
  
  // 检查Spring Boot静态资源目录是否存在，如果存在则删除
  if (existsSync(SPRING_BOOT_STATIC_PATH)) {
    console.log('删除旧的静态资源...');
    rmSync(SPRING_BOOT_STATIC_PATH, { recursive: true, force: true });
  }
  
  // 创建Spring Boot静态资源目录
  console.log('复制构建产物到Spring Boot项目...');
  cpSync(distPath, SPRING_BOOT_STATIC_PATH, { recursive: true });
  
  console.log('部署完成！');
  console.log(`构建产物已复制到: ${SPRING_BOOT_STATIC_PATH}`);
} catch (error) {
  console.error('部署过程中出现错误:', error.message);
  process.exit(1);
}