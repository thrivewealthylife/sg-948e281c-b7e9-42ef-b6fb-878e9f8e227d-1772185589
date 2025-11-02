
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { 
  ImageIcon, 
  Home,
  Plus,
  Upload,
  Type,
  Sparkles,
  Save,
  Eye
} from "lucide-react";

export default function VisionBoardPage() {
  const [boards, setBoards] = useState([
    {
      id: "1",
      title: "2025 Goals",
      images: 3,
      affirmations: 2,
      lastEdited: "Today"
    }
  ]);
  const [newBoardName, setNewBoardName] = useState("");

  const createBoard = () => {
    if (!newBoardName.trim()) return;
    const newBoard = {
      id: Date.now().toString(),
      title: newBoardName,
      images: 0,
      affirmations: 0,
      lastEdited: "Just now"
    };
    setBoards([newBoard, ...boards]);
    setNewBoardName("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-purple-50 to-fuchsia-50 dark:from-slate-950 dark:via-violet-950 dark:to-slate-900">
      <header className="border-b border-white/20 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <Home className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <ImageIcon className="w-6 h-6 text-violet-600" />
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Vision Board</h1>
            </div>
          </div>
          <ThemeSwitch />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/20">
              <ImageIcon className="w-4 h-4 text-violet-600" />
              <span className="text-sm font-medium text-violet-900 dark:text-violet-200">
                Manifestation Tool
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">
              Create Your Vision
            </h2>
            <p className="text-slate-600 dark:text-slate-300">
              Design digital vision boards that inspire and manifest your dreams
            </p>
          </div>

          <Card className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Create New Board</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Board name (e.g., 2025 Dreams)"
                  value={newBoardName}
                  onChange={(e) => setNewBoardName(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && createBoard()}
                />
                <Button onClick={createBoard} className="bg-violet-600 hover:bg-violet-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Create
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-3 gap-6">
            {boards.map((board) => (
              <Card key={board.id} className="group hover:shadow-xl transition-all bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
                <CardContent className="p-6 space-y-4">
                  <div className="aspect-video rounded-lg bg-gradient-to-br from-violet-100 to-purple-100 dark:from-violet-900/20 dark:to-purple-900/20 flex items-center justify-center border-2 border-dashed border-violet-300 dark:border-violet-700">
                    <ImageIcon className="w-12 h-12 text-violet-400" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-semibold text-lg text-slate-900 dark:text-white">
                      {board.title}
                    </h3>
                    <div className="flex items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
                      <span>{board.images} images</span>
                      <span>{board.affirmations} quotes</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Last edited: {board.lastEdited}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" size="sm">
                      <Eye className="w-4 h-4 mr-1" />
                      View
                    </Button>
                    <Button variant="outline" size="sm">
                      Edit
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="bg-gradient-to-br from-violet-500 to-purple-500 text-white">
            <CardContent className="p-8">
              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h3 className="text-2xl font-bold">Board Editor Tools</h3>
                  <p className="text-white/80">
                    Create stunning vision boards with drag-and-drop functionality
                  </p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 text-white/90">
                      <Upload className="w-5 h-5" />
                      <span>Upload images from your device</span>
                    </div>
                    <div className="flex items-center gap-3 text-white/90">
                      <Type className="w-5 h-5" />
                      <span>Add affirmations and quotes</span>
                    </div>
                    <div className="flex items-center gap-3 text-white/90">
                      <Sparkles className="w-5 h-5" />
                      <span>Manifestation mode animation</span>
                    </div>
                    <div className="flex items-center gap-3 text-white/90">
                      <Save className="w-5 h-5" />
                      <span>Auto-save and sync</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-center">
                  <div className="w-48 h-48 rounded-full bg-white/10 backdrop-blur-xl flex items-center justify-center">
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
