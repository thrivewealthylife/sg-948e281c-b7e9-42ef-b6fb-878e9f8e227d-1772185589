import { Html, Head, Main, NextScript } from "next/document";
import Script from "next/script";

export default function Document() {
  return (
    <Html lang="en" suppressHydrationWarning>
      <Head>
        {/* Favicon */}
        <link rel="icon" type="image/svg+xml" href="/TWL-Favicon.svg" />
        <meta name="description" content="Thrive Wealthy Life - Transform Your Mindset" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
