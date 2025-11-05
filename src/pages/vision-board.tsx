import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  Plus,
  Image as ImageIcon,
  Trash2,
  Download,
  Share2,
  Sparkles,
  ArrowLeft
} from "lucide-react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { visionBoardService, VisionItem } from "@/services/userContentService";

export default function VisionBoardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [items, setItems] = useState<VisionItem[]>([]);
  const [newText, setNewText] = useState("");
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadItems();
    }
  }, [user]);

  const loadItems = async () => {
    try {
      setIsLoading(true);
      const data = await visionBoardService.getAll();
      setItems(data);
    } catch (error) {
      console.error("Error loading vision board items:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const addText = async () => {
    if (!newText.trim()) return;
    
    try {
      const item: Omit<VisionItem, "id" | "created_at" | "user_id"> = {
        type: "text",
        content: newText,
        position: { x: Math.random() * 60, y: Math.random() * 60 }
      };
      
      const newItem = await visionBoardService.create(item);
      setItems([...items, newItem]);
      setNewText("");
      setShowAddMenu(false);
    } catch (error) {
      console.error("Error adding text item:", error);
      alert("Failed to add text item.");
    }
  };

  const addImage = async () => {
    const url = prompt("Enter image URL:");
    if (!url) return;
    
    try {
      const item: Omit<VisionItem, "id" | "created_at" | "user_id"> = {
        type: "image",
        content: url,
        position: { x: Math.random() * 60, y: Math.random() * 60 }
      };
      
      const newItem = await visionBoardService.create(item);
      setItems([...items, newItem]);
      setShowAddMenu(false);
    } catch (error) {
      console.error("Error adding image item:", error);
      alert("Failed to add image item.");
    }
  };

  const deleteItem = async (id: string) => {
    if (!confirm("Are you sure you want to delete this item?")) return;
    try {
      await visionBoardService.delete(id);
      setItems(items.filter(item => item.id !== id));
    } catch (error) {
      console.error("Error deleting item:", error);
      alert("Failed to delete item.");
    }
  };

  return (
    <AppLayout hideTopMenu>
      <div className="p-6 pb-24 lg:pb-6 space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="hover:bg-muted rounded-lg p-1 -ml-1 transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-muted-foreground hover:text-foreground transition-colors" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Vision Board Studio</h1>
            <p className="text-muted-foreground text-sm mt-1">Design digital boards that manifest your dreams</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button 
            onClick={() => setShowAddMenu(!showAddMenu)}
            className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white shadow-lg"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Item
          </Button>
          <Button variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Export
          </Button>
          <Button variant="outline" className="gap-2">
            <Share2 className="w-4 h-4" />
            Share
          </Button>
        </div>

        {showAddMenu && (
          <Card className="shadow-lg border-2 border-brand-primary/20">
            <CardContent className="p-6 space-y-4">
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground">Add Text</h3>
                <Textarea
                  placeholder="Enter your vision, goal, or affirmation..."
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  rows={3}
                />
                <Button onClick={addText} disabled={!newText.trim()} className="w-full">
                  Add Text
                </Button>
              </div>
              
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Or</span>
                </div>
              </div>
              
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground">Add Image</h3>
                <Button onClick={addImage} variant="outline" className="w-full gap-2">
                  <ImageIcon className="w-4 h-4" />
                  Add Image URL
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-muted-foreground">Loading vision board...</p>
            </CardContent>
          </Card>
        ) : items.length === 0 ? (
          <Card className="border-2 border-dashed border-border">
            <CardContent className="p-12 text-center space-y-4">
              <Sparkles className="w-16 h-16 text-muted-foreground/30 mx-auto" />
              <div className="space-y-2">
                <h4 className="text-lg font-semibold text-foreground">Your Vision Board is Empty</h4>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Start creating your digital vision board by adding images and text that represent your goals and dreams
                </p>
              </div>
              <Button 
                onClick={() => setShowAddMenu(true)}
                className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Item
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="shadow-lg overflow-hidden">
            <CardContent className="p-0">
              <div className="relative w-full h-[600px] bg-gradient-to-br from-background to-muted/30">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="absolute group"
                    style={{
                      left: `${item.position.x}%`,
                      top: `${item.position.y}%`,
                      transform: "translate(-50%, -50%)"
                    }}
                  >
                    {item.type === "text" ? (
                      <div className="relative">
                        <Card className="max-w-xs shadow-xl hover:shadow-2xl transition-shadow">
                          <CardContent className="p-4">
                            <p className="text-sm font-medium text-foreground">{item.content}</p>
                          </CardContent>
                        </Card>
                        <Button
                          size="icon"
                          variant="destructive"
                          onClick={() => deleteItem(item.id)}
                          className="absolute -top-2 -right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    ) : (
                      <div className="relative">
                        <img
                          src={item.content}
                          alt="Vision"
                          className="w-48 h-48 object-cover rounded-lg shadow-xl hover:shadow-2xl transition-shadow"
                        />
                        <Button
                          size="icon"
                          variant="destructive"
                          onClick={() => deleteItem(item.id)}
                          className="absolute -top-2 -right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="shadow-lg bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 border-2 border-brand-primary/20">
          <CardContent className="p-6 space-y-3">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-brand-primary flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-semibold text-foreground">Vision Board Tips</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Include images that represent your ideal life and goals</li>
                  <li>• Add affirmations and positive statements</li>
                  <li>• Review your board daily to stay motivated</li>
                  <li>• Update it as your goals evolve</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
