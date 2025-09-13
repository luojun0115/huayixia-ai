# 外部AI API集成规范

<cite>
**本文档引用文件**  
- [background.js](file://chrome-ai-extension/background.js)
- [content-script.js](file://chrome-ai-extension/content-script.js)
- [options.js](file://chrome-ai-extension/options.js)
- [popup.js](file://chrome-ai-extension/popup.js)
- [文本解释功能调试指南.md](file://文本解释功能调试指南.md)
</cite>

## 目录
1. [引言](#引言)
2. [AIAPIHandler类结构与初始化](#aiapihandler类结构与初始化)
3. [核心方法fetchExplanation()详解](#核心方法fetchexplanation详解)
4. [HTTP请求构建与通信机制](#http请求构建与通信机制)
5. [各AI服务商API集成细节](#各ai服务商api集成细节)
6. [错误分类与处理策略](#错误分类与处理策略)
7. [调用链路分析：从'explainText'消息到响应解析](#调用链路分析从explaintext消息到响应解析)
8. [新增AI模型的扩展指南](#新增ai模型的扩展指南)
9. [总结](#总结)

## 引言
本规范文档旨在深入说明Chrome浏览器插件中`AIAPIHandler`类如何统一集成多个外部AI服务（包括OpenAI、Gemini、Claude、DeepSeek等），实现对文本解释功能的统一调用接口。文档详细描述了参数传递、请求构造、响应解析、错误处理及扩展机制，为开发者提供完整的集成参考。

## AIAPIHandler类结构与初始化

`AIAPIHandler`类是整个AI服务调用的核心控制器，负责接收来自内容脚本和弹窗的消息，并根据配置调用相应的AI API。

该类在构造函数中调用`init()`方法，注册Chrome运行时消息监听器，监听两类关键消息：
- `EXPLAIN_TEXT`：触发文本解释流程
- `TEST_CONNECTION`：测试API连接可用性

通过`return true`保持异步响应通道开放，确保能够异步返回结果。

**节段来源**
- [background.js](file://chrome-ai-extension/background.js#L1-L30)

## 核心方法fetchExplanation详解

虽然代码中未直接命名为`fetchExplanation`，但其功能由`handleExplainText`方法实现，对外表现为一个统一的解释接口。

### 参数定义
| 参数名 | 类型 | 说明 |
|--------|------|------|
| text | string | 用户选中的待解释文本 |
| settings | object | AI服务配置对象，包含以下关键字段：<br> - `modelProvider`: AI服务提供商（如openai、gemini）<br> - `modelName` / `customModel`: 模型名称<br> - `apiKey`: API密钥<br> - `baseUrl`: 自定义API基础地址（仅自定义模式）<br> - `systemPrompt`: 系统提示词<br> - `temperature`: 温度参数<br> - `maxTokens`: 最大生成token数 |

### 返回值类型
方法本身不直接返回Promise，而是通过`sendResponse`回调函数传递结果。最终返回结构为：
```json
{
  "success": boolean,
  "explanation": string, // 成功时返回解释文本
  "error": string        // 失败时返回错误信息
}
```
因此，从调用者视角看，其行为等价于返回 `Promise<ExplanationResult>`。

**节段来源**
- [background.js](file://chrome-ai-extension/background.js#L32-L60)

## HTTP请求构建与通信机制

### 请求头设置
所有请求均设置标准的`Content-Type: application/json`。各服务商认证方式如下：

| 服务商 | 认证方式 | Header字段 |
|--------|----------|-----------|
| OpenAI | Bearer Token | `Authorization: Bearer <API_KEY>` |
| Gemini | API Key in URL | 作为查询参数附加在URL末尾 |
| Claude | API Key | `x-api-key: <API_KEY>` |
| DeepSeek | Bearer Token | `Authorization: Bearer <API_KEY>` |
| 自定义 | Bearer Token | `Authorization: Bearer <API_KEY>` |

### 请求体序列化
请求体统一使用JSON格式序列化，包含模型、消息列表、温度、最大token等参数。以OpenAI为例：
```json
{
  "model": "gpt-4.1",
  "messages": [
    {"role": "system", "content": "..."},
    {"role": "user", "content": "..."}
  ],
  "temperature": 0.7,
  "max_tokens": 1000
}
```

### 超时与错误处理
尽管未显式设置超时时间，但`fetch`默认行为会在网络异常或长时间无响应时抛出错误。错误处理流程包括：
1. 检查`response.ok`
2. 尝试解析JSON错误信息
3. 若失败则读取纯文本响应
4. 特殊处理HTML响应（判断是否被代理拦截）

**节段来源**
- [background.js](file://chrome-ai-extension/background.js#L100-L150)

## 各AI服务商API集成细节

### API端点URL模板与认证方式
| 服务商 | API端点模板 | API密钥位置 | 请求方法 |
|-------|-------------|------------|---------|
| OpenAI | `https://api.openai.com/v1/chat/completions` | Header: `Authorization` | POST |
| Gemini | `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` | URL参数: `?key=<API_KEY>` | POST |
| Claude | `https://api.anthropic.com/v1/messages` | Header: `x-api-key` | POST |
| DeepSeek | `https://api.deepseek.com/v1/chat/completions` | Header: `Authorization` | POST |
| 自定义 | 用户配置的`baseUrl` | Header: `Authorization` | POST |

### 响应数据结构差异
| 服务商 | 主要响应字段 | 内容路径 |
|-------|-------------|---------|
| OpenAI | `choices[0].message.content` | `data.choices[0].message.content` |
| Gemini | `candidates[0].content.parts[0].text` | `data.candidates[0].content.parts[0].text` |
| Claude | `content[0].text` | `data.content[0].text` |
| DeepSeek | `choices[0].message.content` | `data.choices[0].message.content` |
| 自定义 | 多格式兼容解析 | 支持多种响应格式自动识别 |

**节段来源**
- [background.js](file://chrome-ai-extension/background.js#L151-L450)

## 错误分类与处理策略

### 错误分类
| 错误类型 | HTTP状态码 | 处理策略 |
|---------|-----------|--------|
| 429 限流 | 429 | 提示“请求过于频繁，请稍等片刻后重试” |
| 401 鉴权失败 | 401 | 提示“API密钥认证失败，请检查密钥是否正确或已过期” |
| 5xx 服务端错误 | 500+ | 提示“AI服务暂时出现异常，请稍后重试” |
| 网络超时 | - | 提示“请求超时，请检查网络连接质量” |
| HTML响应 | - | 判断为地址错误或代理拦截，提示用户检查配置 |

### 重试逻辑
当前实现中未内置自动重试机制，但提供了清晰的错误提示，便于用户手动重试。对于429错误，建议用户等待后再试；对于网络问题，建议检查连接后重试。

错误信息通过`getErrorMessage()`方法进行语义化转换，提升用户体验。

**节段来源**
- [background.js](file://chrome-ai-extension/background.js#L600-L669)

## 调用链路分析：从'explainText'消息到响应解析

### 完整调用流程
```mermaid
sequenceDiagram
participant ContentScript as content-script.js
participant Background as background.js
participant OpenAI as OpenAI API
participant Gemini as Gemini API
participant Claude as Claude API
participant DeepSeek as DeepSeek API
ContentScript->>Background : 发送 'EXPLAIN_TEXT' 消息
Background->>Background : validate settings
alt 配置不完整
Background-->>ContentScript : 返回配置错误
else 配置完整
Background->>OpenAI : callOpenAI()
Background->>Gemini : callGemini()
Background->>Claude : callClaude()
Background->>DeepSeek : callDeepSeek()
OpenAI-->>Background : 返回JSON响应
Gemini-->>Background : 返回JSON响应
Claude-->>Background : 返回JSON响应
DeepSeek-->>Background : 返回JSON响应
Background->>Background : 解析响应内容
Background-->>ContentScript : sendResponse(explanation)
end
ContentScript->>ContentScript : 显示解释结果
```

**图示来源**
- [background.js](file://chrome-ai-extension/background.js#L32-L60)
- [content-script.js](file://chrome-ai-extension/content-script.js#L198-L229)

### 关键调用节点
1. **content-script.js**：用户选择文本后，通过`chrome.runtime.sendMessage`发送`EXPLAIN_TEXT`消息。
2. **background.js**：`AIAPIHandler`监听消息，调用`handleExplainText`。
3. **callAIAPI**：根据`settings.modelProvider`分发到具体服务商调用方法。
4. **各callXXX方法**：构建请求、发送、解析响应。
5. **sendResponse**：将结果回传给content script。

**节段来源**
- [content-script.js](file://chrome-ai-extension/content-script.js#L198-L229)
- [background.js](file://chrome-ai-extension/background.js#L32-L60)

## 新增AI模型的扩展指南

### 步骤1：新增模型枚举
在`options.js`中扩展`modelOptions`对象，添加新服务商及其模型列表：
```javascript
this.modelOptions['newprovider'] = [
    { value: 'model-v1', text: 'Model V1 (最新)' }
];
```

### 步骤2：编写请求适配器
在`background.js`中添加`callNewProvider`方法，遵循统一接口：
```javascript
async callNewProvider(text, settings) {
    // 构建请求
    // 发送fetch
    // 解析响应
    // 返回文本
}
```

并在`callAIAPI`中注册：
```javascript
case 'newprovider':
    return await this.callNewProvider(text, { ...settings, modelName });
```

### 步骤3：测试验证
1. 在设置页面选择新服务商并填写API密钥。
2. 使用“测试连接”功能验证基础连通性。
3. 选择文本触发解释，观察控制台日志与响应结果。
4. 检查错误处理是否正常（如错误密钥、无效模型等）。

建议参考`文本解释功能调试指南.md`中的日志模式进行验证。

**节段来源**
- [options.js](file://chrome-ai-extension/options.js#L10-L50)
- [background.js](file://chrome-ai-extension/background.js#L100-L669)
- [文本解释功能调试指南.md](file://文本解释功能调试指南.md#L0-L84)

## 总结
`AIAPIHandler`类通过统一的接口封装了多个AI服务商的调用逻辑，实现了灵活可扩展的AI集成架构。其设计充分考虑了配置验证、错误处理、响应兼容性等问题，为用户提供稳定可靠的文本解释服务。未来新增模型只需遵循既定模式编写适配器即可快速集成。