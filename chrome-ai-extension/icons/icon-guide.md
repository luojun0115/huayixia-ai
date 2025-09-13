# 简单SVG图标转换为PNG说明

为了让Chrome插件能够正常工作，需要将以下SVG代码保存为PNG图标：

## 图标设计（SVG代码）
```svg
<svg width="128" height="128" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="64" cy="64" r="60" fill="url(#grad1)"/>
  <text x="64" y="76" font-family="Arial" font-size="48" fill="white" text-anchor="middle">🤖</text>
</svg>
```

## 快速制作方法

### 方法1：使用在线工具
1. 访问 https://www.favicon-generator.org/
2. 上传一个简单的机器人图标或使用🤖表情符号
3. 生成并下载PNG格式图标

### 方法2：使用文本生成图标
可以临时使用纯色背景+文本的方式：
- 背景色：渐变蓝色（#667eea 到 #764ba2）
- 文本：🤖 或 AI
- 字体：Arial Bold

### 方法3：手动创建简单图标
1. 创建128x128像素的画布
2. 填充渐变背景（蓝色到紫色）
3. 添加白色的"AI"文字或机器人图标
4. 导出为PNG格式
5. 使用图片编辑软件调整为其他尺寸（16x16, 32x32, 48x48）

## 临时解决方案
如果暂时没有图标，可以使用任意16x16、32x32、48x48、128x128的PNG图片作为占位符，插件仍然可以正常工作。

## 图标要求
- 16x16.png：浏览器标签页显示
- 32x32.png：扩展程序列表
- 48x48.png：扩展管理页面
- 128x128.png：Chrome应用商店（如果要发布）