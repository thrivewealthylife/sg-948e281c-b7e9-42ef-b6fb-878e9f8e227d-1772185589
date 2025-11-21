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
        
        {/* Global Noem Chatbot - Bottom of body */}
        <Script 
          id="noem-chatbot-library"
          src="https://app.noem.ai/js/ChatBot.js"
          strategy="beforeInteractive"
        />
        <Script
          id="noem-global-chatbot-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
            (function() {
              // Check if device is mobile FIRST
              var isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
              
              if (isMobile) {
                console.log('[Noem Chatbot] Mobile device detected - widget disabled');
                return; // Exit immediately on mobile
              }
              
              // Only proceed with desktop initialization
              console.log('[Noem Chatbot] Desktop device detected - initializing widget');
              
              // Wait for ChatBot library to load
              var attempts = 0;
              var maxAttempts = 50; // 5 seconds max
              
              function initChatbot() {
                attempts++;
                
                if (typeof ChatBot === 'undefined') {
                  if (attempts >= maxAttempts) {
                    console.warn('[Noem Chatbot] ChatBot library failed to load');
                    return;
                  }
                  setTimeout(initChatbot, 100);
                  return;
                }
                
                try {
                  let currentUser = { 
                    email: null,
                    displayName: 'Guest',
                    userProfileUrl: ''
                  };
                  const bot = new ChatBot('Njg4ZTZmYmYxOWJmNGViYjlhYTQ1OWM4', currentUser);
                  bot.init();
                  console.log('[Noem Chatbot] Initialized successfully on desktop');
                } catch (error) {
                  console.error('[Noem Chatbot] Initialization error:', error);
                }
              }
              
              // Start initialization
              initChatbot();
            })();
          `
          }}
        />
      </body>
    </Html>
  );
}
