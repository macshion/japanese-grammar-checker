import { StorageService } from '../utils/storage.js';
import { UI_ELEMENTS, MESSAGES, HISTORY_CONFIG } from '../utils/config.js';

export class History {
    constructor(historyModal) {
        this.storageService = new StorageService();
        this.historyModal = historyModal; // 接收从外部传入的historyModal实例
        this.initializeElements();
        this.initializeFilterButtons();
        this.initializeEventListeners();
        this.updateHistoryList();
    }

    /**
     * 添加历史记录，带上限检查和用户提示
     * @param {Object} item - 历史记录项
     * @returns {Promise<boolean>} - 是否成功添加
     */
    async addHistoryWithWarning(item) {
        const history = await this.storageService.getHistory();
        const currentCount = history.length;

        // 检查是否需要显示上限警告
        if (currentCount >= HISTORY_CONFIG.MAX_ITEMS) {
            // 获取上次警告时的记录数
            const lastWarnedCount = parseInt(localStorage.getItem('lastHistoryWarningCount') || '0');
            
            // 如果是首次达到200条，或者又增加了50条，显示警告
            if (lastWarnedCount === 0 || currentCount >= lastWarnedCount + 50) {
                if (this.historyModal) {
                    const userChoice = await this.historyModal.showLimitWarning(currentCount);
                    
                    // 更新上次警告的记录数
                    localStorage.setItem('lastHistoryWarningCount', currentCount.toString());
                    
                    if (userChoice === 'cancel') {
                        return false; // 用户取消
                    } else if (userChoice === 'export') {
                        await this.exportHistory(); // 导出后继续
                    }
                    // userChoice === 'continue' 则直接继续
                }
            }
        }

        // 添加记录
        await this.storageService.addToHistory(item);
        this.updateHistoryList(); // 更新UI
        return true;
    }

    initializeElements() {
        this.historyList = document.getElementById(UI_ELEMENTS.HISTORY_LIST);
        this.historyContainer = document.getElementById(UI_ELEMENTS.HISTORY_CONTAINER);
        this.filterContainer = document.getElementById(UI_ELEMENTS.HISTORY_FILTER_CONTAINER);
        this.clearButton = document.getElementById(UI_ELEMENTS.HISTORY_CLEAR_BUTTON);
        this.exportButton = document.getElementById(UI_ELEMENTS.HISTORY_EXPORT_BUTTON);
        this.importButton = document.getElementById(UI_ELEMENTS.HISTORY_IMPORT_BUTTON);
        this.importFile = document.getElementById(UI_ELEMENTS.HISTORY_IMPORT_FILE);
        
        // History menu elements
        this.historyMenuButton = document.getElementById('historyMenuButton');
        this.historyMenuDropdown = document.getElementById('historyMenuDropdown');
    }

    initializeFilterButtons() {
        // Note: Only grammar type is supported now, so we don't need filter buttons
        // Hide the filter container since there's only one type
        if (this.filterContainer) {
            this.filterContainer.style.display = 'none';
        }
        
        // Initialize history menu dropdown
        this.initializeHistoryMenu();
    }
    
    initializeHistoryMenu() {
        if (!this.historyMenuButton || !this.historyMenuDropdown) return;
        
        // Toggle dropdown when menu button is clicked
        this.historyMenuButton.addEventListener('click', (e) => {
            e.stopPropagation();
            this.historyMenuDropdown.classList.toggle('hidden');
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!this.historyMenuDropdown.contains(e.target) && 
                !this.historyMenuButton.contains(e.target)) {
                this.historyMenuDropdown.classList.add('hidden');
            }
        });
        
