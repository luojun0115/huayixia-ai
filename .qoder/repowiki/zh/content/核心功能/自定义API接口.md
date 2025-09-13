# 自定义API接口

<cite>
**本文档引用文件**  
- [options.html](file://chrome-ai-extension/options.html)
- [options.js](file://chrome-ai-extension/options.js)
- [background.js](file://chrome-ai-extension/background.js)
</cite>

## 目录
1. [自定义API功能概述](#自定义api功能概述)
2. [设置页面实现](#设置页面实现)
3. [配置管理与存储](#配置管理与存储)
4. [后台服务请求处理](#后台服务请求处理)
5. [请求构造与兼容性](#请求构造与兼容性)
6. [错误处理与调试](#错误处理与调试)

## 自定义API功能概述

本扩展支持用户配置自定义API端点，允许连接本地大模型服务或反向代理服务。当用户在设置中选择"自定义API"作为服务提供商时，系统将使用用户指定的API地址而非默认服务商地址。该功能通过`chrome.storage.sync`实现配置的持久化存储，并在后台服务中根据配置动态构造请求。

**Section sources**
- [options.html](file://chrome-ai-extension/options.html#L108-L120)
- [background.js](file://chrome-ai-extension/background.js#L434-L472)

## 设置页面实现

在`options.html`中，用户可通过专门的表单输入自定义API端点URL。当选择"自定义API"提供商时，隐藏的`baseUrlGroup`表单组将显示，包含一个URL输入框用于填写基础API地址。

```mermaid
flowchart TD
A[用户访问options.html] --> B{选择服务提供商}
B --> |选择"自定义API"| C[显示基础URL输入框]
B --> |选择其他提供商"| D[隐藏基础URL输入框]
C --> E[用户输入自定义API地址]
E --> F[保存设置]
```

**Diagram sources**
- [options.html](file://chrome-ai-extension/options.html#L146-L160)

**Section sources**
- [options.html](file://chrome-ai-extension/options.html#L146-L160)
- [options.js](file://chrome-ai-extension/options.js#L146-L169)

## 配置管理与存储

`OptionsManager`类负责管理设置页面的逻辑，通过`chrome.storage.sync` API将用户配置保存到浏览器同步存储中。当用户点击"保存设置"按钮时，系统会验证必填字段并保存配置。

```mermaid
sequenceDiagram
participant User as 用户
participant UI as 设置界面
participant OptionsManager as OptionsManager
participant Storage as chrome.storage.sync
User->>UI : 输入自定义API地址
UI->>OptionsManager : 触发保存事件
OptionsManager->>OptionsManager : 验证配置完整性
OptionsManager->>Storage : 调用set()保存配置
Storage-->>OptionsManager : 确认保存成功
OptionsManager->>UI : 更新界面状态
UI->>User : 显示保存成功消息
```

**Diagram sources**
- [options.js](file://chrome-ai-extension/options.js#L342-L378)

**Section sources**
- [options.js](file://chrome-ai-extension/options.js#L342-L378)
- [options.js](file://chrome-ai-extension/options.js#L25-L69)

## 后台服务请求处理

在`background.js`中，`AIAPIHandler`根据用户配置决定使用哪个API端点。当服务提供商为"custom"时，系统调用`callCustomAPI`方法，使用用户指定的`baseUrl`进行请求。

```mermaid
flowchart TD
A[收到EXPLAIN_TEXT消息] --> B{服务提供商}
B --> |custom| C[调用callCustomAPI]
B --> |openai| D[调用callOpenAI]
B --> |gemini| E[调用callGemini]
B --> |claude| F[调用callClaude]
B --> |deepseek| G[调用callDeepSeek]
C --> H[使用baseUrl发送请求]
D --> I[使用OpenAI默认地址]
E --> J[使用Gemini默认地址]
F --> K[使用Claude默认地址]
G --> L[使用DeepSeek默认地址]
```

**Diagram sources**
- [background.js](file://chrome-ai-extension/background.js#L434-L472)

**Section sources**
- [background.js](file://chrome-ai-extension/background.js#L434-L472)
- [background.js](file://chrome-ai-extension/background.js#L470-L494)

## 请求构造与兼容性

`callCustomAPI`方法构造符合OpenAI API规范的请求，支持非标准部署场景。请求头包含必要的认证和内容类型信息。

### 请求头设置

- **Authorization**: `Bearer ${apiKey}` - 动态生成的认证令牌
- **Content-Type**: `application/json` - 指定请求体为JSON格式
- **Accept**: 未显式设置，使用fetch默认值

```mermaid
flowchart LR
A[请求构造] --> B[设置URL]
A --> C[设置方法为POST]
A --> D[设置请求头]
D --> D1[Content-Type: application/json]
D --> D2[Authorization: Bearer ***]
A --> E[设置请求体]
E --> E1[包含model、messages等字段]
A --> F[发送fetch请求]
```

**Diagram sources**
- [background.js](file://chrome-ai-extension/background.js#L434-L472)

**Section sources**
- [background.js](file://chrome-ai-extension/background.js#L434-L472)
- [background.js](file://chrome-ai-extension/background.js#L493-L522)

### 代码示例

#### curl示例
```bash
curl -X POST "https://your-custom-api.com/v1/chat/completions" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-api-key" \
  -d '{
    "model": "your-model-name",
    "messages": [
      {
        "role": "system",
        "content": "你是一个有用的AI助手"
      },
      {
        "role": "user",
        "content": "需要解释的文本"
      }
    ],
    "temperature": 0.7,
    "max_tokens": 1000
  }'
```

#### JavaScript fetch示例
```javascript
fetch('https://your-custom-api.com/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer your-api-key'
  },
  body: JSON.stringify({
    model: 'your-model-name',
    messages: [
      {role: 'system', content: '你是一个有用的AI助手'},
      {role: 'user', content: '需要解释的文本'}
    ],
    temperature: 0.7,
    max_tokens: 1000
  })
})
```

## 错误处理与调试

系统实现了全面的错误处理机制，能够识别和处理多种常见问题。

### 常见错误类型

| 错误类型 | 原因 | 解决方案 |
|---------|------|---------|
| CORS限制 | 跨域请求被阻止 | 配置服务器CORS策略或使用代理 |
| SSL证书问题 | 自签名证书或证书过期 | 使用有效证书或配置信任策略 |
| 响应格式不匹配 | 返回非JSON格式数据 | 检查API端点是否正确 |
| 网络连接问题 | 无法访问API地址 | 检查网络连接和防火墙设置 |

### 错误处理流程

```mermaid
flowchart TD
A[发送请求] --> B{响应是否成功}
B --> |否| C[检查响应Content-Type]
C --> |text/html| D[提示返回HTML页面]
C --> |application/json| E[解析JSON错误]
C --> |其他| F[读取文本响应]
B --> |是| G[检查Content-Type]
G --> |text/html| H[提示返回HTML页面]
G --> |application/json| I[解析JSON响应]
I --> J[尝试多种响应格式解析]
J --> |成功| K[返回解释结果]
J --> |失败| L[提示无法解析响应]
```

**Diagram sources**
- [background.js](file://chrome-ai-extension/background.js#L470-L494)
- [background.js](file://chrome-ai-extension/background.js#L493-L522)

**Section sources**
- [background.js](file://chrome-ai-extension/background.js#L470-L494)
- [background.js](file://chrome-ai-extension/background.js#L493-L522)
- [background.js](file://chrome-ai-extension/background.js#L630-L672)

系统通过`getErrorMessage`方法提供用户友好的错误信息，包括：
- 网络连接问题
- 认证失败
- 请求频率限制
- 配额不足
- 模型不存在
- 内容过滤
- 响应格式异常

这些错误处理机制确保用户能够快速识别和解决配置问题，提高使用体验。