// Content Script - 处理页面文本选择和AI解释功能
class AITextExplainer {
    constructor() {
        this.selectedText = '';
        this.tooltip = null;
        this.resultModal = null;
        this.overlay = null;
        this.settings = {};
        
        this.init();
    }
    
    async init() {
        // 加载用户设置
        await this.loadSettings();
        
        // 监听文本选择事件
        this.bindSelectionEvents();
        
        // 监听来自background的消息
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            if (message.type === 'EXPLAIN_TEXT') {
                this.handleExplainText(message.text);
            }
        });
        
        console.log('AI Text Explainer 已加载');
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
                modelProvider: result.modelProvider || '',
                modelName: result.modelName || '',
                customModel: result.customModel || '',
                apiKey: result.apiKey || '',
                baseUrl: result.baseUrl || '',
                systemPrompt: result.systemPrompt || '',
                temperature: result.temperature || 0.7,
                maxTokens: result.maxTokens || 1000,
                language: result.language || 'zh-CN',
                theme: result.theme || 'light'
            };
        } catch (error) {
            console.error('加载设置失败:', error);
        }
    }
    
    bindSelectionEvents() {
        let selectionTimeout;
        
        // 监听鼠标抬起事件
        document.addEventListener('mouseup', () => {
            clearTimeout(selectionTimeout);
            selectionTimeout = setTimeout(() => {
                this.handleTextSelection();
            }, 100);
        });
        
        // 监听键盘选择
        document.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || 
                e.key === 'ArrowUp' || e.key === 'ArrowDown' ||
                (e.ctrlKey && e.key === 'a')) {
                clearTimeout(selectionTimeout);
                selectionTimeout = setTimeout(() => {
                    this.handleTextSelection();
                }, 100);
            }
        });
        
        // 点击其他地方时隐藏tooltip
        document.addEventListener('click', (e) => {
            if (this.tooltip && !this.tooltip.contains(e.target)) {
                this.hideTooltip();
            }
        });
        
        // 监听滚动事件，隐藏tooltip
        document.addEventListener('scroll', () => {
            this.hideTooltip();
        });
        
        // 监听窗口大小变化
        window.addEventListener('resize', () => {
            this.hideTooltip();
        });
    }
    
    handleTextSelection() {
        const selection = window.getSelection();
        const text = selection.toString().trim();
        
        // 如果没有选中文本或文本太短，隐藏tooltip
        if (!text || text.length < 3) {
            this.hideTooltip();
            return;
        }
        
        this.selectedText = text;
        
        // 获取选择范围
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        
        // 显示AI解释图标
        this.showTooltip(rect);
    }
    
    showTooltip(rect) {
        this.hideTooltip(); // 先隐藏已存在的tooltip
        
        // 创建tooltip元素
        this.tooltip = document.createElement('div');
        this.tooltip.className = 'ai-explainer-tooltip';
        this.tooltip.innerHTML = `
            <span class="icon">🤖</span>
            <span class="text">AI解释</span>
        `;
        
        // 计算位置
        const x = rect.left + (rect.width / 2);
        const y = rect.top - 45; // 在选择区域上方显示
        
        // 设置位置
        this.tooltip.style.left = `${x}px`;
        this.tooltip.style.top = `${y + window.scrollY}px`;
        
        // 确保tooltip不会超出视窗
        document.body.appendChild(this.tooltip);
        const tooltipRect = this.tooltip.getBoundingClientRect();
        
        if (tooltipRect.left < 10) {
            this.tooltip.style.left = '10px';
        } else if (tooltipRect.right > window.innerWidth - 10) {
            this.tooltip.style.left = `${window.innerWidth - tooltipRect.width - 10}px`;
        }
        
        if (tooltipRect.top < 10) {
            this.tooltip.style.top = `${rect.bottom + window.scrollY + 10}px`;
        }
        
        // 添加点击事件
        this.tooltip.addEventListener('click', (e) => {
            e.stopPropagation();
            this.explainText();
        });
        
        // 添加悬浮效果
        this.tooltip.addEventListener('mouseenter', () => {
            this.tooltip.style.transform = 'translateY(-2px) scale(1.05)';
        });
        
        this.tooltip.addEventListener('mouseleave', () => {
            this.tooltip.style.transform = 'none';
        });
    }
    
    hideTooltip() {
        if (this.tooltip) {
            this.tooltip.remove();
            this.tooltip = null;
        }
    }
    
    async explainText() {
        if (!this.selectedText) {
            this.showError('请先选择要解释的文本');
            return;
        }
        
        // 检查API配置
        if (!this.settings.apiKey || !this.settings.modelProvider) {
            this.showError('请先在插件设置中配置AI模型和API密钥');
            return;
        }
        
        this.hideTooltip();
        this.showResultModal();
        
        try {
            console.log('发送解释请求:', {
                text: this.selectedText.substring(0, 50) + '...',
                provider: this.settings.modelProvider,
                model: this.settings.modelName || this.settings.customModel,
                hasApiKey: !!this.settings.apiKey
            });
            
            // 发送消息给background script处理API调用
            const response = await chrome.runtime.sendMessage({
                type: 'EXPLAIN_TEXT',
                text: this.selectedText,
                settings: this.settings
            });
            
            console.log('收到解释响应:', {
                success: response.success,
                hasExplanation: !!response.explanation,
                errorMessage: response.error
            });
            
            if (response.success) {
                this.showExplanation(response.explanation);
            } else {
                this.showError(response.error || '解释失败，请稍后重试');
            }
        } catch (error) {
            console.error('解释文本失败:', error);
            
            // 根据错误类型提供更详细的错误信息
            let errorMessage = '未知错误，请稍后重试';
            
            if (error.message.includes('Extension context invalidated')) {
                errorMessage = '插件需要重新加载，请刷新页面后重试';
            } else if (error.message.includes('Could not establish connection')) {
                errorMessage = '插件连接失败，请检查插件是否正常运行';
            } else if (error.message.includes('Failed to fetch')) {
                errorMessage = 'API请求失败，请检查网络连接和API配置';
            } else if (error.message) {
                errorMessage = error.message;
            }
            
            this.showError(errorMessage);
        }
    }
    
    showResultModal() {
        // 创建遮罩层
        this.overlay = document.createElement('div');
        this.overlay.className = 'ai-explainer-overlay';
        
        // 创建模态框
        this.resultModal = document.createElement('div');
        this.resultModal.className = 'ai-explainer-result';
        
        this.resultModal.innerHTML = `
            <div class="header">
                <h3>🤖 AI智能解释</h3>
                <button class="close-btn">&times;</button>
            </div>
            <div class="content">
                <div class="selected-text">
                    <strong>选中文本：</strong>"${this.selectedText}"
                </div>
                <div class="loading">
                    <div class="spinner"></div>
                    正在分析中，请稍候...
                </div>
            </div>
            <div class="actions" style="display: none;">
                <button class="btn btn-secondary" data-action="copy">复制解释</button>
                <button class="btn btn-primary" data-action="close">关闭</button>
            </div>
        `;
        
        document.body.appendChild(this.overlay);
        document.body.appendChild(this.resultModal);
        
        // 绑定关闭事件
        this.bindModalEvents();
        
        // 阻止页面滚动
        document.body.style.overflow = 'hidden';
    }
    
    bindModalEvents() {
        // 关闭按钮
        const closeBtn = this.resultModal.querySelector('.close-btn');
        closeBtn.addEventListener('click', () => this.hideResultModal());
        
        // 遮罩层点击
        this.overlay.addEventListener('click', () => this.hideResultModal());
        
        // 阻止模态框内容点击冒泡
        this.resultModal.addEventListener('click', (e) => e.stopPropagation());
        
        // 按ESC键关闭
        const escHandler = (e) => {
            if (e.key === 'Escape') {
                this.hideResultModal();
                document.removeEventListener('keydown', escHandler);
            }
        };
        document.addEventListener('keydown', escHandler);
        
        // 操作按钮
        this.resultModal.addEventListener('click', (e) => {
            if (e.target.dataset.action === 'close') {
                this.hideResultModal();
            } else if (e.target.dataset.action === 'copy') {
                this.copyExplanation();
            }
        });
    }
    
    showExplanation(explanation) {
        if (!this.resultModal) return;
        
        const content = this.resultModal.querySelector('.content');
        const actions = this.resultModal.querySelector('.actions');
        
        content.innerHTML = `
            <div class="selected-text">
                <strong>选中文本：</strong>"${this.selectedText}"
            </div>
            <div class="explanation">
                ${this.formatExplanation(explanation)}
            </div>
        `;
        
        actions.style.display = 'flex';
    }
    
    showError(errorMessage) {
        if (!this.resultModal) return;
        
        const content = this.resultModal.querySelector('.content');
        const actions = this.resultModal.querySelector('.actions');
        
        content.innerHTML = `
            <div class="selected-text">
                <strong>选中文本：</strong>"${this.selectedText}"
            </div>
            <div class="explanation" style="color: #e53e3e;">
                ❌ ${errorMessage}
            </div>
        `;
        
        actions.style.display = 'flex';
    }
    
    formatExplanation(text) {
        // 简单的文本格式化
        return text
            .replace(/\n/g, '<br>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>');
    }
    
    copyExplanation() {
        const explanationElement = this.resultModal.querySelector('.explanation');
        if (!explanationElement) return;
        
        const text = explanationElement.textContent || explanationElement.innerText;
        
        navigator.clipboard.writeText(text).then(() => {
            // 临时显示复制成功提示
            const copyBtn = this.resultModal.querySelector('[data-action="copy"]');
            const originalText = copyBtn.textContent;
            copyBtn.textContent = '已复制 ✓';
            copyBtn.style.background = '#38a169';
            
            setTimeout(() => {
                copyBtn.textContent = originalText;
                copyBtn.style.background = '';
            }, 2000);
        }).catch(err => {
            console.error('复制失败:', err);
        });
    }
    
    hideResultModal() {
        if (this.resultModal) {
            this.resultModal.remove();
            this.resultModal = null;
        }
        
        if (this.overlay) {
            this.overlay.remove();
            this.overlay = null;
        }
        
        // 恢复页面滚动
        document.body.style.overflow = '';
    }
    
    handleExplainText(text) {
        this.selectedText = text;
        this.explainText();
    }
}

// 页面加载完成后初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new AITextExplainer();
    });
} else {
    new AITextExplainer();
}