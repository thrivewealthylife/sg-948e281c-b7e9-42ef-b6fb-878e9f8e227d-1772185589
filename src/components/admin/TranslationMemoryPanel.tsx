import { useState, useEffect } from "react";
import { translationMemoryService, type TranslationMatch } from "@/services/translationMemoryService";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Brain,
  Search,
  Check,
  X,
  TrendingUp,
  Database,
  Sparkles,
  AlertCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function TranslationMemoryPanel() {
  const { toast } = useToast();
  const [searchText, setSearchText] = useState("");
  const [sourceLang, setSourceLang] = useState("en");
  const [targetLang, setTargetLang] = useState("fr");
  const [matches, setMatches] = useState<TranslationMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const [stats, setStats] = useState<{
    total_entries: number;
    by_language: Record<string, number>;
    most_used: any[];
    coverage_by_type: Record<string, number>;
  }>({
    total_entries: 0,
    by_language: {},
    most_used: [],
    coverage_by_type: {}
  });

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    try {
      const data = await translationMemoryService.getStatistics();
      setStats(data);
    } catch (error) {
      console.error('Error loading statistics:', error);
    }
  };

  const handleSearch = async () => {
    if (!searchText.trim()) {
      toast({
        title: "Enter text to search",
        description: "Please enter text to find translation matches",
        variant: "destructive"
      });
      return;
    }

    setSearching(true);
    try {
      const results = await translationMemoryService.findMatches(
        searchText,
        sourceLang,
        targetLang,
        0.7 // 70% similarity threshold
      );
      setMatches(results);

      if (results.length === 0) {
        toast({
          title: "No matches found",
          description: "No similar translations found in memory",
        });
      } else {
        toast({
          title: `${results.length} matches found`,
          description: `Found ${results.length} similar translation(s)`,
        });
      }
    } catch (error) {
      console.error('Error searching:', error);
      toast({
        title: "Search failed",
        description: "Failed to search translation memory",
        variant: "destructive"
      });
    } finally {
      setSearching(false);
    }
  };

  const getMatchQualityColor = (percentage: number) => {
    if (percentage >= 95) return "text-green-600 bg-green-50 dark:bg-green-950";
    if (percentage >= 80) return "text-blue-600 bg-blue-50 dark:bg-blue-950";
    if (percentage >= 70) return "text-orange-600 bg-orange-50 dark:bg-orange-950";
    return "text-gray-600 bg-gray-50 dark:bg-gray-950";
  };

  const getMatchQualityLabel = (percentage: number) => {
    if (percentage === 100) return "Perfect Match";
    if (percentage >= 95) return "Excellent Match";
    if (percentage >= 80) return "Good Match";
    if (percentage >= 70) return "Partial Match";
    return "Weak Match";
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            Translation Memory
          </CardTitle>
          <CardDescription>
            Search for existing translations and reuse them for consistency
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Search Interface */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Source Language</Label>
                <select
                  value={sourceLang}
                  onChange={(e) => setSourceLang(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background"
                >
                  <option value="en">🇺🇸 English</option>
                  <option value="fr">🇫🇷 French</option>
                  <option value="es">🇪🇸 Spanish</option>
                  <option value="ar">🇸🇦 Arabic</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label>Target Language</Label>
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background"
                >
                  <option value="fr">🇫🇷 French</option>
                  <option value="es">🇪🇸 Spanish</option>
                  <option value="ar">🇸🇦 Arabic</option>
                  <option value="en">🇺🇸 English</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Search Text</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter text to find similar translations..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
                <Button onClick={handleSearch} disabled={searching}>
                  {searching ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Search Results */}
          {matches.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Search Results</Label>
                <Badge variant="secondary">{matches.length} matches</Badge>
              </div>

              <div className="space-y-2">
                {matches.map((match, index) => (
                  <Card key={index} className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1 flex-1">
                          <div className="text-sm text-muted-foreground">Source</div>
                          <div className="font-medium">{match.entry.source_text}</div>
                        </div>
                        <Badge className={getMatchQualityColor(match.match_percentage)}>
                          {match.match_percentage}% - {getMatchQualityLabel(match.match_percentage)}
                        </Badge>
                      </div>

                      <div className="space-y-1">
                        <div className="text-sm text-muted-foreground">Translation</div>
                        <div className="font-medium text-primary">{match.suggestion}</div>
                      </div>

                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>Used {match.entry.usage_count} times</span>
                        <span>Quality: {(match.entry.quality_score * 100).toFixed(0)}%</span>
                        {match.entry.context && <span>Context: {match.entry.context}</span>}
                      </div>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(match.suggestion);
                            toast({
                              title: "Copied to clipboard",
                              description: "Translation copied successfully"
                            });
                          }}
                        >
                          <Check className="w-4 h-4 mr-1" />
                          Use This
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {matches.length === 0 && searchText && !searching && (
            <div className="text-center py-8 border-2 border-dashed rounded-lg">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No matches found</p>
              <p className="text-sm text-muted-foreground mt-1">
                Try different text or adjust the similarity threshold
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Statistics Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5" />
            Translation Memory Statistics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold">{stats.total_entries}</div>
                <p className="text-sm text-muted-foreground">Total Translations</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold">{Object.keys(stats.by_language).length}</div>
                <p className="text-sm text-muted-foreground">Language Pairs</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold">{stats.most_used.length}</div>
                <p className="text-sm text-muted-foreground">Frequently Used</p>
              </CardContent>
            </Card>
          </div>

          {/* Most Used Translations */}
          {stats.most_used.length > 0 && (
            <div className="mt-6 space-y-3">
              <Label className="text-base font-semibold">Most Used Translations</Label>
              <div className="space-y-2">
                {stats.most_used.slice(0, 5).map((entry, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="space-y-1 flex-1">
                      <div className="font-medium text-sm">{entry.source_text}</div>
                      <div className="text-sm text-muted-foreground">→ {entry.target_text}</div>
                    </div>
                    <Badge variant="secondary">
                      <TrendingUp className="w-3 h-3 mr-1" />
                      {entry.usage_count} uses
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}