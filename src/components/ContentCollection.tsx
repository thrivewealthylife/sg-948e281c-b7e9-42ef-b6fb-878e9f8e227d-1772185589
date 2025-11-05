
import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Play, Heart, Clock } from "lucide-react";
import Link from "next/link";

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

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {collections.map((collection) => (
          <Link key={collection.id} href={collection.href}>
            <Card className="group hover:shadow-2xl transition-all cursor-pointer border-2 hover:border-brand-primary/50 h-full overflow-hidden">
              <div className={`h-48 bg-gradient-to-br ${collection.color} relative`}>
                {collection.coverImage ? (
                  <img 
                    src={collection.coverImage} 
                    alt={collection.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-6xl text-white/90">
                    {collection.icon}
                  </div>
                )}
                <div className="absolute top-4 right-4">
                  <Badge className="bg-black/50 text-white border-0 backdrop-blur-sm">
                    {collection.category}
                  </Badge>
                </div>
              </div>

              <CardContent className="p-6 space-y-4">
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-foreground group-hover:text-brand-primary transition-colors">
                    {collection.title}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {collection.description}
                  </p>
                </div>

                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1">
                      <Play className="w-4 h-4" />
                      {collection.itemCount} items
                    </span>
                    {collection.duration && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {collection.duration}
                      </span>
                    )}
                  </div>
                  <Button variant="ghost" size="icon" className="hover:text-brand-primary">
                    <Heart className="w-5 h-5" />
                  </Button>
                </div>

                <Button className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white">
                  <Play className="w-4 h-4 mr-2" />
                  Explore Collection
                </Button>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
