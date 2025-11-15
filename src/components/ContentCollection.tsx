import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Play, Heart, Clock, Sparkles } from "lucide-react";
import Link from "next/link";
import { DEFAULT_CARD_GRID } from "@/lib/utils";

export interface Collection {
  id: string;
  title: string;
  description: string;
  coverImage?: string;
  icon?: ReactNode;
  itemCount: number;
  duration?: string;
  category: string;
  color: string;
  href: string;
}

interface ContentCollectionProps {
  collections: Collection[];
  title: string;
  description?: string;
}

export function ContentCollection({ collections, title, description }: ContentCollectionProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold text-foreground">{title}</h2>
        {description && (
          <p className="text-muted-foreground">{description}</p>
        )}
      </div>

      <div className={DEFAULT_CARD_GRID}>
        {collections.map((collection) => {
          const Icon = collection.icon;
          return (
            <Link key={collection.id} href={collection.href}>
              <Card className="group hover:shadow-2xl transition-all cursor-pointer border-2 hover:border-brand-primary/50 h-full overflow-hidden">
                {/* Add cover image */}
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={`https://images.unsplash.com/photo-${getCoverImageId(collection.id)}?w=800&q=80&fit=crop`}
                    alt={collection.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
                  <div className={`absolute bottom-4 left-4 w-14 h-14 rounded-xl bg-gradient-to-br ${collection.color} flex items-center justify-center shadow-lg text-2xl`}>
                    {collection.icon}
                  </div>
                </div>
                <CardContent className="p-6 space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-xs">
                        {collection.category}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{collection.duration}</span>
                    </div>
                    <h3 className="text-xl font-bold text-foreground group-hover:text-brand-primary transition-colors">
                      {collection.title}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {collection.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <span className="text-sm text-muted-foreground">
                      {collection.itemCount} items
                    </span>
                    <Button variant="ghost" size="sm" className="gap-2 group-hover:bg-muted">
                      Explore
                      <Sparkles className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// Helper function to get cover image IDs based on collection
function getCoverImageId(collectionId: string): string {
  const imageMap: Record<string, string> = {
    // Meditation
    "love": "1506126613408-eca07ce68773",
    "success": "1499209974431-9dddcece7f88",
    "happiness": "1518531933037-91b2f5f229cc",
    "healing": "1545389336-cf090694435e",
    "confidence": "1506905925346-21bda4d32df4",
    "peace": "1508672019048-805c876b67e2",
    
    // Affirmations
    "abundance": "1518531933037-91b2f5f229cc",
    "health": "1506126613408-eca07ce68773",
    
    // Gratitude
    "daily": "1499209974431-9dddcece7f88",
    "relationships": "1511632765486-a01980e01a18",
    "challenges": "1545389336-cf090694435e",
    "simple": "1506126613408-eca07ce68773"
  };
  
  return imageMap[collectionId] || "1499209974431-9dddcece7f88";
}
