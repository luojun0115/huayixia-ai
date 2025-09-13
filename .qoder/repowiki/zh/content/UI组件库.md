# UI组件库

<cite>
**本文档引用的文件**
- [options.html](file://chrome-ai-extension/options.html)
- [options.css](file://chrome-ai-extension/styles/options.css)
- [options.js](file://chrome-ai-extension/options.js)
</cite>

## 目录
1. [介绍](#介绍)
2. [服务商卡片](#服务商卡片)
3. [玻璃拟态输入框](#玻璃拟态输入框)
4. [带光晕的按钮](#带光晕的按钮)

## 介绍
本组件库文档详细说明了Chrome插件设置页面中的核心UI组件，包括其HTML结构、CSS类名、JavaScript交互逻辑和使用示例。这些组件采用了现代化的蓝紫色渐变主题，结合玻璃拟态设计和流畅的动画效果，为用户提供优质的视觉和交互体验。

**Section sources**
- [options.html](file://chrome-ai-extension/options.html#L1-L50)
- [options.css](file://chrome-ai-extension/styles/options.css#L1-L100)

## 服务商卡片

服务商卡片组件用于让用户选择AI服务提供商。每个卡片代表一个不同的AI服务商，用户可以通过点击卡片来选择对应的服务商。

### HTML结构
```html
<div class="provider-card" data-provider="openai">
    <input type="radio" id="openai" name="aiProvider" value="openai">
    <label for="openai" class="provider-label">
        <div class="provider-icon">🧠</div>
        <div class="provider-info">
            <span class="provider-name">OpenAI</span>
            <span class="provider-models">GPT-4.1, GPT-4, GPT-3.5</span>
        </div>
        <div class="check-indicator"></div>
    </label>
</div>
```

### CSS类名
- `provider-card`: 卡片容器，具有玻璃拟态效果和悬停动画
- `provider-label`: 点击区域，包含图标、信息和选中指示器
- `provider-icon`: 服务商的图标
- `provider-info`: 服务商的名称和模型信息容器
- `provider-name`: 服务商名称
- `provider-models`: 支持的模型列表
- `check-indicator`: 选中状态的视觉指示器

### JavaScript交互逻辑
当用户选择某个服务商时，系统会：
1. 更新当前选中的服务商
2. 根据所选服务商动态更新模型选项
3. 显示或隐藏相关的配置组（如自定义API地址）
4. 更新配置状态显示

```mermaid
sequenceDiagram
participant 用户
participant 卡片 as provider-card
participant JS as OptionsManager
用户->>卡片 : 点击服务商卡片
卡片->>JS : 触发radio change事件
JS->>JS : updateModelOptions(选中服务商)
JS->>JS : toggleGroups()
JS->>JS : updateConfigStatus()
JS-->>用户 : 更新界面显示
```

**Diagram sources**
- [options.html](file://chrome-ai-extension/options.html#L45-L95)
- [options.css](file://chrome-ai-extension/styles/options.css#L150-L220)
- [options.js](file://chrome-ai-extension/options.js#L100-L130)

**Section sources**
- [options.html](file://chrome-ai-extension/options.html#L45-L95)
- [options.css](file://chrome-ai-extension/styles/options.css#L150-L220)
- [options.js](file://chrome-ai-extension/options.js#L100-L130)

## 玻璃拟态输入框

玻璃拟态输入框组件提供了现代化的表单输入体验，采用半透明背景、模糊效果和精致的边框设计，创造出类似玻璃的视觉效果。

### HTML结构
```html
<div class="form-group">
    <label for="apiKey" class="form-label">
        <span class="label-icon">🔐</span>
        API 密钥
    </label>
    <div class="input-group">
        <input type="password" id="apiKey" class="form-input" placeholder="输入你的 API 密钥">
        <button type="button" class="input-action" id="toggleApiKey">
            <span class="eye-icon">👁️</span>
        </button>
    </div>
</div>
```

### CSS类名
- `form-input`: 基础输入框样式，具有玻璃拟态效果
- `form-label`: 输入框标签，包含图标和文本
- `input-group`: 包含输入框和操作按钮的容器
- `input-action`: 输入框右侧的操作按钮（如显示/隐藏密码）
- `form-select`: 下拉选择框的玻璃拟态样式
- `form-textarea`: 多行文本输入框的玻璃拟态样式

### 样式变量
- `--glass-bg`: 玻璃背景色 `rgba(255, 255, 255, 0.12)`
- `--glass-border`: 玻璃边框色 `rgba(255, 255, 255, 0.2)`
- `backdrop-filter: blur(10px)`: 背景模糊效果

### JavaScript交互逻辑
输入框的交互逻辑包括：
1. 密码显示/隐藏切换功能
2. 输入时实时更新配置状态
3. 聚焦时的视觉反馈（边框颜色变化、阴影增强）

```mermaid
flowchart TD
Start([输入框获得焦点]) --> Focus["应用聚焦样式"]
Focus --> Border["边框颜色变为青色"]
Focus --> Shadow["增强阴影效果"]
Focus --> Transform["轻微上移动画"]
Start2([用户输入内容]) --> Update["触发input事件"]
Update --> Status["调用updateConfigStatus()"]
Status --> Check["检查配置完整性"]
Check --> Display["更新状态显示"]
Start3([点击显示/隐藏按钮]) --> Toggle["togglePasswordVisibility()"]
Toggle --> CheckType["检查当前输入类型"]
CheckType --> |密码| Show["切换为文本显示"]
CheckType --> |文本| Hide["切换为密码显示"]
Show --> UpdateIcon["更新图标为🙈"]
Hide --> UpdateIcon["更新图标为👁️"]
style Start fill:#4CAF50,stroke:#388E3C
style Start2 fill:#2196F3,stroke:#1976D2
style Start3 fill:#FF9800,stroke:#F57C00
```

**Diagram sources**
- [options.html](file://chrome-ai-extension/options.html#L120-L150)
- [options.css](file://chrome-ai-extension/styles/options.css#L300-L360)
- [options.js](file://chrome-ai-extension/options.js#L180-L200)

**Section sources**
- [options.html](file://chrome-ai-extension/options.html#L120-L150)
- [options.css](file://chrome-ai-extension/styles/options.css#L300-L360)
- [options.js](file://chrome-ai-extension/options.js#L180-L200)

## 带光晕的按钮

带光晕的按钮组件提供了具有视觉吸引力的操作按钮，包含青色渐变背景、光晕阴影和精致的悬停动画效果。

### HTML结构
```html
<button type="button" id="saveSettings" class="btn btn-primary">
    <span class="btn-icon">💾</span>
    保存设置
</button>
```

### CSS类名
- `btn`: 按钮基础样式
- `btn-primary`: 主要操作按钮（青色渐变）
- `btn-secondary`: 次要操作按钮（半透明玻璃效果）
- `btn-danger`: 危险操作按钮（红色渐变）
- `btn-icon`: 按钮内的图标
- `btn::before`: 按钮的光晕滑动效果

### 样式变量
- `--secondary-gradient`: 青色渐变 `linear-gradient(135deg, #00bcd4 0%, #00acc1 100%)`
- `box-shadow`: 光晕阴影效果
- `transform: translateY(-2px)`: 悬停时的上浮动画

### JavaScript交互逻辑
按钮的交互逻辑包括：
1. 点击时的视觉反馈
2. 异步操作的状态管理（如保存中、保存成功）
3. 表单验证和错误处理

```mermaid
sequenceDiagram
participant 用户
participant 按钮 as btn-primary
participant JS as OptionsManager
用户->>按钮 : 点击"保存设置"按钮
按钮->>JS : 触发click事件
JS->>JS : saveSettings()
JS->>按钮 : 更新为"保存中..."状态
JS->>JS : 验证表单数据
alt 验证成功
JS->>JS : 调用chrome.storage.sync.set()
JS->>按钮 : 显示"保存成功"
JS->>按钮 : 按钮变为绿色
JS->>用户 : 显示成功消息
else 验证失败
JS->>按钮 : 显示"保存失败"
JS->>按钮 : 按钮变为红色
JS->>用户 : 显示错误消息
end
JS->>按钮 : 2秒后恢复原始状态
```

**Diagram sources**
- [options.html](file://chrome-ai-extension/options.html#L240-L260)
- [options.css](file://chrome-ai-extension/styles/options.css#L500-L570)
- [options.js](file://chrome-ai-extension/options.js#L300-L350)

**Section sources**
- [options.html](file://chrome-ai-extension/options.html#L240-L260)
- [options.css](file://chrome-ai-extension/styles/options.css#L500-L570)
- [options.js](file://chrome-ai-extension/options.js#L300-L350)