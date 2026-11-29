import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.{js,ts,jsx,tsx}',
    ],

    theme: {
        extend: {
            fontFamily: {
                sans: ['Figtree', ...defaultTheme.fontFamily.sans],
            },
            colors: {
                app: {
                    bg: 'var(--app-bg)',
                    surface: 'var(--app-surface)',
                    elevated: 'var(--app-surface-elevated)',
                    primary: 'var(--app-text-primary)',
                    secondary: 'var(--app-text-secondary)',
                    muted: 'var(--app-text-muted)',
                    accent: 'var(--app-accent)',
                    'accent-hover': 'var(--app-accent-hover)',
                    'accent-light': 'var(--app-accent-light)',
                    'accent-text': 'var(--app-accent-text)',
                    border: 'var(--app-border)',
                    'border-subtle': 'var(--app-border-subtle)',
                    success: 'var(--app-success)',
                    'success-bg': 'var(--app-success-bg)',
                    warning: 'var(--app-warning)',
                    'warning-bg': 'var(--app-warning-bg)',
                },
            },
        },
    },

    plugins: [forms],
};
