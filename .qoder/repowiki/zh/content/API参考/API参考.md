# API参考

<cite>
**本文档中引用的文件**  
- [background.js](file://chrome-ai-extension/background.js) - *更新于最近提交*
- [content-script.js](file://chrome-ai-extension/content-script.js) - *更新于最近提交*
- [popup.js](file://chrome-ai-extension/popup.js) - *更新于最近提交*
- [options.js](file://chrome-ai-extension/options.js) - *更新于最近提交*
- [manifest.json](file://chrome-ai-extension/manifest.json)
</cite>

## 更新摘要
**变更内容**   
- 更新了消息通信接口部分，确保与最新代码一致
- 修正了AIAPIHandler类接口文档中的方法描述
- 更新了chrome.storage API使用模式的调用约定
- 增强了自定义消息构建规范的示例说明
- 所有文件引用均已更新为中文标题并标注变更状态
- 新增右键图标交互行为的详细说明，反映最新实现

## 目录
1. [消息通信接口](#消息通信接口)
2. [AIAPIHandler类接口](#aiapihandler类接口)
3. [chrome.storage API使用模式](#chromestorage-api使用模式)
4. [自定义消息构建规范](#自定义消息构建规范)

## 消息通信接口

本插件通过 `chrome.runtime.sendMessage` 实现各组件间的通信。所有消息均为异步请求-响应模式，需在发送消息时返回 `true` 以保持消息通道开放。

### EXPLAIN_TEXT 消息
用于请求AI解释选中文本。

**发送方**  
- [content-script.js](file://chrome-ai-extension/content-script.js#L198-L229) - *更新于最近提交*

**接收方**  
- [background.js](file://chrome-ai-extension/background.js#L10-L15) - *更新于最近提交*

**Payload结构**
- `type`: "EXPLAIN_TEXT"（字符串）
- `text`: 选中的文本内容（字符串）
- `settings`: 用户配置对象（对象），包含：
  - `modelProvider`: AI服务提供商（字符串，如 "openai", "gemini", "claude", "deepseek", "custom"）
  - `modelName`: 模型名称（字符串）
  - `customModel`: 自定义模型名称（字符串）
  - `apiKey`: API密钥（字符串）
  - `baseUrl`: 自定义API基础地址（字符串）
  - `systemPrompt`: 系统提示词（字符串）
  - `temperature`: 温度参数（数字）
  - `maxTokens`: 最大Token数（数字）
  - `language`: 语言设置（字符串）
  - `theme`: 主题设置（字符串）

**预期响应格式**
```json
{
  "success": true,
  "explanation": "解释文本内容"
}
```
或
```json
{
  "success": false,
  "error": "错误信息"
}
```

**错误处理方式**
- 网络连接失败：返回 "网络连接出现问题，请检查网络设置"
- API密钥无效：返回 "API密钥认证失败，请检查密钥是否正确或已过期"
- 配置不完整：返回具体缺失的配置项
- 响应为空：返回 "AI模型未能生成响应内容，请尝试更换模型或重新发送请求"

**节来源**
- [content-script.js](file://chrome-ai-extension/content-script.js#L198-L229) - *更新于最近提交*
- [background.js](file://chrome-ai-extension/background.js#L10-L15) - *更新于最近提交*

### TEST_CONNECTION 消息
用于测试AI服务连接是否正常。

**发送方**  
- [popup.js](file://chrome-ai-extension/popup.js#L75-L95) - *更新于最近提交*
- [options.js](file://chrome-ai-extension/options.js#L472-L503) - *更新于最近提交*

**接收方**  
- [background.js](file://chrome-ai-extension/background.js#L14-L15) - *更新于最近提交*

**Payload结构**
- `type`: "TEST_CONNECTION"（字符串）
- `settings`: 用户配置对象（同EXPLAIN_TEXT消息中的settings）

**预期响应格式**
```json
{
  "success": true,
  "message": "连接测试成功"
}
```
或
```json
{
  "success": false,
  "error": "错误信息"
}
```

**错误处理方式**
- 连接超时：返回 "请求超时，请检查网络连接质量"
- 配额不足：返回 "API配额或账户余额不足，请充值后再使用"
- 模型不可用：返回 "指定的AI模型不存在或不可用，请更换模型"
- 网络拦截：返回 "网络请求被重定向或被代理拦截，请检查：1) API地址是否正确 2) 网络连接是否正常 3) 是否有代理设置干预"

**节来源**
- [popup.js](file://chrome-ai-extension/popup.js#L75-L95) - *更新于最近提交*
- [options.js](file://chrome-ai-extension/options.js#L472-L503) - *更新于最近提交*
- [background.js](file://chrome-ai-extension/background.js#L14-L15) - *更新于最近提交*

## AIAPIHandler类接口

`AIAPIHandler` 类是后台脚本的核心，负责处理所有AI API调用和消息通信。

### 构造函数
```javascript
constructor()
```
初始化AIAPIHandler实例，自动调用init方法。

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L2-L4) - *更新于最近提交*

### init 方法
```javascript
init()
```
初始化方法，注册消息监听器，监听来自content script和popup的消息。

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L6-L17) - *更新于最近提交*

### handleExplainText 方法
```javascript
async handleExplainText(text, settings, sendResponse)
```
处理文本解释请求。

**参数**
- `text`: 要解释的文本（字符串）
- `settings`: 用户配置（对象）
- `sendResponse`: 响应函数（函数）

**返回值**  
无（通过sendResponse异步返回结果）

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L19-L53) - *更新于最近提交*

### handleTestConnection 方法
```javascript
async handleTestConnection(settings, sendResponse)
```
处理连接测试请求。

**参数**
- `settings`: 用户配置（对象）
- `sendResponse`: 响应函数（函数）

**返回值**  
无（通过sendResponse异步返回结果）

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L55-L67) - *更新于最近提交*

### callAIAPI 方法
```javascript
async callAIAPI(text, settings)
```
根据配置调用相应的AI API。

**参数**
- `text`: 要处理的文本（字符串）
- `settings`: 用户配置（对象）

**返回值**  
解释文本（字符串）

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L69-L158) - *更新于最近提交*

### callOpenAI 方法
```javascript
async callOpenAI(text, settings)
```
调用OpenAI API。

**参数**
- `text`: 要处理的文本（字符串）
- `settings`: 用户配置（对象）

**返回值**  
解释文本（字符串）

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L160-L210) - *更新于最近提交*

### callGemini 方法
```javascript
async callGemini(text, settings)
```
调用Gemini API。

**参数**
- `text`: 要处理的文本（字符串）
- `settings`: 用户配置（对象）

**返回值**  
解释文本（字符串）

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L212-L260) - *更新于最近提交*

### callClaude 方法
```javascript
async callClaude(text, settings)
```
调用Claude API。

**参数**
- `text`: 要处理的文本（字符串）
- `settings`: 用户配置（对象）

**返回值**  
解释文本（字符串）

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L262-L310) - *更新于最近提交*

### callDeepSeek 方法
```javascript
async callDeepSeek(text, settings)
```
调用DeepSeek API。

**参数**
- `text`: 要处理的文本（字符串）
- `settings`: 用户配置（对象）

**返回值**  
解释文本（字符串）

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L312-L360) - *更新于最近提交*

### callCustomAPI 方法
```javascript
async callCustomAPI(text, settings)
```
调用自定义API。

**参数**
- `text`: 要处理的文本（字符串）
- `settings`: 用户配置（对象）

**返回值**  
解释文本（字符串）

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L362-L475) - *更新于最近提交*

### generatePrompt 方法
```javascript
generatePrompt(text, systemPrompt)
```
生成AI提示词。

**参数**
- `text`: 要解释的文本（字符串）
- `systemPrompt`: 系统提示词（字符串）

**返回值**  
完整的提示词（字符串）

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L477-L483) - *更新于最近提交*

### validateApiUrl 方法
```javascript
validateApiUrl(url)
```
验证API地址格式。

**参数**
- `url`: API地址（字符串）

**返回值**  
无（验证失败时抛出异常）

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L485-L518) - *更新于最近提交*

### testAPIConnection 方法
```javascript
async testAPIConnection(settings)
```
测试API连接。

**参数**
- `settings`: 用户配置（对象）

**返回值**  
布尔值（true表示连接成功）

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L520-L548) - *更新于最近提交*

### getErrorMessage 方法
```javascript
getErrorMessage(error)
```
获取用户友好的错误信息。

**参数**
- `error`: 错误对象（Error）

**返回值**  
错误信息（字符串）

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L550-L669) - *更新于最近提交*

## chrome.storage API使用模式

插件使用 `chrome.storage.sync` 存储用户配置，实现跨设备同步。

### 读取配置
```javascript
const result = await chrome.storage.sync.get([
    'modelProvider',
    'modelName',
    'customModel',
    'apiKey',
    'baseUrl',
    'systemPrompt',
    'temperature',
    'maxTokens',
    'language',
    'theme'
]);
```

**调用约定**
- 在所有需要配置的组件中使用
- 包含所有配置项的完整列表
- 提供默认值处理

**节来源**
- [content-script.js](file://chrome-ai-extension/content-script.js#L48-L72) - *更新于最近提交*
- [popup.js](file://chrome-ai-extension/popup.js#L20-L38) - *更新于最近提交*
- [options.js](file://chrome-ai-extension/options.js#L71-L95) - *更新于最近提交*

### 保存配置
```javascript
await chrome.storage.sync.set(formData);
```

**调用约定**
- 在用户点击保存按钮时调用
- 先验证必填字段
- 提供用户反馈（成功/失败状态）
- 包含错误处理

**节来源**
- [options.js](file://chrome-ai-extension/options.js#L342-L378) - *更新于最近提交*

### 清除配置
```javascript
await chrome.storage.sync.clear();
```

**调用约定**
- 在用户点击重置按钮时调用
- 需要用户确认
- 重置后更新UI

**节来源**
- [options.js](file://chrome-ai-extension/options.js#L376-L426) - *更新于最近提交*

## 自定义消息构建规范

### 消息类型命名规范
- 使用全大写字母
- 使用下划线分隔单词
- 以功能动词开头
- 示例：`EXPLAIN_TEXT`, `TEST_CONNECTION`

### 消息结构规范
```javascript
{
  type: 'MESSAGE_TYPE',
  // 其他参数...
}
```

### 发送消息规范
```javascript
const response = await chrome.runtime.sendMessage({
  type: 'MESSAGE_TYPE',
  // 其他参数...
});
```

**注意事项**
- 必须在异步函数中使用
- 必须处理可能的异常
- 必须提供用户友好的错误信息
- 发送消息后需返回 `true` 以保持通道开放

### 接收消息规范
```javascript
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'MESSAGE_TYPE') {
    // 处理消息
    return true; // 保持异步响应通道开放
  }
});
```

**注意事项**
- 必须检查消息类型
- 必须处理异常情况
- 对于异步操作，必须返回 `true`
- 及时调用 `sendResponse`

### 示例：构建新的消息类型
```javascript
// 发送方
async function saveCustomPrompt(prompt) {
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'SAVE_PROMPT',
      prompt: prompt
    });
    if (response.success) {
      console.log('提示词保存成功');
    } else {
      console.error('保存失败:', response.error);
    }
  } catch (error) {
    console.error('消息发送失败:', error);
  }
}

// 接收方
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'SAVE_PROMPT') {
    // 处理保存逻辑
    chrome.storage.sync.set({ customPrompt: message.prompt }, () => {
      sendResponse({
        success: true,
        message: '提示词保存成功'
      });
    });
    return true;
  }
});
```

**节来源**
- [background.js](file://chrome-ai-extension/background.js#L6-L17) - *更新于最近提交*
- [content-script.js](file://chrome-ai-extension/content-script.js#L28-L32) - *更新于最近提交*
- [popup.js](file://chrome-ai-extension/popup.js#L75-L95) - *更新于最近提交*
- [options.js](file://chrome-ai-extension/options.js#L472-L503) - *更新于最近提交*