import { useEffect, useState } from "react";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card } from "@/components/ui/card";
import { Volume2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";

type VoiceProfile = Database['public']['Tables']['voice_profiles']['Row'];

interface VoicePersonaSelectorProps {
  value: string; // voice_id (ElevenLabs ID)
  onChange: (voiceId: string) => void;
  language?: string; // Filter by language
}

export function VoicePersonaSelector({ 
  value, 
  onChange,
  language = 'en' 
}: VoicePersonaSelectorProps) {
  const [voices, setVoices] = useState<VoiceProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadVoices();
  }, [language]);

  const loadVoices = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('[VoicePersonaSelector] Loading voices from voice_profiles for language:', language);

      const { data, error: dbError } = await supabase
        .from('voice_profiles')
        .select('*')
        .eq('is_active', true)
        .eq('language', language)
        .order('gender', { ascending: true }); // Female first, then Male

      console.log('[VoicePersonaSelector] Database response:', { 
        data, 
        error: dbError,
        count: data?.length 
      });

      if (dbError) {
        console.error('[VoicePersonaSelector] Database error:', dbError);
        throw dbError;
      }

      if (!data || data.length === 0) {
        console.warn('[VoicePersonaSelector] No voices found for language:', language);
        setError(`No voices configured for ${language.toUpperCase()}`);
        setVoices([]);
        return;
      }

      console.log('[VoicePersonaSelector] Loaded voices:', data.map(v => ({
        id: v.id,
        name: v.voice_name,
        voice_id: v.voice_id,
        gender: v.gender
      })));
      
      setVoices(data);

      // Auto-select first voice if none selected
      if (!value && data.length > 0) {
        const defaultVoice = data[0];
        console.log('[VoicePersonaSelector] Auto-selecting first voice:', defaultVoice.voice_name);
        onChange(defaultVoice.voice_id);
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
          <p className="text-xs mt-2">
            Configure voices in Admin → Voice Management
          </p>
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
              key={voice.id}
              className={cn(
                "relative cursor-pointer transition-all hover:border-primary/50",
                value === voice.voice_id && "border-primary bg-primary/5"
              )}
              onClick={() => onChange(voice.voice_id)}
            >
              <div className="flex items-start gap-3 p-4">
                <RadioGroupItem
                  value={voice.voice_id}
                  id={voice.id}
                  className="mt-1"
                />
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <Volume2 className="h-4 w-4 text-primary" />
                    <Label
                      htmlFor={voice.id}
                      className="font-semibold cursor-pointer"
                    >
                      {voice.voice_name}
                    </Label>
                  </div>
                  {voice.voice_description && (
                    <p className="text-sm text-muted-foreground">
                      {voice.voice_description}
                    </p>
                  )}
                  <div className="flex gap-2 text-xs text-muted-foreground">
                    <span className="capitalize">{voice.gender}</span>
                    <span>•</span>
                    <span className="font-mono text-xs">{voice.voice_id.substring(0, 8)}...</span>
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