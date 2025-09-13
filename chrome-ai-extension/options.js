// Options Script - 处理设置页面逻辑
class OptionsManager {
    constructor() {
        this.settings = {};
        this.modelOptions = {
            openai: [
                { value: 'gpt-4.1', text: 'GPT-4.1 (默认)' },
                { value: 'gpt-4-turbo', text: 'GPT-4 Turbo' },
                { value: 'gpt-4', text: 'GPT-4' },
                { value: 'gpt-4-turbo-preview', text: 'GPT-4 Turbo Preview' },
                { value: 'gpt-3.5-turbo', text: 'GPT-3.5 Turbo' },
                { value: 'gpt-3.5-turbo-16k', text: 'GPT-3.5 Turbo 16K' }
            ],
            gemini: [
                { value: 'gemini-1.5-pro-latest', text: 'Gemini 1.5 Pro (最新)' },
                { value: 'gemini-1.5-flash-latest', text: 'Gemini 1.5 Flash (最新)' },
                { value: 'gemini-1.5-pro-002', text: 'Gemini 1.5 Pro 002' },
                { value: 'gemini-1.5-flash-002', text: 'Gemini 1.5 Flash 002' },
                { value: 'gemini-pro', text: 'Gemini Pro' },
                { value: 'gemini-pro-vision', text: 'Gemini Pro Vision' }
            ],
            claude: [
                { value: 'claude-3-5-sonnet-20241022', text: 'Claude 3.5 Sonnet (最新)' },
                { value: 'claude-3-5-haiku-20241022', text: 'Claude 3.5 Haiku (最新)' },
                { value: 'claude-3-opus-20240229', text: 'Claude 3 Opus' },
                { value: 'claude-3-sonnet-20240229', text: 'Claude 3 Sonnet' },
                { value: 'claude-3-haiku-20240307', text: 'Claude 3 Haiku' },
                { value: 'claude-2.1', text: 'Claude 2.1' }
            ],
            deepseek: [
                { value: 'deepseek-chat', text: 'DeepSeek Chat' }
            ]
        };
        
        this.init();
    }
    
    async init() {
        // 加载设置
        await this.loadSettings();
        
        // 绑定事件
        this.bindEvents();
        
        // 填充表单
        this.populateForm();
        
        console.log('Options管理器已初始化');
    }
    
    async loadSettings() {
        try {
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
            
            this.settings = {
                modelProvider: result.modelProvider || 'openai',  // 默认选择 OpenAI
                modelName: result.modelName || 'gpt-4.1',  // 默认模型为 GPT-4.1
                customModel: result.customModel || '',
                apiKey: result.apiKey || '',
                baseUrl: result.baseUrl || '',
                systemPrompt: result.systemPrompt || '你是一个有用的AI助手，直接清晰简洁地解释文本，提供上下文、含义和相关背景信息。请直接回答，不要显示思考过程。',
                temperature: result.temperature || 0.7,
                maxTokens: result.maxTokens || 1000,
                language: result.language || 'zh-CN',
                theme: result.theme || 'light'
            };
        } catch (error) {
            console.error('加载设置失败:', error);
        }
    }
    
    populateForm() {
        // 填充服务提供商选择
        const providerRadio = document.querySelector(`input[name="aiProvider"][value="${this.settings.modelProvider}"]`);
        if (providerRadio) {
            providerRadio.checked = true;
        }
        
        // 更新模型选项并填充模型名称
        this.updateModelOptions(this.settings.modelProvider);
        const modelNameEl = document.getElementById('modelName');
        if (modelNameEl) {
            modelNameEl.value = this.settings.modelName || '';
        }
        
        // 填充自定义模型
        const customModelEl = document.getElementById('customModel');
        if (customModelEl) {
            customModelEl.value = this.settings.customModel || '';
        }
        
        // 填充API密钥
        const apiKeyEl = document.getElementById('apiKey');
        if (apiKeyEl) {
            apiKeyEl.value = this.settings.apiKey || '';
        }
        
        // 填充基础URL
        const baseUrlEl = document.getElementById('baseUrl');
        if (baseUrlEl) {
            baseUrlEl.value = this.settings.baseUrl || '';
        }
        
        // 填充系统提示词
        const systemPromptEl = document.getElementById('systemPrompt');
        if (systemPromptEl) {
            systemPromptEl.value = this.settings.systemPrompt || '';
        }
        
        // 填充温度和最大Token数
        const temperatureEl = document.getElementById('temperature');
        if (temperatureEl) {
            temperatureEl.value = this.settings.temperature || 0.7;
        }
        
        const maxTokensEl = document.getElementById('maxTokens');
        if (maxTokensEl) {
            maxTokensEl.value = this.settings.maxTokens || 1000;
        }
        
        // 显示/隐藏相关组
        this.toggleGroups();
        
        // 更新配置状态
        this.updateConfigStatus();
    }
    
