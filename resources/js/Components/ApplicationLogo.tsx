import { SVGAttributes } from 'react';
import { BrandSymbol } from '@/Components/BrandLogo';

export default function ApplicationLogo(props: SVGAttributes<SVGElement>) {
    return <BrandSymbol className={props.className as string} />;
}
