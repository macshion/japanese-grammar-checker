import { Modal } from '../components/Modal.js';

/**
 * 历史记录模态框管理类
 * 提供查看原文、说明、完整响应的模态框功能
 */
export class HistoryModal {
    constructor() {
        this.modal = new Modal();
    }

    /**
     * 显示原文
     * @param {string} originalText - 原始文本
     */
    showOriginalText(originalText) {
        const buttons = [
            {
                text: 'コピー',
                className: 'modal-btn modal-btn-primary',
                onClick: () => {
                    this.copyToClipboard(originalText, '原文をコピーしました');
                }
            },
            {
                text: '閉じる',
                className: 'modal-btn modal-btn-default',
                onClick: () => {
                    this.modal.close();
                }
            }
        ];

        this.modal.show('原文', originalText, buttons);
    }

    /**
     * 显示说明
     * @param {string} explanation - 说明文本
     */
    showExplanation(explanation) {
        const buttons = [
            {
                text: 'コピー',
                className: 'modal-btn modal-btn-primary',
                onClick: () => {
                    this.copyToClipboard(explanation, '説明をコピーしました');
                }
            },
            {
                text: '閉じる',
                className: 'modal-btn modal-btn-default',
                onClick: () => {
                    this.modal.close();
                }
            }
        ];

        this.modal.show('説明', explanation, buttons);
    }

    /**
     * 显示完整响应
     * @param {string} fullResponse - 完整响应文本
     */
    showFullResponse(fullResponse) {
        const buttons = [
            {
                text: 'コピー',
                className: 'modal-btn modal-btn-primary',
                onClick: () => {
                    this.copyToClipboard(fullResponse, '完全な応答をコピーしました');
                }
            },
            {
                text: '閉じる',
                className: 'modal-btn modal-btn-default',
                onClick: () => {
                    this.modal.close();
                }
            }
        ];

        this.modal.show('完全な応答', fullResponse, buttons);
    }

    /**
     * 复制文本到剪贴板
     * @param {string} text - 要复制的文本
     * @param {string} successMessage - 成功提示消息
     */
    async copyToClipboard(text, successMessage) {
        try {
            await navigator.clipboard.writeText(text);
            // 可以使用toast提示，这里暂时使用简单的临时提示
            this.showTemporaryMessage(successMessage);
        } catch (error) {
            console.error('Failed to copy:', error);
            this.showTemporaryMessage('コピーに失敗しました');
        }
    }

    /**
     * 显示临时提示消息
     * @param {string} message - 提示消息
     */
    showTemporaryMessage(message) {
        // 创建临时提示元素
        const toast = document.createElement('div');
        toast.className = 'toast-message';
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background-color: #10b981;
            color: white;
            padding: 12px 24px;
            border-radius: 6px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            z-index: 10000;
            font-size: 14px;
            animation: slideIn 0.3s ease;
        `;

        document.body.appendChild(toast);

        // 3秒后移除
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }

    /**
     * 显示上限警告确认对话框
     * @param {number} currentCount - 当前历史记录数量
     * @returns {Promise<string>} - 用户选择 ('cancel', 'export', 'continue')
     */
    showLimitWarning(currentCount) {
        return new Promise((resolve) => {
            // 创建确认对话框内容
            const content = document.createElement('div');
            content.className = 'confirm-content';
            
            const icon = document.createElement('div');
            icon.className = 'confirm-icon warning';
            icon.textContent = '⚠️';
            
            const message = document.createElement('p');
            message.className = 'confirm-message';
            message.textContent = `履歴が上限（200件）に達しています。\n古い履歴が自動的に削除されます。\n重要な履歴をエクスポートすることをお勧めします。\n\n現在の履歴数: ${currentCount}件`;
            
            content.appendChild(icon);
            content.appendChild(message);

            const buttons = [
                {
                    text: 'キャンセル',
                    className: 'modal-btn modal-btn-default',
                    onClick: () => {
                        this.modal.close();
                        resolve('cancel');
                    }
                },
                {
                    text: 'エクスポートして続行',
                    className: 'modal-btn modal-btn-secondary',
                    onClick: () => {
                        this.modal.close();
                        resolve('export');
                    }
                },
                {
                    text: '続行',
                    className: 'modal-btn modal-btn-primary',
                    onClick: () => {
                        this.modal.close();
                        resolve('continue');
                    }
                }
            ];

            // 添加confirm-dialog类用于特殊样式
            this.modal.overlay.classList.add('confirm-dialog');
            this.modal.show('履歴上限警告', content, buttons);
            
            // 关闭时移除类
            const originalClose = this.modal.close.bind(this.modal);
            this.modal.close = () => {
                this.modal.overlay.classList.remove('confirm-dialog');
                originalClose();
            };
        });
    }

    /**
     * 销毁模态框
     */
    destroy() {
        if (this.modal) {
            this.modal.destroy();
        }
    }
}

// 添加toast动画样式
if (!document.querySelector('#toast-styles')) {
    const style = document.createElement('style');
    style.id = 'toast-styles';
    style.textContent = `
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        
        @keyframes slideOut {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
}
