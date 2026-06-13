/**
 * Telegram WebApp API types and mocks.
 */

export interface ITelegramWebApp {
    HapticFeedback: {
        impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
        notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
        selectionChanged: () => void;
    };
    ready: () => void;
    close: () => void;
    expand: () => void;
    enableClosingConfirmation: () => void;
    disableVerticalSwipes: () => void;
    MainButton: {
        text: string;
        color: string;
        textColor: string;
        isVisible: boolean;
        isActive: boolean;
        isProgressVisible: boolean;
        setText: (text: string) => void;
        onClick: (callback: () => void) => void;
        offClick: (callback: () => void) => void;
        show: () => void;
        hide: () => void;
        setParams: (params: { text?: string; color?: string; text_color?: string; is_active?: boolean; is_visible?: boolean }) => void;
        showProgress: () => void;
        hideProgress: () => void;
    };
    initData: string;
    showAlert: (message: string, callback?: () => void) => void;
}

declare global {
    interface Window {
        Telegram?: {
            WebApp: ITelegramWebApp;
        };
    }
}

const mockWebApp: ITelegramWebApp = {
    HapticFeedback: {
        impactOccurred: (style) => console.log(`[Haptic Mock] Impact: ${style}`),
        notificationOccurred: (type) => console.log(`[Haptic Mock] Notification: ${type}`),
        selectionChanged: () => console.log(`[Haptic Mock] Selection changed`),
    },
    ready: () => console.log(`[WebApp Mock] Ready`),
    close: () => console.log(`[WebApp Mock] Close`),
    expand: () => console.log(`[WebApp Mock] Expand`),
    enableClosingConfirmation: () => console.log(`[WebApp Mock] Closing confirmation enabled`),
    disableVerticalSwipes: () => console.log(`[WebApp Mock] Vertical swipes disabled`),
    MainButton: {
        text: 'MAIN BUTTON',
        color: '#000000',
        textColor: '#ffffff',
        isVisible: false,
        isActive: true,
        isProgressVisible: false,
        setText: (text) => console.log(`[MainButton Mock] Set text: ${text}`),
        onClick: (cb) => console.log(`[MainButton Mock] On click registered`),
        offClick: (cb) => console.log(`[MainButton Mock] Off click registered`),
        show: () => console.log(`[MainButton Mock] Show`),
        hide: () => console.log(`[MainButton Mock] Hide`),
        setParams: (params) => console.log(`[MainButton Mock] Set params:`, params),
        showProgress: () => console.log(`[MainButton Mock] Show progress`),
        hideProgress: () => console.log(`[MainButton Mock] Hide progress`),
    },
    initData: '',
    showAlert: (message) => {
        console.log(`[WebApp Mock] Alert: ${message}`);
        alert(message);
    },
};

export const WebApp: ITelegramWebApp = typeof window !== 'undefined' && window.Telegram?.WebApp
    ? window.Telegram.WebApp
    : mockWebApp;
