
import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  ImageIcon, 
  Plus,
  Upload,
  Type,
  Sparkles,
  Save,
  Eye,
  Trash2,
  Edit,
  Wand2,
  ArrowLeft
} from "lucide-react";
import { useRouter } from "next/router";

interface VisionBoard {
  id: string;
  title: string;
  images: number;
  affirmations: number;
  lastEdited: string;
}

export default function VisionBoardPage() {
  const router = useRouter();
  const [boards, setBoards] = useState<VisionBoard[]>([]);
  const [newBoardName, setNewBoardName] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("visionBoards");
    if (saved) {
      setBoards(JSON.parse(saved));
    } else {
      const defaultBoard: VisionBoard = {
        id: "1",
        title: "2025 Goals",
        images: 3,
        affirmations: 2,
        lastEdited: "Today"
      };
      setBoards([defaultBoard]);
      localStorage.setItem("visionBoards", JSON.stringify([defaultBoard]));
    }
  }, []);

  const createBoard = () => {
    if (!newBoardName.trim()) return;
    const newBoard: VisionBoard = {
      id: Date.now().toString(),
      title: newBoardName,
      images: 0,
      affirmations: 0,
      lastEdited: "Just now"
    };
    const updated = [newBoard, ...boards];
    setBoards(updated);
    localStorage.setItem("visionBoards", JSON.stringify(updated));
    setNewBoardName("");
  };

  const deleteBoard = (id: string) => {
    const updated = boards.filter(b => b.id !== id);
    setBoards(updated);
    localStorage.setItem("visionBoards", JSON.stringify(updated));
  };

  return (
    <AppLayout>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        {/* Back button */}
        <Button
          variant="ghost"
          size="icon"
          className="hover:bg-muted"
          onClick={() => router.back()}
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Vision Board Studio</h1>
            <p className="text-muted-foreground mt-1">Design digital boards that manifest your dreams</p>
          </div>
          <Badge variant="secondary" className="gap-2">
            <ImageIcon className="w-3 h-3" />
            {boards.length} Boards
          </Badge>
        </div>

        <Card className="shadow-lg border-2 border-brand-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Create New Vision Board
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Board name (e.g., 2025 Dreams, Health Goals, Career Vision)"
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && createBoard()}
                className="flex-1"
              />
              <Button 
                onClick={createBoard} 
                disabled={!newBoardName.trim()}
                className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Create a focused vision board for each area of your life you want to transform
            </p>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-foreground">My Vision Boards</h3>
            <Button variant="outline" size="sm" className="gap-2">
              <Wand2 className="w-4 h-4" />
              Manifestation Mode
            </Button>
          </div>

          {boards.length === 0 ? (
            <Card className="border-2 border-dashed border-border">
              <CardContent className="p-12 text-center space-y-4">
                <ImageIcon className="w-16 h-16 text-muted-foreground/30 mx-auto" />
                <div className="space-y-2">
                  <h4 className="text-lg font-semibold text-foreground">No vision boards yet</h4>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    Create your first vision board above to start manifesting your dreams visually
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {boards.map((board) => (
                <Card key={board.id} className="group hover:shadow-xl transition-all overflow-hidden">
                  <div className="aspect-video relative overflow-hidden bg-gradient-to-br from-purple-100 via-pink-100 to-rose-100 dark:from-purple-900/20 dark:via-pink-900/20 dark:to-rose-900/20 border-b-2 border-border">
                    <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iI2E4NWNmNiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-40"></div>
                    <div className="relative z-10 flex items-center justify-center h-full">
                      <ImageIcon className="w-16 h-16 text-purple-300 dark:text-purple-600" />
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteBoard(board.id)}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 hover:bg-red-100 dark:bg-slate-800/90 dark:hover:bg-red-900/20 h-8 w-8"
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </Button>
                  </div>
                  <CardContent className="p-4 space-y-3">
                    <div className="space-y-2">
                      <h4 className="font-semibold text-lg text-foreground line-clamp-1">
                        {board.title}
                      </h4>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <ImageIcon className="w-3 h-3" />
                          {board.images}
                        </span>
                        <span className="flex items-center gap-1">
                          <Type className="w-3 h-3" />
                          {board.affirmations}
                        </span>
                        <span className="flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          {board.lastEdited}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="outline" size="sm" className="gap-1">
                        <Eye className="w-3 h-3" />
                        View
                      </Button>
                      <Button size="sm" className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white gap-1">
                        <Edit className="w-3 h-3" />
                        Edit
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <Card className="bg-gradient-to-br from-purple-600 to-pink-600 text-white shadow-2xl overflow-hidden relative">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>
          <CardContent className="p-6 md:p-8 relative">
            <div className="grid md:grid-cols-2 gap-6 items-center">
              <div className="space-y-4">
                <h3 className="text-2xl font-bold">Vision Board Editor Features</h3>
                <p className="text-white/80">
                  Create stunning vision boards with our intuitive drag-and-drop editor
                </p>
                <div className="space-y-2">
                  <div className="flex items-start gap-3 text-white/90 bg-white/10 backdrop-blur-xl rounded-lg p-3">
                    <Upload className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Upload Images</p>
                      <p className="text-sm text-white/70">From device or gallery</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 text-white/90 bg-white/10 backdrop-blur-xl rounded-lg p-3">
                    <Type className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Add Text & Quotes</p>
                      <p className="text-sm text-white/70">Affirmations and inspiration</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 text-white/90 bg-white/10 backdrop-blur-xl rounded-lg p-3">
                    <Wand2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Manifestation Mode</p>
                      <p className="text-sm text-white/70">Animated transitions</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 text-white/90 bg-white/10 backdrop-blur-xl rounded-lg p-3">
                    <Save className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Auto-Save</p>
                      <p className="text-sm text-white/70">Never lose your progress</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-center">
                <div className="w-48 h-48 rounded-2xl bg-white/10 backdrop-blur-xl flex items-center justify-center ring-4 ring-white/20 rotate-3 hover:rotate-0 transition-transform">
                  <Sparkles className="w-20 h-20 text-white/50" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-brand-primary/30 bg-gradient-to-br from-brand-primary/5 to-brand-secondary/5">
          <CardContent className="p-6 space-y-3">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-semibold text-foreground">Vision Board Success Tip</h4>
                <p className="text-sm text-muted-foreground">
                  Place your vision board where you'll see it daily. Spend 5 minutes each morning visualizing yourself living the life depicted on your board. Feel the emotions as if it's already your reality. The subconscious mind doesn't distinguish between imagination and reality—use this to your advantage.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