        // Close dropdown when any menu item is clicked
        this.historyMenuDropdown.querySelectorAll('.dropdown-item').forEach(item => {
            item.addEventListener('click', () => {
                this.historyMenuDropdown.classList.add('hidden');
            });
        });
    }

    initializeEventListeners() {
        // Clear history button
        this.clearButton?.addEventListener('click', () => {
            if (confirm(MESSAGES.CONFIRM_CLEAR_HISTORY)) {
                this.clearHistory();
            }
        });

        // Export history button
        this.exportButton?.addEventListener('click', () => {
            this.exportHistory();
        });

        // Import history button
        this.importButton?.addEventListener('click', () => {
            this.importFile.click();
        });

        // Import file change
        this.importFile?.addEventListener('change', (event) => {
            this.handleImportFile(event);
        });
    }

    async updateHistoryList() {
        try {
            const allHistory = await this.storageService.getHistory();
            
            // Only show grammar type history
            const grammarHistory = allHistory.filter(item => item.type === 'grammar');

            if (grammarHistory.length === 0) {
                this.historyList.innerHTML = `<li class="text-gray-500">${MESSAGES.HISTORY_EMPTY}</li>`;
                return;
            }

            this.historyList.innerHTML = grammarHistory.map((item, index) => this.createHistoryItemHTML(item, index)).join('');
            // Pass both filtered and all history for proper deletion
            this.addHistoryItemEventListeners(grammarHistory, allHistory);

        } catch (error) {
            console.error('Failed to load history:', error);
            this.historyList.innerHTML = `<li class="text-red-500">${MESSAGES.ERROR_PREFIX}${error.message}</li>`;
        }
    }

    createHistoryItemHTML(item, index) {
        const typeLabel = HISTORY_CONFIG.TYPE_LABELS[item.type] || '文法';
        
        // Only support grammar type history
        const contentHtml = `
            <div class="mt-2 text-gray-600 corrected-text">${item.correctedText || ''}</div>
            ${item.explanation ? '<div class="mt-1 text-gray-500 explanation-text">' + item.explanation + '</div>' : ''}
        `;

        return `
            <li class="history-item border-b border-gray-200 p-4 hover:bg-gray-50 ${index === 0 ? 'selected' : ''}" data-index="${index}">
                <div class="flex justify-between items-start">
                    <div class="flex items-center gap-2">
                        <span class="text-sm text-gray-600">${new Date(item.timestamp).toLocaleString('ja-JP')}</span>
                        <span class="text-xs px-2 py-1 rounded bg-gray-100">${typeLabel}</span>
                    </div>
                    <div class="history-actions">
                        <button class="history-copy-btn icon-button" title="コピー">📋</button>
                        <button class="history-view-original-btn icon-button" title="原文を表示">📄</button>
                        ${item.explanation ? '<button class="history-view-explanation-btn icon-button" title="説明を表示">ℹ️</button>' : ''}
                        ${item.fullResponse ? '<button class="history-view-full-btn icon-button" title="完全な応答を表示">👁️</button>' : ''}
                        <button class="history-delete-btn icon-button" title="削除">🗑️</button>
                    </div>
                </div>
                ${contentHtml}
            </li>
        `;
    }

    addHistoryItemEventListeners(grammarHistory, allHistory) {
        this.historyList.querySelectorAll('.history-item').forEach(item => {
            const index = parseInt(item.getAttribute('data-index'));

            // Copy button
            item.querySelector('.history-copy-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                const textToCopy = this.getHistoryItemText(grammarHistory[index]);
                navigator.clipboard.writeText(textToCopy);
                const button = e.target;
                const originalText = button.textContent;
                button.textContent = '✓';
                setTimeout(() => {
                    button.textContent = originalText;
                }, 1000);
            });

            // Delete button
            item.querySelector('.history-delete-btn').addEventListener('click', async (e) => {
                e.stopPropagation();
                if (confirm('この履歴を削除しますか？')) {
                    // Find the item to delete in the full history
                    const itemToDelete = grammarHistory[index];
                    const fullHistoryIndex = allHistory.findIndex(h => 
                        h.timestamp === itemToDelete.timestamp && 
                        h.type === itemToDelete.type
                    );
                    
                    if (fullHistoryIndex !== -1) {
                        const updatedHistory = [...allHistory];
                        updatedHistory.splice(fullHistoryIndex, 1);
                        await this.storageService.clearHistory();
                        await this.storageService.importHistory({ history: updatedHistory });
                        this.updateHistoryList();
                    }
                }
            });

            // View original button
            const viewOriginalBtn = item.querySelector('.history-view-original-btn');
            if (viewOriginalBtn) {
                viewOriginalBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const historyItem = grammarHistory[index];
                    if (historyItem.originalText && this.historyModal) {
                        this.historyModal.showOriginalText(historyItem.originalText);
                    }
                });
            }

            // View explanation button
            const viewExplanationBtn = item.querySelector('.history-view-explanation-btn');
            if (viewExplanationBtn) {
                viewExplanationBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const historyItem = grammarHistory[index];
                    if (historyItem.explanation && this.historyModal) {
                        this.historyModal.showExplanation(historyItem.explanation);
                    }
                });
            }

            // View full response button
            const viewFullBtn = item.querySelector('.history-view-full-btn');
            if (viewFullBtn) {
                viewFullBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const historyItem = grammarHistory[index];
                    if (historyItem.fullResponse && this.historyModal) {
                        this.historyModal.showFullResponse(historyItem.fullResponse);
                    }
                });
            }
        });
    }

    getHistoryItemText(item) {
        // Only support grammar type history
        return item.correctedText || '';
    }

    async clearHistory() {
        try {
            await this.storageService.clearHistory();
            this.updateHistoryList();
            if (this.historyModal) {
                this.historyModal.showTemporaryMessage(MESSAGES.HISTORY_CLEARED);
            }
        } catch (error) {
            console.error('Failed to clear history:', error);
            if (this.historyModal) {
                this.historyModal.showTemporaryMessage(`${MESSAGES.ERROR_PREFIX}${error.message}`);
            }
        }
    }

    async exportHistory() {
        try {
            const exportData = await this.storageService.exportHistory();
            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `japanese-grammar-history-${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Failed to export history:', error);
            if (this.historyModal) {
                this.historyModal.showTemporaryMessage(`${MESSAGES.HISTORY_EXPORT_ERROR}${error.message}`);
            }
        }
    }

    async handleImportFile(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (confirm(MESSAGES.CONFIRM_IMPORT_HISTORY)) {
                    await this.storageService.importHistory(data);
                    this.updateHistoryList();
                    if (this.historyModal) {
                        this.historyModal.showTemporaryMessage(`${data.history.length}件の履歴をインポートしました。`);
                    }
                }
            } catch (error) {
                console.error('Failed to import history:', error);
                if (this.historyModal) {
                    this.historyModal.showTemporaryMessage(`${MESSAGES.HISTORY_IMPORT_ERROR}${error.message}`);
                }
            }
            event.target.value = ''; // Reset file input
        };
        reader.readAsText(file);
    }
} 