
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Navigation } from "@/components/Navigation";
import { 
  ImageIcon, 
  Plus,
  Upload,
  Type,
  Sparkles,
  Save,
  Eye,
  Trash2,
  Edit
} from "lucide-react";

interface VisionBoard {
  id: string;
  title: string;
  images: number;
  affirmations: number;
  lastEdited: string;
}

export default function VisionBoardPage() {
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
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-purple-50 to-fuchsia-50 dark:from-slate-950 dark:via-violet-950 dark:to-slate-900">
      <Navigation 
        title="Vision Board" 
        icon={<div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center shadow-lg">
          <ImageIcon className="w-5 h-5 text-white" />
        </div>}
      />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/20">
              <ImageIcon className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <span className="text-sm font-medium text-violet-900 dark:text-violet-200">
                Manifestation Tool
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
              Create Your Vision
            </h2>
            <p className="text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
              Design digital vision boards that inspire and manifest your dreams
            </p>
          </div>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Create New Board
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Board name (e.g., 2025 Dreams, Health Goals)"
                  value={newBoardName}
                  onChange={(e) => setNewBoardName(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && createBoard()}
                />
                <Button onClick={createBoard} className="bg-violet-600 hover:bg-violet-700 shadow-lg">
                  <Plus className="w-4 h-4 mr-2" />
                  Create
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                My Vision Boards ({boards.length})
              </h3>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {boards.map((board) => (
                <Card key={board.id} className="group hover:shadow-xl transition-all bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm overflow-hidden">
                  <CardContent className="p-0">
                    <div className="aspect-video rounded-t-lg bg-gradient-to-br from-violet-100 via-purple-100 to-fuchsia-100 dark:from-violet-900/20 dark:via-purple-900/20 dark:to-fuchsia-900/20 flex items-center justify-center border-b-2 border-violet-200 dark:border-violet-800 relative overflow-hidden">
                      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iIzhhNWNmNiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-40"></div>
                      <ImageIcon className="w-16 h-16 text-violet-300 dark:text-violet-600 relative z-10" />
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteBoard(board.id)}
                        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 hover:bg-red-100 dark:bg-slate-800/90 dark:hover:bg-red-900/20"
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                    <div className="p-6 space-y-4">
                      <div className="space-y-2">
                        <h3 className="font-semibold text-lg text-slate-900 dark:text-white">
                          {board.title}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
                          <span className="flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" />
                            {board.images} images
                          </span>
                          <span className="flex items-center gap-1">
                            <Type className="w-3 h-3" />
                            {board.affirmations} quotes
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          Last edited: {board.lastEdited}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Button variant="outline" size="sm" className="hover:bg-violet-50 dark:hover:bg-violet-950/20">
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                        <Button size="sm" className="bg-violet-600 hover:bg-violet-700">
                          <Edit className="w-4 h-4 mr-1" />
                          Edit
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <Card className="bg-gradient-to-br from-violet-500 to-purple-500 text-white shadow-2xl overflow-hidden relative">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>
            <CardContent className="p-8 relative">
              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h3 className="text-2xl font-bold">Board Editor Features</h3>
                  <p className="text-white/80">
                    Create stunning vision boards with our intuitive drag-and-drop editor
                  </p>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 text-white/90 bg-white/10 backdrop-blur-xl rounded-lg p-3">
                      <Upload className="w-5 h-5 flex-shrink-0" />
                      <span>Upload images from your device or gallery</span>
                    </div>
                    <div className="flex items-center gap-3 text-white/90 bg-white/10 backdrop-blur-xl rounded-lg p-3">
                      <Type className="w-5 h-5 flex-shrink-0" />
                      <span>Add affirmations, quotes, and text overlays</span>
                    </div>
                    <div className="flex items-center gap-3 text-white/90 bg-white/10 backdrop-blur-xl rounded-lg p-3">
                      <Sparkles className="w-5 h-5 flex-shrink-0" />
                      <span>Manifestation mode with animated transitions</span>
                    </div>
                    <div className="flex items-center gap-3 text-white/90 bg-white/10 backdrop-blur-xl rounded-lg p-3">
                      <Save className="w-5 h-5 flex-shrink-0" />
                      <span>Auto-save and cloud sync</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-center">
                  <div className="w-48 h-48 rounded-full bg-white/10 backdrop-blur-xl flex items-center justify-center ring-4 ring-white/20">
                    <Sparkles className="w-24 h-24 text-white/50" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
