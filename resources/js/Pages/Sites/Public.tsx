import React, { useEffect } from 'react';
import { Head } from '@inertiajs/react';
import PublicSiteView, { ProjectData } from '@/Components/PublicSiteView';
import { getThemeTokens } from '@/types/theme';

export default function Public({ project }: { project: ProjectData }) {
    const tokens = getThemeTokens(project.theme_settings?.theme);

    const seoTitle = [project.name, project.category, project.city].filter(Boolean).join(' · ');
    const seoDescription = (
        project.sections_data?.hero?.subheading ||
        project.sections_data?.subheadline ||
        project.description ||
        `${project.name} — ${project.category} in ${project.city}.`
    ).slice(0, 160);
    const heroImg = project.sections_data?.hero?.image || project.sections_data?.hero_image || undefined;

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        name: project.name,
        description: seoDescription,
        ...(project.phone ? { telephone: project.phone } : {}),
        ...(project.address || project.city
            ? {
                  address: {
                      '@type': 'PostalAddress',
                      ...(project.address ? { streetAddress: project.address } : {}),
                      ...(project.city ? { addressLocality: project.city } : {}),
                      addressCountry: 'IN',
                  },
              }
            : {}),
        ...(heroImg ? { image: heroImg } : {}),
    };

    useEffect(() => {
        const prevTheme = document.documentElement.getAttribute('data-theme');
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
                } catch {
                    // ignore
                }
            }
        };
    }, [tokens.id, tokens.bgCanvas]);

    return (
        <>
            <Head title={seoTitle}>
                <meta name="description" content={seoDescription} />
                <meta property="og:title" content={seoTitle} />
                <meta property="og:description" content={seoDescription} />
                <meta property="og:type" content="website" />
                {heroImg && <meta property="og:image" content={heroImg} />}
                <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
            </Head>
            <PublicSiteView project={project} />
        </>
    );
}