    bindEvents() {
        // AI服务提供商变更
        document.querySelectorAll('input[name="aiProvider"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.updateModelOptions(e.target.value);
                this.toggleGroups();
            });
        });
        
        // 密钥显示/隐藏切换
        const toggleApiKeyBtn = document.getElementById('toggleApiKey');
        if (toggleApiKeyBtn) {
            toggleApiKeyBtn.addEventListener('click', () => {
                this.togglePasswordVisibility();
            });
        }
        
        // 保存设置
        const saveBtn = document.getElementById('saveSettings');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => {
                this.saveSettings();
            });
        }
        
        // 重置设置
        const resetBtn = document.getElementById('resetSettings');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                this.resetSettings();
            });
        }
        
        // 测试连接
        const testBtn = document.getElementById('testConnection');
        if (testBtn) {
            testBtn.addEventListener('click', () => {
                this.testConnection();
            });
        }
        
        // 表单字段变更时更新状态
        ['apiKey', 'baseUrl', 'modelName', 'customModel'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('input', () => {
                    this.updateConfigStatus();
                });
            }
        });
    }
    
    updateModelOptions(provider) {
        const modelSelect = document.getElementById('modelName');
        const customModelGroup = document.getElementById('customModelGroup');
        
        modelSelect.innerHTML = '';
        
        if (!provider) {
            modelSelect.innerHTML = '<option value="">先选择服务提供商</option>';
            customModelGroup.style.display = 'none';
            return;
        }
        
        // 显示自定义模型输入框
        customModelGroup.style.display = 'block';
        
        const models = this.modelOptions[provider] || [];
        
        if (models.length === 0 && provider !== 'custom') {
            modelSelect.innerHTML = '<option value="">该提供商暂无可用模型</option>';
            return;
        }
        
        // 添加默认模型选项
        models.forEach(model => {
            const option = document.createElement('option');
            option.value = model.value;
            option.textContent = model.text;
            modelSelect.appendChild(option);
        });
        
        // 设置默认值
        if (models.length > 0) {
            modelSelect.value = models.find(m => m.value === this.settings.modelName)?.value || models[0].value;
        }
    }
    
    toggleGroups() {
        const provider = document.querySelector('input[name="aiProvider"]:checked')?.value;
        const baseUrlGroup = document.getElementById('baseUrlGroup');
        
        if (!baseUrlGroup) {
            return;
        }
        
        // 自定义API显示基础URL输入框
        if (provider === 'custom') {
            baseUrlGroup.style.display = 'block';
        } else {
            baseUrlGroup.style.display = 'none';
        }
    }
    
    togglePasswordVisibility() {
        const apiKeyInput = document.getElementById('apiKey');
        const toggleBtn = document.getElementById('toggleApiKey');
        
        if (!apiKeyInput || !toggleBtn) {
            return;
        }
        
        if (apiKeyInput.type === 'password') {
            apiKeyInput.type = 'text';
            toggleBtn.innerHTML = '<span class="eye-icon">🙈</span>';
        } else {
            apiKeyInput.type = 'password';
            toggleBtn.innerHTML = '<span class="eye-icon">👁️</span>';
        }
    }
    
    updateConfigStatus() {
        const statusElement = document.querySelector('.config-status');
        const textElement = document.querySelector('.status-text');
        
        if (!statusElement || !textElement) {
            return; // 如果元素不存在，直接返回
        }
        
        const provider = document.querySelector('input[name="aiProvider"]:checked')?.value;
        const apiKeyEl = document.getElementById('apiKey');
        const modelNameEl = document.getElementById('modelName');
        const baseUrlEl = document.getElementById('baseUrl');
        const customModelEl = document.getElementById('customModel');
        
        const apiKey = apiKeyEl?.value?.trim() || '';
        const modelName = modelNameEl?.value || '';
        const customModel = customModelEl?.value?.trim() || '';
        const baseUrl = baseUrlEl?.value?.trim() || '';
        
        // 检查缺少的配置项
        const missingItems = [];
        
        if (!provider) {
            missingItems.push('AI服务提供商');
        }
        
        if (!modelName && !customModel) {
            missingItems.push('模型名称（选择模型或输入自定义模型）');
        }
        
        if (!apiKey) {
            missingItems.push('API密钥');
        }
        
        if (provider === 'custom' && !baseUrl) {
            missingItems.push('自定义API地址');
        }
        
        if (missingItems.length === 0) {
            statusElement.classList.add('complete');
            textElement.textContent = '配置完整';
        } else {
            statusElement.classList.remove('complete');
            if (missingItems.length === 1) {
                textElement.textContent = `缺少：${missingItems[0]}`;
            } else {
                textElement.textContent = `缺少：${missingItems.join('、')}`;
            }
        }
    }
    
    async saveSettings() {
        const saveBtn = document.getElementById('saveSettings');
        const originalText = saveBtn.innerHTML;
        
        // 显示保存状态
        saveBtn.innerHTML = '<span class="btn-icon">💾</span>保存中...';
        saveBtn.disabled = true;
        
        try {
            // 收集表单数据
            const provider = document.querySelector('input[name="aiProvider"]:checked')?.value;
            const modelNameEl = document.getElementById('modelName');
            const customModelEl = document.getElementById('customModel');
            const apiKeyEl = document.getElementById('apiKey');
            const baseUrlEl = document.getElementById('baseUrl');
            const systemPromptEl = document.getElementById('systemPrompt');
            const temperatureEl = document.getElementById('temperature');
            const maxTokensEl = document.getElementById('maxTokens');
            
            const formData = {
                modelProvider: provider || '',
                modelName: modelNameEl?.value || '',
                customModel: customModelEl?.value?.trim() || '',
                apiKey: apiKeyEl?.value?.trim() || '',
                baseUrl: baseUrlEl?.value?.trim() || '',
                systemPrompt: systemPromptEl?.value?.trim() || '',
                temperature: parseFloat(temperatureEl?.value || '0.7'),
                maxTokens: parseInt(maxTokensEl?.value || '1000')
            };
            
            // 验证必填字段
            const missingFields = [];
            if (!formData.modelProvider) {
                missingFields.push('AI服务提供商');
            }
            
            if (!formData.modelName && !formData.customModel) {
                missingFields.push('模型名称（选择模型或输入自定义模型）');
            }
            
            if (!formData.apiKey) {
                missingFields.push('API密钥');
            }
            
            if (formData.modelProvider === 'custom' && !formData.baseUrl) {
                missingFields.push('自定义API地址');
            }
            
            if (missingFields.length > 0) {
                throw new Error(`请填写以下必需配置：${missingFields.join('、')}`);
            }
            
            // 保存到存储
            await chrome.storage.sync.set(formData);
            
            // 更新本地设置
            this.settings = formData;
            
            // 显示成功状态
            saveBtn.innerHTML = '<span class="btn-icon">✅</span>保存成功';
            saveBtn.style.background = '#38a169';
            
            this.showStatusMessage('设置保存成功！', 'success');
            
        } catch (error) {
            console.error('保存设置失败:', error);
            
            // 显示错误状态
            saveBtn.innerHTML = '<span class="btn-icon">❌</span>保存失败';
            saveBtn.style.background = '#e53e3e';
            
            this.showStatusMessage(error.message, 'error');
        }
        
        // 2秒后恢复原状
        setTimeout(() => {
            saveBtn.innerHTML = originalText;
            saveBtn.style.background = '';
            saveBtn.disabled = false;
        }, 2000);
    }
    
    async resetSettings() {
        if (!confirm('确定要重置所有设置吗？此操作不可撤销。')) {
            return;
        }
        
        try {
            // 清空存储
            await chrome.storage.sync.clear();
            
            // 重置为默认值
            this.settings = {
                modelProvider: '',
                modelName: '',
                apiKey: '',
                customApiUrl: '',
                temperature: 0.7,
                maxTokens: 500,
                language: 'zh-CN',
                theme: 'light'
            };
            
            // 重新填充表单
            this.populateForm();
            
            this.showStatusMessage('设置已重置为默认值', 'info');
            
        } catch (error) {
            console.error('重置设置失败:', error);
            this.showStatusMessage('重置设置失败', 'error');
        }
    }
    
    async testConnection() {
        const testBtn = document.getElementById('testConnection');
        const originalText = testBtn.innerHTML;

        // 显示测试状态
        testBtn.innerHTML = '<span class="btn-icon">🔗</span>测试中...';
        testBtn.disabled = true;

        try {
            // 获取当前表单数据进行测试
            const provider = document.querySelector('input[name="aiProvider"]:checked')?.value;
            const modelNameEl = document.getElementById('modelName');
            const customModelEl = document.getElementById('customModel');
            const apiKeyEl = document.getElementById('apiKey');
            const baseUrlEl = document.getElementById('baseUrl');
            const temperatureEl = document.getElementById('temperature');
            const maxTokensEl = document.getElementById('maxTokens');

            const testSettings = {
                modelProvider: provider || '',
                modelName: modelNameEl?.value || '',
                customModel: customModelEl?.value?.trim() || '',
                apiKey: apiKeyEl?.value?.trim() || '',
                baseUrl: baseUrlEl?.value?.trim() || '',
                temperature: parseFloat(temperatureEl?.value || '0.7'),
                maxTokens: parseInt(maxTokensEl?.value || '1000')
            };
            
            // 验证必填字段
            const missingFields = [];
            if (!testSettings.modelProvider) {
                missingFields.push('AI服务提供商');
            }
            if (!testSettings.modelName && !testSettings.customModel) {
                missingFields.push('模型名称');
            }
            if (!testSettings.apiKey) {
                missingFields.push('API密钥');
            }
            if (testSettings.modelProvider === 'custom' && !testSettings.baseUrl) {
                missingFields.push('自定义API地址');
            }
            
            if (missingFields.length > 0) {
                throw new Error(`请先填写以下必需配置：${missingFields.join('、')}`);
            }
            
            console.log('测试连接参数:', {
                provider: testSettings.modelProvider,
                model: testSettings.modelName || testSettings.customModel,
                hasApiKey: !!testSettings.apiKey,
                baseUrl: testSettings.baseUrl,
                temperature: testSettings.temperature,
                maxTokens: testSettings.maxTokens
            });
            
            // 发送测试请求到background script
            const response = await chrome.runtime.sendMessage({
                type: 'TEST_CONNECTION',
                settings: testSettings
            });
            
            if (response.success) {
                testBtn.innerHTML = '<span class="btn-icon">✅</span>连接成功';
                testBtn.style.background = '#38a169';
                this.showStatusMessage('API连接测试成功！', 'success');
            } else {
                testBtn.innerHTML = '<span class="btn-icon">❌</span>连接失败';
                testBtn.style.background = '#e53e3e';
                this.showStatusMessage(`连接测试失败: ${response.error}`, 'error');
            }
            
        } catch (error) {
            console.error('测试连接失败:', error);
            
            testBtn.innerHTML = '<span class="btn-icon">❌</span>测试失败';
            testBtn.style.background = '#e53e3e';
            this.showStatusMessage(error.message, 'error');
        }
        
        // 3秒后恢复原状
        setTimeout(() => {
            testBtn.innerHTML = originalText;
            testBtn.style.background = '';
            testBtn.disabled = false;
        }, 3000);
    }
    
    showStatusMessage(message, type = 'info') {
        const statusElement = document.getElementById('statusMessage');
        statusElement.textContent = message;
        statusElement.className = `status-message ${type}`;
        statusElement.style.display = 'block';
        
        // 3秒后隐藏
        setTimeout(() => {
            statusElement.style.display = 'none';
        }, 10000);
        
        // 滚动到消息位置
        statusElement.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'nearest' 
        });
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    new OptionsManager();
});
