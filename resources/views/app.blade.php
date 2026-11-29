<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        <title inertia>{{ config('app.name', 'Laravel') }}</title>

        <!-- Anti-flash theme initialization (Isolated for platform dashboard vs customer published websites) -->
        <script>
            (function() {
                try {
                    var path = window.location.pathname || '';
                    if (path.indexOf('/sites/') === 0) {
                        // Public customer sites isolate their own website theme tokens
                        document.documentElement.removeAttribute('data-theme');
                    } else {
                        var theme = localStorage.getItem('verityweb_theme') || 'executive-light';
                        document.documentElement.setAttribute('data-theme', theme);
                    }
                } catch (e) {
                    document.documentElement.setAttribute('data-theme', 'executive-light');
                }
            })();
        </script>

        <!-- Fonts: Platform (Figtree) & Website Design Themes (Cinzel, DM Serif, Inter, Outfit, Playfair, Plus Jakarta Sans) -->
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=cinzel:400,600,700|dm-serif-display:400|figtree:400,500,600|inter:400,500,600,700|outfit:400,500,600|playfair-display:400,600,700|plus-jakarta-sans:400,500,600,700&display=swap" rel="stylesheet" />

        <!-- Scripts -->
        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/Pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
