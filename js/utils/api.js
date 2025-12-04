import { API_CONFIG, STORAGE_CONFIG, SYSTEM_PROMPTS, getStorageKey } from './config.js';

export class ApiService {
    constructor() {
        this.API_ENDPOINT = API_CONFIG.ENDPOINT;
        this.MODEL_CONFIG = API_CONFIG.MODEL_CONFIG;
    }

    async getApiKey() {
        return new Promise((resolve) => {
            chrome.storage.local.get([getStorageKey(STORAGE_CONFIG.KEYS.API_KEY)], (result) => {
                resolve(result[getStorageKey(STORAGE_CONFIG.KEYS.API_KEY)]);
            });
        });
    }

    async makeRequest(messages) {
        const apiKey = await this.getApiKey();
        if (!apiKey) {
            throw new Error('APIキーが設定されていません。');
        }

        try {
            // Create an AbortController for timeout
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT);

            const response = await fetch(this.API_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    ...this.MODEL_CONFIG,
                    messages: messages
                }),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            // Check HTTP status code
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                
                if (response.status === 401) {
                    throw new Error('APIキーが無効です。設定画面で正しいAPIキーを設定してください。');
                } else if (response.status === 429) {
                    throw new Error('API利用制限に達しました。しばらく待ってから再度お試しください。');
                } else if (response.status === 500) {
                    throw new Error('OpenAIサーバーでエラーが発生しました。しばらく待ってから再度お試しください。');
                } else if (response.status === 503) {
                    throw new Error('OpenAIサービスが一時的に利用できません。しばらく待ってから再度お試しください。');
                } else {
                    const errorMessage = errorData.error?.message || `HTTPエラー: ${response.status}`;
                    throw new Error(`APIエラー: ${errorMessage}`);
                }
            }

            const data = await response.json();
            if (data.error) {
                throw new Error(data.error.message);
            }

            return data.choices[0].message.content;
        } catch (error) {
            // Handle timeout specifically
            if (error.name === 'AbortError') {
                throw new Error('APIリクエストがタイムアウトしました。テキストを短くするか、しばらく待ってから再度お試しください。');
            }
            
            // Re-throw with more context if it's not already formatted
            if (error.message.startsWith('API')) {
                throw error;
            }
            throw new Error(`API呼び出しエラー: ${error.message}`);
        }
    }

    // Grammar check specific request
    async checkGrammar(text) {
        const messages = [
            {
                role: "system",
                content: SYSTEM_PROMPTS.GRAMMAR_CHECK
            },
            {
                role: "user",
                content: text
            }
        ];
        return this.makeRequest(messages);
    }

    // Translation specific request
    async translate(text, sourceLanguage, targetLanguage) {
        const messages = [
            {
                role: "system",
                content: SYSTEM_PROMPTS.TRANSLATION + `\n${sourceLanguage}から${targetLanguage}に翻訳してください。`
            },
            {
                role: "user",
                content: text
            }
        ];
        return this.makeRequest(messages);
    }

    // AI Chat specific request
    async chat(text) {
        const messages = [
            {
                role: "system",
                content: SYSTEM_PROMPTS.AI_CHAT
            },
            {
                role: "user",
                content: text
            }
        ];
        return this.makeRequest(messages);
    }
} 