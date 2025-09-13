// Background Script - 处理AI API调用和消息通信
class AIAPIHandler {
    constructor() {
        this.init();
    }
    
    init() {
        // 监听来自content script和popup的消息
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            if (message.type === 'EXPLAIN_TEXT') {
                this.handleExplainText(message.text, message.settings, sendResponse);
                return true; // 保持消息通道开放以进行异步响应
            } else if (message.type === 'TEST_CONNECTION') {
                this.handleTestConnection(message.settings, sendResponse);
                return true;
            }
        });
        
        console.log('AI API Handler 已启动');
    }
    
    async handleExplainText(text, settings, sendResponse) {
        console.log('处理文本解释请求:', {
            textLength: text.length,
            textPreview: text.substring(0, 50) + '...',
            provider: settings.modelProvider,
            model: settings.modelName || settings.customModel,
            hasApiKey: !!settings.apiKey,
            hasBaseUrl: !!settings.baseUrl
        });
        
        try {
            const explanation = await this.callAIAPI(text, settings);
            console.log('解释成功:', {
                explanationLength: explanation.length,
                preview: explanation.substring(0, 100) + '...'
            });
            
            sendResponse({
                success: true,
                explanation: explanation
            });
        } catch (error) {
            console.error('AI解释失败:', {
                error: error.message,
                stack: error.stack,
                provider: settings.modelProvider,
                model: settings.modelName || settings.customModel
            });
            
            sendResponse({
                success: false,
                error: this.getErrorMessage(error)
            });
        }
    }
    
    async handleTestConnection(settings, sendResponse) {
        try {
            await this.testAPIConnection(settings);
            sendResponse({
                success: true,
                message: '连接测试成功'
            });
        } catch (error) {
            console.error('连接测试失败:', error);
            sendResponse({
                success: false,
                error: this.getErrorMessage(error)
            });
        }
    }
    
    async callAIAPI(text, settings) {
        // 详细的配置验证
        const missingConfigs = [];

        if (!settings.modelProvider) {
            missingConfigs.push('AI服务提供商');
        }

        if (!settings.apiKey || settings.apiKey.trim() === '') {
            missingConfigs.push('API密钥');
        }

        // 根据不同的提供商检查特定配置
        switch (settings.modelProvider) {
            case 'openai':
                if (!settings.modelName && !settings.customModel) {
                    missingConfigs.push('模型名称');
                }
                break;
            case 'gemini':
                if (!settings.modelName && !settings.customModel) {
                    missingConfigs.push('Gemini模型名称');
                }
                break;
            case 'claude':
                if (!settings.modelName && !settings.customModel) {
                    missingConfigs.push('Claude模型名称');
                }
                break;
            case 'deepseek':
                if (!settings.modelName && !settings.customModel) {
                    missingConfigs.push('DeepSeek模型名称');
                }
                break;
            case 'custom':
                if (!settings.baseUrl || settings.baseUrl.trim() === '') {
                    missingConfigs.push('API地址');
                }
                if (!settings.modelName && !settings.customModel) {
                    missingConfigs.push('模型名称');
                }
                break;
        }

        if (missingConfigs.length > 0) {
            throw new Error(`配置不完整，请在插件设置中配置：${missingConfigs.join('、')}`);
        }

        if (!settings.modelProvider) {
            throw new Error('请选择AI服务提供商（OpenAI、Gemini、Claude或自定义）');
        }

        // 使用自定义模型名称（如果提供）
        const modelName = settings.customModel || settings.modelName;

        switch (settings.modelProvider) {
            case 'openai':
                return await this.callOpenAI(text, { ...settings, modelName });
            case 'gemini':
                return await this.callGemini(text, { ...settings, modelName });
            case 'claude':
                return await this.callClaude(text, { ...settings, modelName });
            case 'deepseek':
                return await this.callDeepSeek(text, { ...settings, modelName });
            case 'custom':
                return await this.callCustomAPI(text, { ...settings, modelName });
            default:
                throw new Error(`不支持的AI服务提供商：${settings.modelProvider}`);
        }
    }
    
    async callOpenAI(text, settings) {
        const apiUrl = 'https://api.openai.com/v1/chat/completions';
        
        const prompt = this.generatePrompt(text, settings.systemPrompt);
        
        const requestBody = {
            model: settings.modelName || 'gpt-4.1',
            messages: [
                {
                    role: 'system',
                    content: settings.systemPrompt || '你是一个专业的文本解释助手。请用简洁明了的语言解释用户选中的文本内容。'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            temperature: parseFloat(settings.temperature) || 0.7,
            max_tokens: parseInt(settings.maxTokens) || 1000
        };
        
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${settings.apiKey}`
            },
            body: JSON.stringify(requestBody)
        });
        
        if (!response.ok) {
            let errorText;
            try {
                // 克隆响应以避免流被读取多次
                const clonedResponse = response.clone();
                const errorData = await clonedResponse.json();
                errorText = errorData.error?.message || JSON.stringify(errorData);
            } catch (jsonError) {
                // 如果无法解析JSON，说明返回的可能是HTML或其他非 JSON格式
                try {
                    errorText = await response.text();
                    if (errorText.includes('<!doctype') || errorText.includes('<html')) {
                        errorText = `OpenAI API地址可能不正确或被代理拦截，返回了HTML页面。请检查网络连接和API地址。`;
                    } else {
                        errorText = `OpenAI API响应格式错误。HTTP ${response.status}: ${errorText.substring(0, 200)}`;
                    }
                } catch (textError) {
                    errorText = `OpenAI API请求失败 (${response.status}): 无法读取响应内容`;
                }
            }
            throw new Error(errorText);
        }
        
        const data = await response.json();

        if (!data.choices || data.choices.length === 0) {
            throw new Error('AI返回了空的响应');
        }

        const message = data.choices[0].message;
        if (!message || !message.content || message.content.trim().length === 0) {
            throw new Error('语言模型没有提供助手消息');
        }

        return message.content.trim();
    }
    
    async callGemini(text, settings) {
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${settings.modelName || 'gemini-pro'}:generateContent`;
        
        const prompt = this.generatePrompt(text, settings.systemPrompt);
        
        const requestBody = {
            contents: [{
                parts: [{
                    text: prompt
                }]
            }],
            generationConfig: {
                temperature: parseFloat(settings.temperature) || 0.7,
                maxOutputTokens: parseInt(settings.maxTokens) || 1000
            }
        };
        
        const response = await fetch(`${apiUrl}?key=${settings.apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });
        
        if (!response.ok) {
            let errorText;
            try {
                // 克隆响应以避免流被读取多次
                const clonedResponse = response.clone();
                const errorData = await clonedResponse.json();
                errorText = errorData.error?.message || JSON.stringify(errorData);
            } catch (jsonError) {
                try {
                    errorText = await response.text();
                    if (errorText.includes('<!doctype') || errorText.includes('<html')) {
                        errorText = `Gemini API地址可能不正确或被代理拦截，返回了HTML页面。请检查网络连接和API地址。`;
                    } else {
                        errorText = `Gemini API响应格式错误。HTTP ${response.status}: ${errorText.substring(0, 200)}`;
                    }
                } catch (textError) {
                    errorText = `Gemini API请求失败 (${response.status}): 无法读取响应内容`;
                }
            }
            throw new Error(errorText);
        }
        
        const data = await response.json();
        
        if (!data.candidates || data.candidates.length === 0) {
            throw new Error('Gemini返回了空的响应');
        }

        const candidate = data.candidates[0];
        if (!candidate || !candidate.content || !candidate.content.parts ||
            candidate.content.parts.length === 0 || !candidate.content.parts[0].text) {
            throw new Error('语言模型没有提供助手消息');
        }

        return candidate.content.parts[0].text.trim();
    }
    
    async callClaude(text, settings) {
        const apiUrl = 'https://api.anthropic.com/v1/messages';
        
        const prompt = this.generatePrompt(text, settings.systemPrompt);
        
        const requestBody = {
            model: settings.modelName || 'claude-3-sonnet-20240229',
            max_tokens: parseInt(settings.maxTokens) || 1000,
            temperature: parseFloat(settings.temperature) || 0.7,
            system: settings.systemPrompt || '你是一个专业的文本解释助手。请用简洁明了的语言解释用户选中的文本内容。',
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ]
        };
        
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': settings.apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify(requestBody)
        });
        
        if (!response.ok) {
            let errorText;
            try {
                // 克隆响应以避免流被读取多次
                const clonedResponse = response.clone();
                const errorData = await clonedResponse.json();
                errorText = errorData.error?.message || JSON.stringify(errorData);
            } catch (jsonError) {
                try {
                    errorText = await response.text();
                    if (errorText.includes('<!doctype') || errorText.includes('<html')) {
                        errorText = `Claude API地址可能不正确或被代理拦截，返回了HTML页面。请检查网络连接和API地址。`;
                    } else {
                        errorText = `Claude API响应格式错误。HTTP ${response.status}: ${errorText.substring(0, 200)}`;
                    }
                } catch (textError) {
                    errorText = `Claude API请求失败 (${response.status}): 无法读取响应内容`;
                }
            }
            throw new Error(errorText);
        }
        
        const data = await response.json();
        
        if (!data.content || data.content.length === 0) {
            throw new Error('AI返回了空的响应');
        }

        const content = data.content[0];
        if (!content || !content.text || content.text.trim().length === 0) {
            throw new Error('语言模型没有提供助手消息');
        }

        return content.text.trim();
    }
    
    async callDeepSeek(text, settings) {
        const apiUrl = 'https://api.deepseek.com/v1/chat/completions';
        
        const prompt = this.generatePrompt(text, settings.systemPrompt);
        
        const requestBody = {
            model: settings.modelName || 'deepseek-chat',
            messages: [
                {
                    role: 'system',
                    content: settings.systemPrompt || '你是一个专业的文本解释助手。请用简洁明了的语言解释用户选中的文本内容。'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            temperature: parseFloat(settings.temperature) || 0.7,
            max_tokens: parseInt(settings.maxTokens) || 1000
        };
        
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${settings.apiKey}`
            },
            body: JSON.stringify(requestBody)
        });
        
        if (!response.ok) {
            let errorText;
            try {
                // 克隆响应以避免流被读取多次
                const clonedResponse = response.clone();
                const errorData = await clonedResponse.json();
                errorText = errorData.error?.message || JSON.stringify(errorData);
            } catch (jsonError) {
                try {
                    errorText = await response.text();
                    if (errorText.includes('<!doctype') || errorText.includes('<html')) {
                        errorText = `DeepSeek API地址可能不正确或被代理拦截，返回了HTML页面。请检查网络连接和API地址。`;
                    } else {
                        errorText = `DeepSeek API响应格式错误。HTTP ${response.status}: ${errorText.substring(0, 200)}`;
                    }
                } catch (textError) {
                    errorText = `DeepSeek API请求失败 (${response.status}): 无法读取响应内容`;
                }
            }
            throw new Error(errorText);
        }
        
        const data = await response.json();
        
        if (!data.choices || data.choices.length === 0) {
            throw new Error('DeepSeek返回了空的响应');
        }

        const message = data.choices[0].message;
        if (!message || !message.content || message.content.trim().length === 0) {
            throw new Error('语言模型没有提供助手消息');
        }

        return message.content.trim();
    }
    
    async callCustomAPI(text, settings) {
        if (!settings.baseUrl) {
            throw new Error('请配置自定义API地址');
        }
        
        // 验证API地址格式
        this.validateApiUrl(settings.baseUrl);
        
        const prompt = this.generatePrompt(text, settings.systemPrompt);
        
        const requestBody = {
            model: settings.modelName,
            messages: [
                {
                    role: 'system',
                    content: settings.systemPrompt || '你是一个专业的文本解释助手。请用简洁明了的语言解释用户选中的文本内容。'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            temperature: parseFloat(settings.temperature) || 0.7,
            max_tokens: parseInt(settings.maxTokens) || 1000
        };
        
        console.log('自定义API请求信息:', {
            url: settings.baseUrl,
            model: settings.modelName,
            hasApiKey: !!settings.apiKey,
            apiKeyPreview: settings.apiKey ? settings.apiKey.substring(0, 10) + '...' : '无',
            requestHeaders: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${settings.apiKey ? settings.apiKey.substring(0, 10) + '...' : '无'}`
            },
            requestBody: JSON.stringify(requestBody, null, 2)
        });
        
        console.log('将要发送请求到:', settings.baseUrl);
        
        const response = await fetch(settings.baseUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${settings.apiKey}`
            },
            body: JSON.stringify(requestBody)
        });
        
        console.log('响应基本信息:', {
            status: response.status,
            statusText: response.statusText,
            headers: Object.fromEntries(response.headers.entries()),
            url: response.url,
            redirected: response.redirected,
            type: response.type
        });
        
        // 检查响应的Content-Type
        const contentType = response.headers.get('content-type');
        console.log('Content-Type:', contentType);
        
        let responseText;
        let data;
        
        if (!response.ok) {
            // 处理错误响应
            try {
                // 克隆响应以避免流被读取多次
                const clonedResponse = response.clone();
                
                if (contentType && contentType.includes('application/json')) {
                    data = await response.json();
                    throw new Error(JSON.stringify(data));
                } else {
                    responseText = await response.text();
                    if (responseText.includes('<!doctype') || responseText.includes('<html')) {
                        throw new Error(`自定义API地址 ${settings.baseUrl} 返回了HTML页面，请检查：
1) API地址是否正确（应该指向API端点而不是网站首页）
2) 是否被网络代理或防火墙重定向
3) API服务是否正常运行`);
                    } else {
                        throw new Error(`自定义API响应格式错误。HTTP ${response.status}: ${responseText.substring(0, 200)}`);
                    }
                }
            } catch (parseError) {
                // 如果解析失败，尝试读取纯文本
                try {
                    const clonedResponse = response.clone();
                    responseText = await clonedResponse.text();
                    throw new Error(`API请求失败 (${response.status}): ${responseText.substring(0, 200)}`);
                } catch (textError) {
                    throw new Error(`API请求失败 (${response.status}): 无法读取响应内容`);
                }
            }
        }
        
        // 处理成功响应
        try {
            if (contentType && contentType.includes('text/html')) {
                responseText = await response.text();
                console.log('HTML响应内容预览:', responseText.substring(0, 500));
                throw new Error(`自定义API地址 ${settings.baseUrl} 返回了HTML页面，请检查：
1) API地址是否正确（应该指向API端点而不是网站首页）
2) 是否被网络代理或防火墙重定向
3) API服务是否正常运行`);
            }
            
            data = await response.json();
        } catch (parseError) {
            console.error('解析响应失败:', parseError);
            throw new Error(`API响应解析失败: ${parseError.message}`);
        }
        
        console.log('自定义API响应数据:', JSON.stringify(data, null, 2));
        
        // 尝试解析不同格式的响应
        if (data.choices && data.choices.length > 0) {
            const message = data.choices[0].message;
            if (message && message.content && message.content.trim().length > 0) {
                console.log('使用 choices[0].message.content 格式解析成功');
                return message.content.trim();
            }
        } else if (data.content && data.content.length > 0) {
            const content = data.content[0];
            if (content && content.text && content.text.trim().length > 0) {
                console.log('使用 content[0].text 格式解析成功');
                return content.text.trim();
            }
        } else if (data.response) {
            if (data.response.trim().length > 0) {
                console.log('使用 response 格式解析成功');
                return data.response.trim();
            }
        } else if (data.text) {
            if (data.text.trim().length > 0) {
                console.log('使用 text 格式解析成功');
                return data.text.trim();
            }
        } else if (data.message) {
            if (data.message.trim().length > 0) {
                console.log('使用 message 格式解析成功');
                return data.message.trim();
            }
        } else {
            console.error('无法识别的响应格式:', Object.keys(data));
            throw new Error(`无法解析自定义API响应格式。响应包含字段: ${Object.keys(data).join(', ')}`);
        }

        // 如果所有尝试都失败，说明内容为空
        throw new Error('语言模型没有提供助手消息');
    }
    
    generatePrompt(text, systemPrompt) {
        return `以下是需要解释的文本：

"${text}"

请根据上下文提供清晰、准确的解释。`;
    }
    
    validateApiUrl(url) {
        try {
            const urlObj = new URL(url);
            
            // 检查协议
            if (!['http:', 'https:'].includes(urlObj.protocol)) {
                throw new Error(`API地址必须使用 HTTP 或 HTTPS 协议，当前使用: ${urlObj.protocol}`);
            }
            
            // 检查是否看起来像网站首页而不是API端点
            const suspiciousPatterns = [
                /\.html?$/i,
                /\/$/, // 以 / 结尾的可能是网站首页
                /^https?:\/\/[^/]+$/ // 只有域名没有路径
            ];
            
            if (suspiciousPatterns.some(pattern => pattern.test(url))) {
                console.warn('检测到疑似的API地址格式:', url);
                console.warn('建议使用具体的API端点，例如: http://your-api.com/v1/chat/completions');
            }
            
            console.log('验证通过的API地址:', {
                protocol: urlObj.protocol,
                host: urlObj.host,
                pathname: urlObj.pathname,
                fullUrl: url
            });
            
        } catch (error) {
            throw new Error(`无效的API地址格式: ${url}. 错误: ${error.message}`);
        }
    }
    
    async testAPIConnection(settings) {
        const testText = '人工智能';
        
        console.log('测试连接开始，设置信息:', {
            provider: settings.modelProvider,
            model: settings.modelName || settings.customModel,
            hasApiKey: !!settings.apiKey,
            baseUrl: settings.baseUrl
        });
        
        try {
            const result = await this.callAIAPI(testText, settings);
            
            console.log('测试响应:', {
                hasResult: !!result,
                resultLength: result ? result.length : 0,
                preview: result ? result.substring(0, 100) : null
            });
            
            if (!result || result.length < 5) {
                throw new Error('测试响应内容过短或为空');
            }
            
            return true;
        } catch (error) {
            console.error('测试连接失败:', error);
            throw error;
        }
    }
    
    getErrorMessage(error) {
        const message = error.message || error.toString();

        // 精确的API错误识别和处理
        if (message.includes('返回了HTML页面')) {
            return '网络请求被重定向或被代理拦截，请检查：1) API地址是否正确 2) 网络连接是否正常 3) 是否有代理设置干预';
        } else if (message.includes('Unexpected token') && message.includes('<!doctype')) {
            return 'API返回了网页而不是JSON数据，可能原因：1) API地址错误 2) 被防火墙或代理拦截 3) API服务不可用';
        } else if (message.includes('语言模型没有提供助手消息')) {
            return 'AI模型未能生成响应内容，请尝试更换模型或重新发送请求';
        } else if (message.includes('401') || message.includes('Unauthorized')) {
            return 'API密钥认证失败，请检查密钥是否正确或已过期';
        } else if (message.includes('403') || message.includes('Forbidden')) {
            return 'API访问被拒绝，请确认账户权限充足';
        } else if (message.includes('429') || message.includes('Too Many Requests')) {
            return '请求过于频繁，请稍等片刻后重试';
        } else if (message.includes('insufficient_quota') || message.includes('billing')) {
            return 'API配额或账户余额不足，请充值后再使用';
        } else if (message.includes('model_not_found') || message.includes('model_not_available')) {
            return '指定的AI模型不存在或不可用，请更换模型';
        } else if (message.includes('content_filter') || message.includes('safety')) {
            return '内容被过滤，请尝试调整输入文本';
        } else if (message.includes('network') || message.includes('Failed to fetch')) {
            return '网络连接出现问题，请检查网络设置';
        } else if (message.includes('timeout')) {
            return '请求超时，请检查网络连接质量';
        } else if (message.includes('配置不完整')) {
            return message; // 直接返回配置错误信息，因为已经很精确了
        } else if (message.includes('不支持的AI服务提供商')) {
            return message; // 直接返回提供商错误信息
        } else if (message.includes('自定义API错误')) {
            return '自定义API服务出现异常，请检查配置';
        } else if (message.includes('无法解析')) {
            return 'API响应格式异常，可能是版本兼容性问题';
        } else if (message.length > 100) {
            return 'API服务暂时出现异常，请稍后重试';
        } else if (message.includes('AI返回了空的响应')) {
            return 'AI服务返回了空内容，请重试或联系技术支持';
        } else {
            return message; // 返回原始错误信息，不进行掩盖
        }
    }
}

// 启动后台服务
new AIAPIHandler();
