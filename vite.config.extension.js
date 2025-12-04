import { defineConfig } from 'vite';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { copyFileSync, mkdirSync, existsSync, writeFileSync, readFileSync } from 'fs';
import process from 'node:process';
import { BUILD_CONFIG, DEV_CONFIG } from './config.js';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 使用命令行参数来确定是否构建开发版本
const isDev = process.env.BUILD_ENV === 'development';
const OUTPUT_DIR = isDev ? BUILD_CONFIG.OUTPUT_DIR_DEV : BUILD_CONFIG.OUTPUT_DIR;

// 从 PEM 文件读取公钥用于固定扩展 ID
const getExtensionKey = () => {
  const keyFile = isDev ? 'private-key-dev.pem' : 'private-key-prod.pem';
  if (existsSync(keyFile)) {
    try {
      // 公钥已经预先生成并硬编码，避免运行时依赖 openssl
      return isDev 
        ? 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAubADOYPTGQ0DdJQIgRtmR5XQSuXHjKOgwpel53y4bR0KnYEzUg9D/i81WwvQL6KxKkzMei3WGerEIc94jMu3M30Z6h/4KyOLPhu4VvgFZY6y8N0WtejdTBHZqRFHq94xFKT7cUtrbvCULKDvZXe/0YuF0SfrcquOZOxc/9Sw9Df3JpvznanY3CBFDT0YYMN5JWqNfuWknPAwhX4Z/ZxJdIA/8a0nlS9q4kIQq+o1sbbDLe7a7zhaO5T5Yhjeh2hDjToHTriFGhvyXrEFy5jR71zUcUrFZ3zJd/7ud6ifx1v//gpAYmuBRZyYxHKdu4ngt8JT1QKOXX/jS0GfVuvbUQIDAQAB'
        : 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAzhg391W9t6vZzs7zL67zB429lVm2GLiIu/T6Izogqt6t1sqX7zFP6qRZ0NGaBLfPTWw/2rmz1xKXVzzHXdSnSHcFq1vouxB0PznVGnodFoxY/xYqARMhFrKiUXrYmqViT4cA1BVQ3ydOi9aAiwxjlvGrg2AZ8rdn/96xYgOVzyKwi7r8TRKQm9h74qpVRfFxAV45rq13Vy6QLednuCAUWyxt1v607IaSMkM9BJLWo90DVXY4mo4TrmJpyqlRXM3YV6U1ZYEY/p01HzKKup2KOZwmUp/2Dd7qM+6F+y96+gurGoF5LSM9ytOZYiZG6dlZts0Yt0Iw/xKgDZfn0GOPpQIDAQAB';
    } catch (err) {
      console.warn('Failed to read extension key file, extension ID may change:', err.message);
    }
  }
  return null;
};

