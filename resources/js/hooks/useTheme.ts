import { useEffect, useState } from 'react';

export type Theme = 'executive-light' | 'midnight-pro' | 'ivory-prestige';

export interface ThemeOption {
    id: Theme;
    name: string;
    tagline: string;
    description: string;
    preview: {
        bg: string;
        surface: string;
        accent: string;
        text: string;
        border: string;
    };
}

export const THEMES: ThemeOption[] = [
    {
        id: 'executive-light',
        name: 'Executive Light',
        tagline: 'Enterprise Clean',
        description: 'Crisp white surfaces, neutral soft-grey canvas, deep navy typography, and refined indigo accents.',
        preview: {
            bg: '#F7F8FA',
            surface: '#FFFFFF',
            accent: '#4F46E5',
            text: '#172033',
            border: '#E5E7EB',
        },
    },
    {
        id: 'midnight-pro',
        name: 'Midnight Pro',
        tagline: 'Deep Charcoal Studio',
        description: 'Layered dark surfaces, high-contrast light typography, and electric indigo highlights.',
        preview: {
            bg: '#111318',
            surface: '#191D25',
            accent: '#818CF8',
            text: '#F3F4F6',
            border: '#303744',
        },
    },
    {
        id: 'ivory-prestige',
        name: 'Ivory Prestige',
        tagline: 'Warm Editorial Stone',
        description: 'Warm stone canvas, pure ivory surfaces, rich dark-brown typography, and burnished bronze accents.',
        preview: {
            bg: '#F5F2EB',
            surface: '#FFFEFA',
            accent: '#967343',
            text: '#29251F',
            border: '#DED7CA',
        },
    },
];

export function useTheme() {
    const [theme, setThemeState] = useState<Theme>(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('verityweb_theme') as Theme;
            if (saved && ['executive-light', 'midnight-pro', 'ivory-prestige'].includes(saved)) {
                return saved;
            }
            const currentAttr = document.documentElement.getAttribute('data-theme') as Theme;
            if (currentAttr && ['executive-light', 'midnight-pro', 'ivory-prestige'].includes(currentAttr)) {
                return currentAttr;
            }
        }
        return 'executive-light';
    });

    const setTheme = (newTheme: Theme) => {
        setThemeState(newTheme);
        if (typeof window !== 'undefined') {
            try {
                localStorage.setItem('verityweb_theme', newTheme);
            } catch (e) {
                // Ignore storage write errors (e.g., privacy mode)
            }
            document.documentElement.setAttribute('data-theme', newTheme);
            window.dispatchEvent(new CustomEvent('verityweb_theme_changed', { detail: newTheme }));
        }
    };

    useEffect(() => {
        const handleThemeChange = (e: Event) => {
            const customEvent = e as CustomEvent<Theme>;
            if (customEvent.detail && customEvent.detail !== theme) {
                setThemeState(customEvent.detail);
            }
        };

        window.addEventListener('verityweb_theme_changed', handleThemeChange);
        return () => window.removeEventListener('verityweb_theme_changed', handleThemeChange);
    }, [theme]);

    return { theme, setTheme, themes: THEMES };
}
