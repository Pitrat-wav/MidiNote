import { TelegramWebApp } from './types'

// This file provides a convenient access to the Telegram WebApp API
// and handles cases where the app is running outside of Telegram.

export const WebApp = ((window as any).Telegram?.WebApp || {
    ready: () => { },
    expand: () => { },
    enableClosingConfirmation: () => { },
    disableVerticalSwipes: () => { },
    HapticFeedback: {
        impactOccurred: () => { },
        notificationOccurred: () => { },
        selectionChanged: () => { }
    },
    MainButton: {
        setText: () => { },
        show: () => { },
        hide: () => { },
        enable: () => { },
        disable: () => { },
        onClick: () => { }
    },
    themeParams: {},
    initData: '',
    initDataUnsafe: {},
    showAlert: (msg: string) => alert(msg),
    onEvent: () => { },
    offEvent: () => { },
    close: () => { }
}) as TelegramWebApp;
