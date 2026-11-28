import React from 'react';
import PublicSiteView, { ProjectData } from '@/Components/PublicSiteView';

export default function Public({ project }: { project: ProjectData }) {
    return <PublicSiteView project={project} />;
}