// Custom plugin to copy manifest.json and other static files
const copyManifestPlugin = () => {
  return {
    name: 'copy-manifest',
    async closeBundle() {
      // Create directories if they don't exist
      if (!existsSync(`${OUTPUT_DIR}/js`)) {
        mkdirSync(`${OUTPUT_DIR}/js`, { recursive: true });
      }
      if (!existsSync(`${OUTPUT_DIR}/css`)) {
        mkdirSync(`${OUTPUT_DIR}/css`, { recursive: true });
      }
      if (!existsSync(`${OUTPUT_DIR}/icons`)) {
        mkdirSync(`${OUTPUT_DIR}/icons`, { recursive: true });
      }
      
      // Read the manifest.json file
      let manifest;
      try {
        const manifestContent = readFileSync('manifest.json', 'utf8');
        manifest = JSON.parse(manifestContent);
      } catch (err) {
        console.error('Error reading manifest.json:', err);
        return;
      }
      
      // Update manifest for development version if needed
      if (isDev) {
        manifest.name = DEV_CONFIG.NAME;
        manifest.description = DEV_CONFIG.DESCRIPTION;
      }
      
      // 为扩展添加固定的公钥，确保扩展 ID 不会改变
      // 这样即使 Chrome 更新，storage 中的数据也不会丢失
      const extensionKey = getExtensionKey();
      if (extensionKey) {
        manifest.key = extensionKey;
        console.log(`Added extension key for ${isDev ? 'development' : 'production'} build - Extension ID will remain stable`);
      } else {
        console.warn('Extension key not found - Extension ID may change on reinstall');
      }
      
      // Write the updated manifest.json to the output directory
      writeFileSync(`${OUTPUT_DIR}/manifest.json`, JSON.stringify(manifest, null, 2));
      
      // Copy sidebar.html to the output directory
      copyFileSync('sidebar.html', `${OUTPUT_DIR}/sidebar.html`);
      
      // Generate icons for all required sizes
      const sizes = [16, 32, 48, 128];
      
      if (isDev) {
        // Development version icon with DEV label
        sizes.forEach(size => {
          const fontSize = Math.floor(size * 0.5625); // 0.5625 = 72/128
          const devFontSize = Math.floor(size * 0.140625); // 0.140625 = 18/128
          const rectY = Math.floor(size * 0.78125); // 0.78125 = 100/128
          const rectHeight = Math.floor(size * 0.21875); // 0.21875 = 28/128
          const textY = Math.floor(size * 0.921875); // 0.921875 = 118/128
          const lineY = Math.floor(size * 0.75); // 0.75 = 96/128
          const strokeWidth = Math.max(1, Math.floor(size * 0.03125)); // 0.03125 = 4/128
          const rx = Math.floor(size * 0.125); // 0.125 = 16/128
          
          const devIcon = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" rx="${rx}" fill="#2196F3"/>
  <text x="${size/2}" y="${size/2}" font-size="${fontSize}" font-family="Arial, sans-serif" fill="white" text-anchor="middle" dominant-baseline="middle">開発</text>
  <rect x="0" y="${rectY}" width="${size}" height="${rectHeight}" fill="rgba(255,0,0,0.7)"/>
  <text x="${size/2}" y="${textY}" font-size="${devFontSize}" font-family="Arial, sans-serif" fill="white" text-anchor="middle" dominant-baseline="middle">DEV版</text>
  <path d="M${Math.floor(size*0.125)} ${lineY} L${Math.floor(size*0.875)} ${lineY}" stroke="white" stroke-width="${strokeWidth}" stroke-opacity="0.3"/>
</svg>`;
          writeFileSync(`${OUTPUT_DIR}/icons/icon-${size}.svg`, devIcon);
        });
      } else {
        // Production version - simple icon with "あ" character
        sizes.forEach(size => {
          const fontSize = Math.floor(size * 0.5625); // 0.5625 = 72/128
          const lineY = Math.floor(size * 0.875); // 0.875 = 112/128
          const strokeWidth = Math.max(1, Math.floor(size * 0.03125)); // 0.03125 = 4/128
          const rx = Math.floor(size * 0.125); // 0.125 = 16/128
          
          const prodIcon = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" rx="${rx}" fill="#007CFF"/>
  <text x="${size/2}" y="${size/2}" font-size="${fontSize}" font-family="Arial, sans-serif" fill="white" text-anchor="middle" dominant-baseline="middle">あ</text>
  <path d="M${Math.floor(size*0.125)} ${lineY} L${Math.floor(size*0.875)} ${lineY}" stroke="white" stroke-width="${strokeWidth}" stroke-opacity="0.3"/>
</svg>`;
          writeFileSync(`${OUTPUT_DIR}/icons/icon-${size}.svg`, prodIcon);
        });
      }
      
      // Convert SVG to real PNG using sharp
      const convertPromises = sizes.map(async (size) => {
        const svgPath = `${OUTPUT_DIR}/icons/icon-${size}.svg`;
        const pngPath = `${OUTPUT_DIR}/icons/icon-${size}.png`;
        if (existsSync(svgPath)) {
          try {
            await sharp(svgPath)
              .resize(size, size)
              .png()
              .toFile(pngPath);
            console.log(`Generated ${pngPath}`);
          } catch (err) {
            console.error(`Failed to convert ${svgPath} to PNG:`, err.message);
          }
        }
      });
      
      // Wait for all PNG conversions to complete
      await Promise.all(convertPromises);

      // Also copy CSS file directly to avoid double nested directories
      if (existsSync('css/sidebar.css')) {
        copyFileSync('css/sidebar.css', `${OUTPUT_DIR}/css/sidebar.css`);
      }

      // Update the sidebar.html to use the correct CSS path
      if (existsSync(`${OUTPUT_DIR}/sidebar.html`)) {
        let sidebarHtml = readFileSync(`${OUTPUT_DIR}/sidebar.html`, 'utf8');
        sidebarHtml = sidebarHtml.replace(
          '<link rel="stylesheet" href="css/css/sidebar.css">',
          '<link rel="stylesheet" href="css/sidebar.css">'
        );
        writeFileSync(`${OUTPUT_DIR}/sidebar.html`, sidebarHtml);
      }
    }
  };
};

export default defineConfig({
  build: {
    outDir: OUTPUT_DIR,
    emptyOutDir: true, // 清空输出目录，确保干净的构建
    rollupOptions: {
      input: {
        'js/sidebar': resolve(__dirname, 'js/sidebar.js'),
        'js/background': resolve(__dirname, 'js/background.js'),
        'js/content': resolve(__dirname, 'js/content.js'),
        'js/modules/grammar': resolve(__dirname, 'js/modules/grammar.js'),
        'js/modules/translation': resolve(__dirname, 'js/modules/translation.js'),
        'js/modules/aiChat': resolve(__dirname, 'js/modules/aiChat.js'),
        'js/modules/tabManager': resolve(__dirname, 'js/modules/tabManager.js'),
        'js/utils/api': resolve(__dirname, 'js/utils/api.js'),
        'js/utils/config': resolve(__dirname, 'js/utils/config.js'),
        'js/utils/storage': resolve(__dirname, 'js/utils/storage.js'),
        'js/utils/settings': resolve(__dirname, 'js/utils/settings.js'),
        'css/sidebar': resolve(__dirname, 'css/sidebar.css')
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: `assets/[name].[hash].js`,
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name.split('.');
          const ext = info.pop();
          const name = info.join('.');
          
          if (ext === 'css') {
            // Use a flat structure for CSS files
            const fileName = name.split('/').pop();
            return `css/${fileName}.css`;
          }
          
          return `assets/[name][extname]`;
        }
      }
    }
  },
  define: {
    'import.meta.env.VITE_BUILD_ENV': JSON.stringify(isDev ? 'development' : 'production')
  },
  plugins: [copyManifestPlugin()],
  resolve: {
    alias: {
      '@': resolve(__dirname, '.')
    }
  }
}); 