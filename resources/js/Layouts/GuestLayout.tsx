import BrandLogo from '@/Components/BrandLogo';
import ThemeSwitcher from '@/Components/ThemeSwitcher';
import { Link } from '@inertiajs/react';
import { PropsWithChildren } from 'react';

export default function Guest({ children }: PropsWithChildren) {
    return (
        <div className="relative flex min-h-screen flex-col items-center bg-app-bg text-app-primary pt-6 sm:justify-center sm:pt-0">
            {/* Top Right Quick Theme Switcher */}
            <div className="absolute top-4 right-4">
                <ThemeSwitcher />
            </div>

            <div className="mb-2">
                <Link href="/" className="flex items-center">
                    <BrandLogo variant="horizontal" iconClassName="h-10 w-10" textClassName="text-2xl" />
                </Link>
            </div>

            <div className="mt-4 w-full overflow-hidden bg-app-surface border border-app-border px-6 py-6 shadow-sm sm:max-w-md sm:rounded-xl">
                {children}
            </div>
        </div>
    );
}
