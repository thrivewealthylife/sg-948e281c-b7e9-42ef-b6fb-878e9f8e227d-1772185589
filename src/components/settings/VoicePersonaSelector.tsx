import { useEffect, useState } from "react";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card } from "@/components/ui/card";
import { Volume2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";

type VoicePersona = Database['public']['Tables']['voice_personas']['Row'];

interface VoicePersonaSelectorProps {
  value: string; // persona_id
  onChange: (personaId: string) => void;
  language?: string; // Filter by language
}

export function VoicePersonaSelector({ 
  value, 
  onChange,
  language = 'en' 
}: VoicePersonaSelectorProps) {
  const [voices, setVoices] = useState<VoicePersona[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadVoices();
  }, [language]);

  const loadVoices = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('[VoicePersonaSelector] Loading voices for language:', language);

      const { data, error: dbError } = await supabase
        .from('voice_personas')
        .select('*')
        .eq('is_active', true)
        .eq('language', language)
        .order('gender', { ascending: true }); // Female first, then Male

      console.log('[VoicePersonaSelector] Database response:', { data, error: dbError });

      if (dbError) {
        console.error('[VoicePersonaSelector] Database error:', dbError);
        throw dbError;
      }

      if (!data || data.length === 0) {
        console.warn('[VoicePersonaSelector] No voices found for language:', language);
        setError(`No voices available for ${language}`);
        setVoices([]);
        return;
      }

      console.log('[VoicePersonaSelector] Loaded voices:', data);
      setVoices(data);

      // Auto-select default voice if none selected
      if (!value) {
        const defaultVoice = data.find(v => v.is_default) || data[0];
        if (defaultVoice) {
          console.log('[VoicePersonaSelector] Auto-selecting default voice:', defaultVoice.name);
          onChange(defaultVoice.persona_id);
        }
      }
    } catch (err) {
      console.error('[VoicePersonaSelector] Error loading voices:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to load voices';
      setError(errorMessage);
      setVoices([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-2">
        <Label>Choose Your Coach Voice</Label>
        <div className="flex items-center justify-center p-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (error || voices.length === 0) {
    return (
      <div className="space-y-2">
        <Label>Choose Your Coach Voice</Label>
        <Card className="p-4 text-center text-sm text-muted-foreground">
          {error || 'No voices available'}
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Label>Choose Your Coach Voice</Label>
      <RadioGroup value={value} onValueChange={onChange}>
        <div className="space-y-2">
          {voices.map((voice) => (
            <Card
              key={voice.persona_id}
              className={cn(
                "relative cursor-pointer transition-all hover:border-primary/50",
                value === voice.persona_id && "border-primary bg-primary/5"
              )}
              onClick={() => onChange(voice.persona_id)}
            >
              <div className="flex items-start gap-3 p-4">
                <RadioGroupItem
                  value={voice.persona_id}
                  id={voice.persona_id}
                  className="mt-1"
                />
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <Volume2 className="h-4 w-4 text-primary" />
                    <Label
                      htmlFor={voice.persona_id}
                      className="font-semibold cursor-pointer"
                    >
                      {voice.name}
                    </Label>
                    {voice.is_default && (
                      <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                        Default
                      </span>
                    )}
                  </div>
                  {voice.description && (
                    <p className="text-sm text-muted-foreground">
                      {voice.description}
                    </p>
                  )}
                  <div className="flex gap-2 text-xs text-muted-foreground">
                    <span className="capitalize">{voice.gender}</span>
                    {voice.tone && (
                      <>
                        <span>•</span>
                        <span className="capitalize">{voice.tone}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </RadioGroup>
    </div>
  );
}