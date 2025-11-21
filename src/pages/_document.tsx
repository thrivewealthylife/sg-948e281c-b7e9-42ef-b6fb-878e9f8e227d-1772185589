import { Html, Head, Main, NextScript } from "next/document";
import Script from "next/script";

export default function Document() {
  return (
    <Html lang="en" suppressHydrationWarning>
      <Head>
        <link rel="icon" href="/favicon.ico" />
        <meta name="description" content="Thrive Wealthy Life - Transform Your Mindset" />
        
        {/* Noem AI Widget - Loaded from backend API */}
        <Script
          id="noem-widget-loader"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var noemScript = document.createElement('script');
                noemScript.src = '/api/noem/widget-script';
                noemScript.async = true;
                noemScript.onerror = function() {
                  console.warn('[Noem] Failed to load widget script');
                };
                document.head.appendChild(noemScript);
              })();
            `
          }}
        />
      </Head>
      <body>
        <Main />
        <NextScript />
        
        {/* Global Noem Chatbot - Bottom of body - CORRECT FILENAME */}
        <Script 
          id="noem-chatbot-library"
          src="https://app.noem.ai/js/ChatBot.js"
          strategy="lazyOnload" 
        />
        <Script
          id="noem-global-chatbot-init"
          strategy="lazyOnload"
        >
          {`
            document.addEventListener("DOMContentLoaded", function() {
              if (typeof ChatBot !== 'undefined') {
                let currentUser = { 
                  email: null,
                  displayName: 'Guest',
                  userProfileUrl: ''
                };
                const bot = new ChatBot('Njg4ZTZmYmYxOWJmNGViYjlhYTQ1OWM4', currentUser);
                bot.init();
              }
            });
          `}
        </Script>
      </body>
    </Html>
  );
}
