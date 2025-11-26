
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, ShieldCheck, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

interface OAuthParams {
  client_id?: string;
  redirect_uri?: string;
  response_type?: string;
  scope?: string;
  state?: string;
  code_challenge?: string;
  code_challenge_method?: string;
}

interface ClientApp {
  name: string;
  description: string;
  icon?: string;
  website?: string;
}

const getQueryParam = (param: string | string[] | undefined): string | undefined => {
  return Array.isArray(param) ? param[0] : param;
};

export default function OAuthConsent() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [oauthParams, setOauthParams] = useState<OAuthParams>({});
  const [clientApp, setClientApp] = useState<ClientApp | null>(null);

  useEffect(() => {
    const initializeOAuthFlow = async () => {
      try {
        // Check if user is authenticated
        const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();

        if (userError || !currentUser) {
          // Store OAuth params in session storage to restore after login
          if (router.query) {
            sessionStorage.setItem("oauth_params", JSON.stringify(router.query));
          }
          router.push("/login?redirect=/oauth/consent");
          return;
        }

        setUser(currentUser);

        // Extract OAuth parameters from URL
        const params: OAuthParams = {
          client_id: getQueryParam(router.query.client_id),
          redirect_uri: getQueryParam(router.query.redirect_uri),
          response_type: getQueryParam(router.query.response_type),
          scope: getQueryParam(router.query.scope),
          state: getQueryParam(router.query.state),
          code_challenge: getQueryParam(router.query.code_challenge),
          code_challenge_method: getQueryParam(router.query.code_challenge_method),
        };

        setOauthParams(params);

        // Validate required parameters
        if (!params.client_id || !params.redirect_uri || !params.response_type) {
          setError("Invalid OAuth request: Missing required parameters");
          setLoading(false);
          return;
        }

        // Fetch client application details (this would typically come from your database)
        // For now, we'll use mock data or fetch from Supabase
        await fetchClientAppDetails(params.client_id);

        setLoading(false);
      } catch (err) {
        console.error("Error initializing OAuth flow:", err);
        setError("Failed to initialize OAuth flow");
        setLoading(false);
      }
    };

    if (router.isReady) {
      initializeOAuthFlow();
    }
  }, [router.isReady, router.query]);

  const fetchClientAppDetails = async (clientId: string) => {
    try {
      // Try to fetch client details from Supabase
      // If no table exists, we'll use default/fallback info
      const { data, error } = await supabase
        .from("oauth_clients")
        .select("name, description, icon_url, website_url")
        .eq("client_id", clientId)
        .single();

      if (data && !error) {
        setClientApp({
          name: data.name,
          description: data.description,
          icon: data.icon_url,
          website: data.website_url,
        });
      } else {
        // Fallback to generic client info
        setClientApp({
          name: "Third-Party Application",
          description: "This application is requesting access to your Thrive Wealthy Life account.",
          website: oauthParams.redirect_uri,
        });
      }
    } catch (err) {
      console.error("Error fetching client details:", err);
      // Use fallback
      setClientApp({
        name: "Third-Party Application",
        description: "This application is requesting access to your Thrive Wealthy Life account.",
        website: oauthParams.redirect_uri,
      });
    }
  };

  const handleApprove = async () => {
    if (!user || !oauthParams.client_id || !oauthParams.redirect_uri) {
      setError("Invalid OAuth state");
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      // Generate authorization code
      // In a production environment, this would be handled by Supabase's OAuth server
      // For now, we'll redirect with the necessary parameters

      const authorizationCode = generateAuthorizationCode();

      // Build redirect URL with authorization code
      const redirectUrl = new URL(oauthParams.redirect_uri);
      redirectUrl.searchParams.set("code", authorizationCode);
      
      if (oauthParams.state) {
        redirectUrl.searchParams.set("state", oauthParams.state);
      }

      // Store authorization grant in database for later token exchange
      await storeAuthorizationGrant({
        code: authorizationCode,
        user_id: user.id,
        client_id: oauthParams.client_id,
        redirect_uri: oauthParams.redirect_uri,
        scope: oauthParams.scope || "read",
        code_challenge: oauthParams.code_challenge,
        code_challenge_method: oauthParams.code_challenge_method,
        expires_at: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      });

      // Redirect to client application with authorization code
      window.location.href = redirectUrl.toString();
    } catch (err) {
      console.error("Error approving OAuth request:", err);
      setError("Failed to approve authorization request");
      setProcessing(false);
    }
  };

  const handleDeny = () => {
    if (!oauthParams.redirect_uri) {
      router.push("/today");
      return;
    }

    // Redirect back to client with error
    const redirectUrl = new URL(oauthParams.redirect_uri);
    redirectUrl.searchParams.set("error", "access_denied");
    redirectUrl.searchParams.set("error_description", "User denied authorization");
    
    if (oauthParams.state) {
      redirectUrl.searchParams.set("state", oauthParams.state);
    }

    window.location.href = redirectUrl.toString();
  };

  const generateAuthorizationCode = (): string => {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, "0")).join("");
  };

  const storeAuthorizationGrant = async (grant: any) => {
    try {
      const { error } = await supabase
        .from("oauth_authorization_codes")
        .insert({
          code: grant.code,
          user_id: grant.user_id,
          client_id: grant.client_id,
          redirect_uri: grant.redirect_uri,
          scope: grant.scope,
          code_challenge: grant.code_challenge,
          code_challenge_method: grant.code_challenge_method,
          expires_at: grant.expires_at.toISOString(),
          used: false,
        });

      if (error) {
        console.error("Error storing authorization grant:", error);
        throw error;
      }
    } catch (err) {
      console.error("Failed to store authorization grant:", err);
      throw err;
    }
  };

  const parseScopes = (scopeString?: string): string[] => {
    if (!scopeString) return ["read"];
    return scopeString.split(" ").filter(Boolean);
  };

  const getScopeDescription = (scope: string): string => {
    const descriptions: Record<string, string> = {
      read: "View your profile information and activity data",
      write: "Create and modify content on your behalf",
      "profile:read": "View your profile information",
      "content:read": "View your content and progress",
      "content:write": "Create and modify your content",
      "habits:read": "View your habits and tracking data",
      "habits:write": "Manage your habits on your behalf",
    };

    return descriptions[scope] || scope;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 flex items-center justify-center p-6">
        <div className="flex flex-col items-center space-y-4 text-white">
          <Loader2 className="h-12 w-12 animate-spin" />
          <p className="text-lg">Loading authorization request...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 flex items-center justify-center p-6">
        <Card className="max-w-md w-full">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center">
                <AlertCircle className="h-8 w-8 text-red-400" />
              </div>
            </div>
            <CardTitle className="text-center">Authorization Error</CardTitle>
            <CardDescription className="text-center">{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push("/today")} className="w-full">
              Return to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const scopes = parseScopes(oauthParams.scope);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 flex items-center justify-center p-6">
      <Card className="max-w-lg w-full">
        <CardHeader className="space-y-4">
          <div className="flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-indigo-500/20 flex items-center justify-center">
              <ShieldCheck className="h-8 w-8 text-indigo-400" />
            </div>
          </div>
          
          <div className="text-center space-y-2">
            <CardTitle className="text-2xl">Authorization Request</CardTitle>
            <CardDescription>
              <span className="font-semibold">{clientApp?.name || "An application"}</span> would like to access your Thrive Wealthy Life account
            </CardDescription>
          </div>

          {clientApp?.icon && (
            <div className="flex justify-center">
              <img 
                src={clientApp.icon} 
                alt={clientApp.name}
                className="w-12 h-12 rounded-lg object-cover"
              />
            </div>
          )}
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Application Info */}
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium">Application Details</p>
                <p className="text-xs text-muted-foreground">{clientApp?.description}</p>
                {clientApp?.website && (
                  <a 
                    href={clientApp.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-500 hover:underline"
                  >
                    Visit website →
                  </a>
                )}
              </div>
            </div>
          </div>

          <Separator />

          {/* Permissions Requested */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Permissions Requested</h3>
              <Badge variant="outline">{scopes.length} scope{scopes.length !== 1 ? "s" : ""}</Badge>
            </div>
            
            <div className="space-y-2">
              {scopes.map((scope, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 rounded-lg bg-muted/30">
                  <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium capitalize">{scope.replace(":", " - ")}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {getScopeDescription(scope)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* User Info */}
          <div className="bg-muted/30 rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">Authorizing as:</p>
            <p className="text-sm font-medium">{user?.email}</p>
          </div>

          {/* Security Notice */}
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
            <p className="text-xs text-blue-600 dark:text-blue-400">
              🔒 <span className="font-semibold">Security Notice:</span> Only authorize applications you trust. 
              You can revoke access at any time from your account settings.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3 pt-2">
            <Button 
              onClick={handleApprove}
              disabled={processing}
              className="w-full"
              size="lg"
            >
              {processing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Authorizing...
                </>
              ) : (
                <>
                  <ShieldCheck className="mr-2 h-4 w-4" />
                  Authorize Application
                </>
              )}
            </Button>
            
            <Button 
              onClick={handleDeny}
              disabled={processing}
              variant="outline"
              className="w-full"
              size="lg"
            >
              Deny Access
            </Button>
          </div>

          {/* Additional Info */}
          <p className="text-xs text-center text-muted-foreground">
            By authorizing, you allow this application to access the requested information. 
            Learn more about <Link href="/privacy" className="text-blue-500 hover:underline">how we protect your data</Link>.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
