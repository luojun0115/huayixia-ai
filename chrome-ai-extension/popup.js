// Popup Script - 处理插件弹窗逻辑
class PopupManager {
    constructor() {
        this.init();
    }
    
    async init() {
        // 加载当前设置状态
        await this.loadSettings();
        
        // 绑定事件
        this.bindEvents();
        
        console.log('Popup管理器已初始化');
    }
    
    async loadSettings() {
        try {
            const result = await chrome.storage.sync.get([
                'modelProvider',
                'modelName',
                'apiKey'
            ]);
            
            // 更新当前模型显示
            const currentModelElement = document.getElementById('currentModel');
            if (currentModelElement) {
                const provider = result.modelProvider || 'openai';
                const modelName = result.modelName || 'gpt-4.1';

                if (result.apiKey) {
                    currentModelElement.textContent = `${provider} - ${modelName}`;
                    currentModelElement.style.color = '#e6eae8ff';
                } else {
                    currentModelElement.textContent = `${provider} - ${modelName}(未配置API密钥)`;
                    currentModelElement.style.color = '#ecdedeff';
                }
            }

            // 更新API状态
            const apiStatusElement = document.getElementById('apiStatus');
            if (apiStatusElement) {
                if (result.apiKey) {
                    apiStatusElement.textContent = '已配置';
                    apiStatusElement.style.color = '#dfece5ff';
                } else {
                    apiStatusElement.textContent = '未配置';
                    apiStatusElement.style.color = '#e4d7d7ff';
                }
            }
            
        } catch (error) {
            console.error('加载设置失败:', error);
        }
    }
    
    bindEvents() {
        // 打开设置页面
        document.getElementById('openOptions').addEventListener('click', () => {
            chrome.runtime.openOptionsPage();
        });
        
        // 测试连接
        document.getElementById('testConnection').addEventListener('click', async () => {
            await this.testConnection();
        });
    }
    
    async testConnection() {
        const testBtn = document.getElementById('testConnection');
        const originalText = testBtn.textContent;
        
        // 显示加载状态
        testBtn.innerHTML = '<span class="btn-icon">⏳</span>测试中...';
        testBtn.disabled = true;
        
        try {
            // 获取当前设置
            const settings = await chrome.storage.sync.get([
                'modelProvider',
                'modelName',
                'apiKey',
                'customApiUrl',
                'temperature',
                'maxTokens'
            ]);
            
            // 发送测试连接请求
            const response = await chrome.runtime.sendMessage({
                type: 'TEST_CONNECTION',
                settings: settings
            });
            
            if (response.success) {
                testBtn.innerHTML = '<span class="btn-icon">✅</span>连接成功';
                testBtn.style.background = '#38a169';

                // 更新API状态
                const apiStatusElement = document.getElementById('apiStatus');
                if (apiStatusElement) {
                    apiStatusElement.textContent = '连接正常';
                    apiStatusElement.style.color = '#38a169';
                }
            } else {
                testBtn.innerHTML = '<span class="btn-icon">❌</span>连接失败';
                testBtn.style.background = '#e53e3e';
                
                // 显示错误信息
                this.showNotification(response.error, 'error');
            }
        } catch (error) {
            console.error('测试连接失败:', error);
            testBtn.innerHTML = '<span class="btn-icon">❌</span>测试失败';
            testBtn.style.background = '#e53e3e';
        }
        
        // 2秒后恢复原状
        setTimeout(() => {
            testBtn.innerHTML = originalText;
            testBtn.style.background = '';
            testBtn.disabled = false;
        }, 2000);
    }
    
    showNotification(message, type = 'info') {
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        // 添加样式
        notification.style.cssText = `
            position: fixed;
            top: 10px;
            left: 50%;
            transform: translateX(-50%);
            padding: 8px 16px;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 500;
            z-index: 10000;
            opacity: 0;
            transition: opacity 0.3s ease;
        `;
        
        if (type === 'error') {
            notification.style.background = '#fed7d7';
            notification.style.color = '#e53e3e';
            notification.style.border = '1px solid #feb2b2';
        } else if (type === 'success') {
            notification.style.background = '#f0fff4';
            notification.style.color = '#38a169';
            notification.style.border = '1px solid #c6f6d5';
        } else {
            notification.style.background = '#ebf8ff';
            notification.style.color = '#3182ce';
            notification.style.border = '1px solid #bee3f8';
        }
        
        document.body.appendChild(notification);
        
        // 显示动画
        setTimeout(() => {
            notification.style.opacity = '1';
        }, 10);
        
        // 3秒后移除
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    new PopupManager();
});
