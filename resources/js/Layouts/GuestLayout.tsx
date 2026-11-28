import ApplicationLogo from '@/Components/ApplicationLogo';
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

            <div>
                <Link href="/" className="flex flex-col items-center gap-2">
                    <ApplicationLogo className="h-16 w-16 fill-current text-app-accent" />
                    <span className="text-xl font-bold tracking-tight text-app-primary">VerityWeb</span>
                </Link>
            </div>

            <div className="mt-6 w-full overflow-hidden bg-app-surface border border-app-border px-6 py-6 shadow-sm sm:max-w-md sm:rounded-xl">
                {children}
            </div>
        </div>
    );
}
