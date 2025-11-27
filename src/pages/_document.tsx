import { Html, Head, Main, NextScript } from "next/document";
import Script from "next/script";

export default function Document() {
  return (
    <Html lang="en" suppressHydrationWarning>
      <Head>
        {/* Favicon */}
        <link rel="icon" type="image/svg+xml" href="/TWL-Favicon.svg" />
        <meta name="description" content="Thrive Wealthy Life - Transform Your Mindset" />
        
        {/* Remove Noem AI Widget scripts */}
        {/* <Script
          id="noem-widget-loader"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `...`
          }}
        /> */}
      </Head>
      <body>
        <Main />
        <NextScript />
        
        {/* Remove Global Noem Chatbot scripts */}
        {/* <Script 
          id="noem-chatbot-library"
          src="https://app.noem.ai/js/ChatBot.js"
          strategy="beforeInteractive"
        />
        
        <Script
          id="noem-global-chatbot-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `...`
          }}
        /> */}
      </body>
    </Html>
  );
}
