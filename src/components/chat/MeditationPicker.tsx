import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock, Heart, Volume2, BookOpen } from 'lucide-react';
import type { MeditationItem } from '@/services/contentLibraryService';
import { cn } from '@/lib/utils';

interface MeditationPickerProps {
  meditations: MeditationItem[];
  reasoning: string;
  onSelect: (meditation: MeditationItem) => void;
  onClose: () => void;
}

export function MeditationPicker({ 
  meditations, 
  reasoning,
  onSelect, 
  onClose 
}: MeditationPickerProps) {
  
  const getCurrentTimeLabel = (): string => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return '🌅 Morning Selection';
    if (hour >= 12 && hour < 17) return '☀️ Afternoon Selection';
    if (hour >= 17 && hour < 21) return '🌆 Evening Selection';
    return '🌙 Night Selection';
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          transition={{ type: "spring", duration: 0.5 }}
          className="bg-background rounded-2xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden border border-border/50"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-6 border-b bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-950/20 dark:to-indigo-950/20">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1 pr-4">
                <h2 className="text-2xl font-bold text-foreground mb-2">
                  Your Personalized Meditations
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {reasoning}
                </p>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={onClose}
                className="flex-shrink-0 hover:bg-background/80"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            
            {/* Context indicators */}
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary" className="bg-white/50 dark:bg-black/20">
                <Clock className="h-3 w-3 mr-1.5" />
                {getCurrentTimeLabel()}
              </Badge>
              <Badge variant="secondary" className="bg-white/50 dark:bg-black/20">
                <Heart className="h-3 w-3 mr-1.5" />
                Tailored for you
              </Badge>
            </div>
          </div>

          {/* Meditation Grid */}
          <ScrollArea className="h-[calc(85vh-180px)]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-6">
              {meditations.map((meditation, index) => (
                <motion.div
                  key={meditation.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card
                    className="cursor-pointer hover:shadow-xl transition-all duration-300 hover:scale-[1.02] overflow-hidden border-2 hover:border-primary/50 group"
                    onClick={() => onSelect(meditation)}
                  >
                    <CardContent className="p-0">
                      {/* Image Section */}
                      <div className="relative h-40 overflow-hidden">
                        {meditation.image_url ? (
                          <img
                            src={meditation.image_url}
                            alt={meditation.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            onError={(e) => {
                              const el = e.currentTarget as HTMLImageElement;
                              el.onerror = null;
                              el.src = "https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=600&q=80&fit=crop";
                            }}
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-purple-500 via-indigo-500 to-blue-500">
                            <div className="w-full h-full flex items-center justify-center">
                              <div className="text-6xl opacity-30">🧘</div>
                            </div>
                          </div>
                        )}
                        
                        {/* Gradient overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
                        
                        {/* Number badge */}
                        <div className="absolute top-3 left-3">
                          <Badge className="bg-white/95 text-black font-bold shadow-lg">
                            {index + 1}
                          </Badge>
                        </div>

                        {/* Media type badge */}
                        <div className="absolute top-3 right-3">
                          {meditation.audio_url ? (
                            <Badge className="bg-white/95 text-black border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                              <Volume2 className="w-3 h-3" />
                              <span className="text-xs">Audio</span>
                            </Badge>
                          ) : (
                            <Badge className="bg-white/95 text-black border-0 backdrop-blur-sm gap-1.5 shadow-lg">
                              <BookOpen className="w-3 h-3" />
                              <span className="text-xs">Guided</span>
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Content Section */}
                      <div className="p-4 space-y-3">
                        {/* Title */}
                        <h3 className="font-semibold text-base line-clamp-2 leading-tight min-h-[2.5rem]">
                          {meditation.title}
                        </h3>
                        
                        {/* Category & Duration */}
                        <div className="flex items-center justify-between gap-2">
                          <Badge 
                            variant="secondary" 
                            className={cn(
                              "text-xs font-medium",
                              "bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-100"
                            )}
                          >
                            {meditation.category}
                          </Badge>
                          <span className="text-sm text-muted-foreground font-medium">
                            {meditation.duration}
                          </span>
                        </div>

                        {/* Description preview */}
                        {meditation.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                            {meditation.description.substring(0, 80)}
                            {meditation.description.length > 80 ? '...' : ''}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Empty state */}
            {meditations.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 px-4">
                <div className="text-6xl mb-4">🧘</div>
                <h3 className="text-lg font-semibold mb-2">No meditations found</h3>
                <p className="text-sm text-muted-foreground text-center max-w-md">
                  We couldn't find meditations matching your needs right now. 
                  Try adjusting your preferences or check back later.
                </p>
              </div>
            )}
          </ScrollArea>

          {/* Footer hint */}
          <div className="p-4 border-t bg-muted/30">
            <p className="text-xs text-center text-muted-foreground">
              💡 Tap any meditation to begin, or say its number to select
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}