import { ApiService } from '../utils/api.js';
import { StorageService } from '../utils/storage.js';
import { UI_ELEMENTS, MESSAGES, API_CONFIG } from '../utils/config.js';
import { marked } from 'marked';

export class AiChat {
    constructor() {
        this.apiService = new ApiService();
        this.storageService = new StorageService();
        this.initializeElements();
        this.initializeEventListeners();
        this.configureMarked();
    }

    configureMarked() {
        // Configure marked options for better rendering
        marked.setOptions({
            breaks: true,  // Convert \n to <br>
            gfm: true,     // GitHub Flavored Markdown
            headerIds: true,
            mangle: false,
            sanitize: false
        });
    }

    initializeElements() {
        this.inputText = document.getElementById(UI_ELEMENTS.CHAT_INPUT);
        this.sendButton = document.getElementById(UI_ELEMENTS.CHAT_SEND_BUTTON);
        this.clearButton = document.getElementById(UI_ELEMENTS.CHAT_CLEAR_BUTTON);
        this.loadingSpinner = document.getElementById(UI_ELEMENTS.CHAT_LOADING);
        this.resultContainer = document.getElementById(UI_ELEMENTS.CHAT_RESULT_CONTAINER);
        this.result = document.getElementById(UI_ELEMENTS.CHAT_RESULT);
        this.copyButton = document.getElementById(UI_ELEMENTS.CHAT_COPY_BUTTON);
        this.charCount = document.getElementById('aiChatCharCount');
    }

    initializeEventListeners() {
        // Clear button functionality
        this.clearButton.addEventListener('click', () => {
            this.inputText.value = '';
            this.resultContainer.classList.add('hidden');
            this.inputText.focus();
            this.updateClearButtonVisibility();
        });

        // Show/hide clear button based on input
        this.inputText.addEventListener('input', () => {
            this.updateClearButtonVisibility();
            this.updateCharCount();
        });

        // Send button functionality
        this.sendButton.addEventListener('click', () => {
            this.sendMessage();
        });

        // Enter key to send (Shift + Enter for new line)
        this.inputText.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // Copy button functionality
        this.copyButton.addEventListener('click', async () => {
            try {
                // Copy the original markdown text, not the rendered HTML
                const markdownText = this.result.dataset.markdown || this.result.textContent;
                await navigator.clipboard.writeText(markdownText);
                this.copyButton.classList.add('copied');
                setTimeout(() => {
                    this.copyButton.classList.remove('copied');
                }, 2000);
            } catch (err) {
                console.error('Failed to copy text:', err);
            }
        });
    }

    updateClearButtonVisibility() {
        this.clearButton.style.display = this.inputText.value.length > 0 ? 'flex' : 'none';
    }

    updateCharCount() {
        const currentLength = this.inputText.value.length;
        const maxLength = API_CONFIG.MAX_INPUT_LENGTH;
        this.charCount.textContent = `${currentLength} / ${maxLength}文字`;
        
        if (currentLength > maxLength * 0.9) {
            this.charCount.style.color = '#ef4444';
        } else if (currentLength > maxLength * 0.75) {
            this.charCount.style.color = '#f59e0b';
        } else {
            this.charCount.style.color = '#6b7280';
        }
    }

    async sendMessage() {
        const text = this.inputText.value.trim();
        if (!text) {
            alert(MESSAGES.EMPTY_INPUT);
            return;
        }

        // Check text length
        if (text.length > API_CONFIG.MAX_INPUT_LENGTH) {
            const message = MESSAGES.TEXT_TOO_LONG
                .replace('{max}', API_CONFIG.MAX_INPUT_LENGTH)
                .replace('{current}', text.length);
            alert(message);
            return;
        }

        this.loadingSpinner.classList.remove('hidden');
        this.resultContainer.classList.add('hidden');

        try {
            const response = await this.apiService.chat(text);

            // Render markdown to HTML
            this.result.innerHTML = marked.parse(response);
            // Store original markdown for copying
            this.result.dataset.markdown = response;
            this.resultContainer.classList.remove('hidden');

            // Note: History is only saved for grammar check, not for AI chat

        } catch (error) {
            // Error messages don't need markdown rendering
            this.result.innerHTML = '';
            this.result.textContent = `${MESSAGES.ERROR_PREFIX}${error.message}`;
            this.result.dataset.markdown = '';
            this.resultContainer.classList.remove('hidden');
        } finally {
            this.loadingSpinner.classList.add('hidden');
        }
    }

    // Method to handle text updates from external sources
    updateText(text) {
        this.inputText.value = text;
        this.updateClearButtonVisibility();
        this.resultContainer.classList.add('hidden');
    }
} 