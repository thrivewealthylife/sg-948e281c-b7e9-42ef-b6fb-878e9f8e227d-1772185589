import { Html, Head, Main, NextScript } from "next/document";
import Script from "next/script";

export default function Document() {
  return (
    <Html lang="en" suppressHydrationWarning>
      <Head>
        {/* Favicon */}
        <link rel="icon" type="image/svg+xml" href="/TWL-Favicon.svg" />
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
                // Desktop-only detection - must happen before widget check
                const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
                
                if (isMobile) {
                  console.log('[Noem] Skipping widget on mobile device');
                  return;
                }

                // Check if user has explicitly disabled the widget (enabled by default on desktop)
                const widgetSetting = localStorage.getItem('noem-widget-enabled');
                const widgetEnabled = widgetSetting === null || widgetSetting === 'true';
                
                if (!widgetEnabled) {
                  console.log('[Noem] Global widget disabled by user preference');
                  return;
                }

                // Wait for ChatBot library to load
                let attempts = 0;
                const maxAttempts = 50;
                
                function initGlobalWidget() {
                  attempts++;
                  
                  if (typeof window.ChatBot === 'undefined') {
                    if (attempts >= maxAttempts) {
                      console.warn('[Noem] ChatBot library failed to load');
                      return;
                    }
                    setTimeout(initGlobalWidget, 100);
                    return;
                  }

                  try {
                    // Initialize global widget
                    const globalChatbot = new window.ChatBot(
                      "${process.env.NEXT_PUBLIC_NOEM_AI_AGENT_ID || 'Njg4ZTZmYmYxOWJmNGViYjlhYTQ1OWM4'}",
                      {
                        displayName: "Guest",
                        email: "",
                        profilePic: ""
                      },
                      null,
                      {
                        disableFabButton: false,
                        inputMessagePlaceHolderText: "Ask me anything..."
                      }
                    );
                    
                    globalChatbot.init();
                    console.log('[Noem] Global widget initialized successfully');
                  } catch (error) {
                    console.error('[Noem] Error initializing global widget:', error);
                  }
                }

                initGlobalWidget();
              })();
            `
          }}
        />
      </body>
    </Html>
  );
}
