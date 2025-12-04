/**
 * 通用模态框组件
 * 提供基础的模态框功能，包括显示、隐藏、事件处理
 */
export class Modal {
    constructor() {
        this.overlay = null;
        this.modal = null;
        this.isOpen = false;
        this.escKeyHandler = null;
        // 不在构造函数中创建DOM，延迟到第一次show时创建
    }

    /**
     * 创建模态框DOM结构
     */
    createModal() {
        // 创建遮罩层
        this.overlay = document.createElement('div');
        this.overlay.className = 'modal-overlay modal-hidden';
        
        // 创建模态框容器
        this.modal = document.createElement('div');
        this.modal.className = 'modal-container';
        
        // 模态框内容
        this.modalContent = document.createElement('div');
        this.modalContent.className = 'modal-content';
        
        // 组装结构
        this.modal.appendChild(this.modalContent);
        this.overlay.appendChild(this.modal);
        document.body.appendChild(this.overlay);
        
        // 绑定事件
        this.bindEvents();
    }

    /**
     * 绑定事件处理器
     */
    bindEvents() {
        // 点击遮罩层关闭（点击模态框本身不关闭）
        this.overlay.addEventListener('click', (e) => {
            if (e.target === this.overlay) {
                this.close();
            }
        });
        
        // 保存ESC键处理器引用，以便在close时移除
        this.escKeyHandler = (e) => {
            if (e.key === 'Escape' && this.isOpen) {
                this.close();
            }
        };
    }

    /**
     * 显示模态框
     * @param {string} title - 标题
     * @param {string|HTMLElement} content - 内容（字符串或DOM元素）
     * @param {Array} buttons - 按钮配置数组 [{text: string, onClick: function, className: string}]
     */
    show(title, content, buttons = []) {
        // 如果DOM还未创建，先创建
        if (!this.overlay) {
            this.createModal();
        }
        
        // 清空之前的内容
        this.modalContent.innerHTML = '';
        
        // 创建标题栏
        const header = document.createElement('div');
        header.className = 'modal-header';
        
        const titleElement = document.createElement('h3');
        titleElement.className = 'modal-title';
        titleElement.textContent = title;
        
        const closeButton = document.createElement('button');
        closeButton.className = 'modal-close-btn';
        closeButton.innerHTML = '×';
        closeButton.addEventListener('click', () => this.close());
        
        header.appendChild(titleElement);
        header.appendChild(closeButton);
        
        // 创建内容区域
        const body = document.createElement('div');
        body.className = 'modal-body';
        
        if (typeof content === 'string') {
            body.textContent = content;
        } else if (content instanceof HTMLElement) {
            body.appendChild(content);
        }
        
        // 创建按钮区域
        const footer = document.createElement('div');
        footer.className = 'modal-footer';
        
        buttons.forEach(btnConfig => {
            const button = document.createElement('button');
            button.className = btnConfig.className || 'modal-btn';
            button.textContent = btnConfig.text;
            button.addEventListener('click', () => {
                if (btnConfig.onClick) {
                    btnConfig.onClick();
                }
            });
            footer.appendChild(button);
        });
        
        // 组装模态框
        this.modalContent.appendChild(header);
        this.modalContent.appendChild(body);
        if (buttons.length > 0) {
            this.modalContent.appendChild(footer);
        }
        
        // 显示
        this.overlay.classList.remove('modal-hidden');
        this.isOpen = true;
        
        // 添加ESC键监听
        if (this.escKeyHandler) {
            document.addEventListener('keydown', this.escKeyHandler);
        }
        
        // 添加淡入动画
        requestAnimationFrame(() => {
            this.overlay.classList.add('modal-show');
        });
    }

    /**
     * 关闭模态框
     */
    close() {
        if (!this.isOpen || !this.overlay) return;
        
        this.isOpen = false;
        this.overlay.classList.remove('modal-show');
        
        // 移除ESC键监听
        if (this.escKeyHandler) {
            document.removeEventListener('keydown', this.escKeyHandler);
        }
        
        // 等待动画结束后隐藏
        setTimeout(() => {
            if (this.overlay) {
                this.overlay.classList.add('modal-hidden');
            }
        }, 200);
    }

    /**
     * 销毁模态框
     */
    destroy() {
        // 移除ESC键监听
        if (this.escKeyHandler) {
            document.removeEventListener('keydown', this.escKeyHandler);
            this.escKeyHandler = null;
        }
        
        if (this.overlay && this.overlay.parentNode) {
            this.overlay.parentNode.removeChild(this.overlay);
        }
        this.overlay = null;
        this.modal = null;
        this.modalContent = null;
        this.isOpen = false;
    }
}
