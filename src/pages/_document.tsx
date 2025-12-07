import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="en" dir="ltr" suppressHydrationWarning>
      <Head>
        {/* Favicon */}
        <link rel="icon" type="image/svg+xml" href="/TWL-Favicon.svg" />
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        
        {/* PWA Meta Tags */}
        <meta name="application-name" content="Thrive Wealthy Life" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="TWL" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="theme-color" content="#10b981" />
        <meta name="msapplication-TileColor" content="#10b981" />
        <meta name="msapplication-tap-highlight" content="no" />
        
        {/* Manifest */}
        <link rel="manifest" href="/manifest.json" />
        
        {/* Apple Touch Icons */}
        <link rel="apple-touch-icon" href="/TWL-Favicon.svg" />
        <link rel="apple-touch-icon" sizes="152x152" href="/TWL-Favicon.svg" />
        <link rel="apple-touch-icon" sizes="180x180" href="/TWL-Favicon.svg" />
        <link rel="apple-touch-icon" sizes="167x167" href="/TWL-Favicon.svg" />
        
        {/* Apple Splash Screens */}
        <link
          rel="apple-touch-startup-image"
          media="screen and (device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)"
          href="/TWL-Favicon.svg"
        />
        <link
          rel="apple-touch-startup-image"
          media="screen and (device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)"
          href="/TWL-Favicon.svg"
        />
        <link
          rel="apple-touch-startup-image"
          media="screen and (device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)"
          href="/TWL-Favicon.svg"
        />
        <link
          rel="apple-touch-startup-image"
          media="screen and (device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)"
          href="/TWL-Favicon.svg"
        />
        <link
          rel="apple-touch-startup-image"
          media="screen and (device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)"
          href="/TWL-Favicon.svg"
        />
        
        {/* SEO Meta Tags */}
        <meta name="description" content="Transform your life through holistic personal growth, mindfulness, and wealth consciousness. Your complete wellness companion for thriving in all areas of life." />
        <meta name="keywords" content="wellness, mindfulness, personal growth, meditation, gratitude, habits, wealth consciousness, holistic health, mental wellness, life transformation" />
        
        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Thrive Wealthy Life - Transform Your Mindset" />
        <meta property="og:description" content="Transform your life through holistic personal growth, mindfulness, and wealth consciousness." />
        <meta property="og:site_name" content="Thrive Wealthy Life" />
        <meta property="og:image" content="/Screenshot_2025-11-28_220536.png" />
        
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Thrive Wealthy Life" />
        <meta name="twitter:description" content="Transform your life through holistic personal growth and mindfulness." />
        <meta name="twitter:image" content="/Screenshot_2025-11-28_220536.png" />
        
        {/* Preconnect to improve performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </Head>
      <body suppressHydrationWarning>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}