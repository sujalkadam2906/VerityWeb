import React, { useEffect } from 'react';
import PublicSiteView, { ProjectData } from '@/Components/PublicSiteView';
import { getThemeTokens } from '@/types/theme';

export default function Public({ project }: { project: ProjectData }) {
    const tokens = getThemeTokens(project.theme_settings?.theme);

    useEffect(() => {
        const prevTheme = document.documentElement.getAttribute('data-theme');
        // Clear platform dashboard theme
        document.documentElement.removeAttribute('data-theme');
        document.documentElement.setAttribute('data-customer-site', 'true');
        document.documentElement.style.colorScheme =
            tokens.id === 'bold-contemporary' || tokens.id === 'midnight' || tokens.id === 'midnight-pro'
                ? 'dark'
                : 'light';
        document.body.style.backgroundColor = tokens.bgCanvas;

        return () => {
            document.documentElement.removeAttribute('data-customer-site');
            document.documentElement.style.colorScheme = '';
            document.body.style.backgroundColor = '';
            if (prevTheme) {
                document.documentElement.setAttribute('data-theme', prevTheme);
            } else {
                try {
                    const stored = localStorage.getItem('verityweb_theme') || 'executive-light';
                    document.documentElement.setAttribute('data-theme', stored);
                } catch (e) {
                    // ignore
                }
            }
        };
    }, [tokens.id, tokens.bgCanvas]);

    return <PublicSiteView project={project} />;
}
