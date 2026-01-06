import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Plus,
  Camera,
  Image as ImageIcon,
  Upload,
  Sparkles,
  X,
  Loader2,
  Trash2,
  Check,
  ArrowLeft,
  Layers,
  Grid3x3,
  Edit3,
  Maximize2,
  GripVertical,
  Download,
  Share2
} from "lucide-react";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { useRouter } from "next/router";
import { visionBoardService, PREDEFINED_CATEGORIES } from "@/services/visionBoardService";
import { deviceAccessService } from "@/services/deviceAccessService";
import { CameraCapture } from "@/components/CameraCapture";
import { useToast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";

type VisionBoardSection = Database["public"]["Tables"]["vision_board_sections"]["Row"];
type VisionBoardImage = Database["public"]["Tables"]["vision_board_images"]["Row"];

interface SectionWithImages extends VisionBoardSection {
  images: VisionBoardImage[];
}

export default function VisionBoardPage() {
  const { user } = useUniversalAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [boardId, setBoardId] = useState<string | null>(null);
  const [sections, setSections] = useState<SectionWithImages[]>([]);

  const [showSectionDialog, setShowSectionDialog] = useState(false);
  const [sectionTitle, setSectionTitle] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [isCreatingSection, setIsCreatingSection] = useState(false);

  const [showImageDialog, setShowImageDialog] = useState(false);
  const [currentSectionId, setCurrentSectionId] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [imageCaption, setImageCaption] = useState("");
  const [imageDescription, setImageDescription] = useState("");
  const [selectedImageUrl, setSelectedImageUrl] = useState<string>("");
  const [selectedImageSource, setSelectedImageSource] = useState<"device" | "pexels" | "unsplash" | "camera">("device");
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [showEditImageDialog, setShowEditImageDialog] = useState(false);
  const [editingImage, setEditingImage] = useState<VisionBoardImage | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const [showFullscreenImage, setShowFullscreenImage] = useState(false);
  const [fullscreenImage, setFullscreenImage] = useState<VisionBoardImage | null>(null);

  const [draggedSection, setDraggedSection] = useState<string | null>(null);
  const [draggedImage, setDraggedImage] = useState<string | null>(null);
  const [dragOverSection, setDragOverSection] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    if (!user) {
      const timer = setTimeout(() => {
        router.push("/login?redirect=/vision-board");
      }, 100);
      return () => clearTimeout(timer);
    }

    loadVisionBoard();
  }, [user, router, mounted]);

  const loadVisionBoard = async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      const board = await visionBoardService.getOrCreateVisionBoard(user.id);
      
      if (!board) {
        toast({
          title: "Error",
          description: "Failed to load vision board",
          variant: "destructive"
        });
        return;
      }

      setBoardId(board.id);
      await loadSections(board.id);
    } catch (error) {
      console.error("Error loading vision board:", error);
      toast({
        title: "Error",
        description: "Failed to load vision board",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadSections = async (boardId: string) => {
    try {
      const sectionsWithImages = await visionBoardService.getSectionsWithImages(boardId);
      setSections(sectionsWithImages);
    } catch (error) {
      console.error("Error loading sections:", error);
    }
  };

  const handleCreateSection = async () => {
    if (!boardId || !sectionTitle.trim()) {
      toast({
        title: "Title Required",
        description: "Please enter a section title",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsCreatingSection(true);
      const { section, error } = await visionBoardService.createSection(
        boardId,
        sectionTitle.trim(),
        selectedCategory || undefined
      );

      if (error || !section) {
        toast({
          title: "Error",
          description: error || "Failed to create section",
          variant: "destructive"
        });
        return;
      }

      await loadSections(boardId);
      setShowSectionDialog(false);
      setSectionTitle("");
      setSelectedCategory("");

      toast({
        title: "Section Created",
        description: "Your new vision board section is ready!"
      });
    } catch (error) {
      console.error("Error creating section:", error);
      toast({
        title: "Error",
        description: "Failed to create section",
        variant: "destructive"
      });
    } finally {
      setIsCreatingSection(false);
    }
  };

  const handleOpenImageDialog = (sectionId: string) => {
    setCurrentSectionId(sectionId);
    setShowImageDialog(true);
    setImageCaption("");
    setImageDescription("");
    setSelectedImageUrl("");
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleCameraCapture = async (blob: Blob) => {
    if (!currentSectionId || !user) return;

    try {
      setIsUploadingImage(true);
      setShowCamera(false);

      const result = await deviceAccessService.uploadFile(
        blob,
        "vision-boards",
        `${user.id}/images`,
        user.id
      );

      if (result.error || !result.url) {
        toast({
          title: "Upload Error",
          description: result.error || "Failed to upload image",
          variant: "destructive"
        });
        return;
      }

      setSelectedImageUrl(result.url);
      setSelectedImageSource("camera");

      toast({
        title: "Photo Captured",
        description: "Add a caption and description to complete"
      });
    } catch (error) {
      console.error("Error uploading camera image:", error);
      toast({
        title: "Error",
        description: "Failed to upload captured image",
        variant: "destructive"
      });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleDeviceUpload = async () => {
    if (!currentSectionId || !user) return;

    try {
      const { file, error } = await deviceAccessService.selectFile("image/*");

      if (error || !file) {
        if (error) {
          toast({
            title: "Error",
            description: error,
            variant: "destructive"
          });
        }
        return;
      }

      setIsUploadingImage(true);

      const result = await deviceAccessService.uploadFile(
        file,
        "vision-boards",
        `${user.id}/images`,
        user.id
      );

      if (result.error || !result.url) {
        toast({
          title: "Upload Error",
          description: result.error || "Failed to upload image",
          variant: "destructive"
        });
        return;
      }

      setSelectedImageUrl(result.url);
      setSelectedImageSource("device");

      toast({
        title: "Image Uploaded",
        description: "Add a caption and description to complete"
      });
    } catch (error) {
      console.error("Error uploading device image:", error);
      toast({
        title: "Error",
        description: "Failed to upload image",
        variant: "destructive"
      });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSearchImages = async (source: "pexels" | "unsplash") => {
    if (!searchQuery.trim()) {
      toast({
        title: "Enter Search Term",
        description: "Please enter a search term to find images",
        variant: "destructive"
      });
      return;
    }

    setIsSearching(true);
    try {
      const mockResults = [
        { id: 1, url: `https://source.unsplash.com/800x600/?${searchQuery},1`, thumbnail: `https://source.unsplash.com/400x300/?${searchQuery},1` },
        { id: 2, url: `https://source.unsplash.com/800x600/?${searchQuery},2`, thumbnail: `https://source.unsplash.com/400x300/?${searchQuery},2` },
        { id: 3, url: `https://source.unsplash.com/800x600/?${searchQuery},3`, thumbnail: `https://source.unsplash.com/400x300/?${searchQuery},3` },
        { id: 4, url: `https://source.unsplash.com/800x600/?${searchQuery},4`, thumbnail: `https://source.unsplash.com/400x300/?${searchQuery},4` },
        { id: 5, url: `https://source.unsplash.com/800x600/?${searchQuery},5`, thumbnail: `https://source.unsplash.com/400x300/?${searchQuery},5` },
        { id: 6, url: `https://source.unsplash.com/800x600/?${searchQuery},6`, thumbnail: `https://source.unsplash.com/400x300/?${searchQuery},6` },
      ];

      setSearchResults(mockResults);
      setSelectedImageSource(source);

      toast({
        title: "Search Complete",
        description: `Found ${mockResults.length} images from ${source}`
      });
    } catch (error) {
      console.error("Error searching images:", error);
      toast({
        title: "Search Error",
        description: "Failed to search images. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSearchResult = (imageUrl: string) => {
    setSelectedImageUrl(imageUrl);
  };

  const handleSaveImage = async () => {
    if (!currentSectionId || !selectedImageUrl || !boardId) {
      toast({
        title: "Missing Information",
        description: "Please select an image before saving",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsUploadingImage(true);

      const { image, error } = await visionBoardService.addImage(
        currentSectionId,
        selectedImageUrl,
        selectedImageSource,
        imageCaption.trim() || undefined,
        imageDescription.trim() || undefined
      );

      if (error || !image) {
        toast({
          title: "Error",
          description: error || "Failed to add image",
          variant: "destructive"
        });
        return;
      }

      await loadSections(boardId);
      setShowImageDialog(false);
      setImageCaption("");
      setImageDescription("");
      setSelectedImageUrl("");
      setSearchResults([]);

      toast({
        title: "Image Added",
        description: "Your vision board has been updated!"
      });
    } catch (error) {
      console.error("Error saving image:", error);
      toast({
        title: "Error",
        description: "Failed to add image to vision board",
        variant: "destructive"
      });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleEditImage = (image: VisionBoardImage) => {
    setEditingImage(image);
    setEditCaption(image.caption || "");
    setEditDescription(image.description || "");
    setShowEditImageDialog(true);
  };

  const handleSaveImageEdit = async () => {
    if (!editingImage || !boardId) return;

    try {
      const { error } = await visionBoardService.updateImage(editingImage.id, {
        caption: editCaption.trim() || null,
        description: editDescription.trim() || null
      });

      if (error) {
        toast({
          title: "Error",
          description: error,
          variant: "destructive"
        });
        return;
      }

      await loadSections(boardId);
      setShowEditImageDialog(false);
      setEditingImage(null);

      toast({
        title: "Image Updated",
        description: "Your changes have been saved"
      });
    } catch (error) {
      console.error("Error updating image:", error);
      toast({
        title: "Error",
        description: "Failed to update image",
        variant: "destructive"
      });
    }
  };

  const handleDeleteSection = async (sectionId: string) => {
    if (!boardId) return;

    if (!confirm("Are you sure you want to delete this section and all its images?")) {
      return;
    }

    try {
      const { error } = await visionBoardService.deleteSection(sectionId);

      if (error) {
        toast({
          title: "Error",
          description: error,
          variant: "destructive"
        });
        return;
      }

      await loadSections(boardId);
      toast({
        title: "Section Deleted",
        description: "The section has been removed from your vision board"
      });
    } catch (error) {
      console.error("Error deleting section:", error);
      toast({
        title: "Error",
        description: "Failed to delete section",
        variant: "destructive"
      });
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!boardId) return;

    if (!confirm("Are you sure you want to delete this image?")) {
      return;
    }

    try {
      const { error } = await visionBoardService.deleteImage(imageId);

      if (error) {
        toast({
          title: "Error",
          description: error,
          variant: "destructive"
        });
        return;
      }

      await loadSections(boardId);
      toast({
        title: "Image Deleted",
        description: "The image has been removed from your vision board"
      });
    } catch (error) {
      console.error("Error deleting image:", error);
      toast({
        title: "Error",
        description: "Failed to delete image",
        variant: "destructive"
      });
    }
  };

  const handleSectionDragStart = (sectionId: string) => {
    setDraggedSection(sectionId);
  };

  const handleSectionDragOver = (e: React.DragEvent, sectionId: string) => {
    e.preventDefault();
    setDragOverSection(sectionId);
  };

  const handleSectionDrop = async (e: React.DragEvent, targetSectionId: string) => {
    e.preventDefault();
    if (!draggedSection || draggedSection === targetSectionId || !boardId) return;

    const draggedIndex = sections.findIndex(s => s.id === draggedSection);
    const targetIndex = sections.findIndex(s => s.id === targetSectionId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    const newSections = [...sections];
    const [removed] = newSections.splice(draggedIndex, 1);
    newSections.splice(targetIndex, 0, removed);

    const updates = newSections.map((section, index) => ({
      id: section.id,
      order_index: index
    }));

    setSections(newSections);

    const { error } = await visionBoardService.reorderSections(updates);
    if (error) {
      toast({
        title: "Error",
        description: "Failed to reorder sections",
        variant: "destructive"
      });
      await loadSections(boardId);
    }

    setDraggedSection(null);
    setDragOverSection(null);
  };

  const handleImageDragStart = (imageId: string) => {
    setDraggedImage(imageId);
  };

  const handleImageDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleImageDrop = async (e: React.DragEvent, sectionId: string, targetImageId: string) => {
    e.preventDefault();
    if (!draggedImage || draggedImage === targetImageId || !boardId) return;

    const section = sections.find(s => s.id === sectionId);
    if (!section) return;

    const draggedIndex = section.images.findIndex(img => img.id === draggedImage);
    const targetIndex = section.images.findIndex(img => img.id === targetImageId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    const newImages = [...section.images];
    const [removed] = newImages.splice(draggedIndex, 1);
    newImages.splice(targetIndex, 0, removed);

    const updates = newImages.map((image, index) => ({
      id: image.id,
      order_index: index
    }));

    const newSections = sections.map(s =>
      s.id === sectionId ? { ...s, images: newImages } : s
    );
    setSections(newSections);

    const { error } = await visionBoardService.reorderImages(updates);
    if (error) {
      toast({
        title: "Error",
        description: "Failed to reorder images",
        variant: "destructive"
      });
      await loadSections(boardId);
    }

    setDraggedImage(null);
  };

  const handleDownloadVisionBoard = async () => {
    toast({
      title: "Coming Soon",
      description: "Vision board export feature will be available soon!"
    });
  };

  const handleShareVisionBoard = async () => {
    toast({
      title: "Coming Soon",
      description: "Vision board sharing feature will be available soon!"
    });
  };

  const totalImages = sections.reduce((sum, section) => sum + section.images.length, 0);

  if (!mounted || isLoading) {
    return (
      <AppLayout hideTopMenu>
        <div className="flex items-center justify-center h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!user) {
    return (
      <AppLayout hideTopMenu>
        <div className="flex items-center justify-center h-screen">
          <Card className="max-w-md mx-4">
            <CardContent className="p-8 text-center">
              <h2 className="text-2xl font-bold mb-4">Sign In Required</h2>
              <p className="text-muted-foreground mb-6">
                Please sign in to access your vision board
              </p>
              <Button
                onClick={() => router.push("/login?redirect=/vision-board")}
                className="bg-gradient-to-r from-brand-primary to-brand-secondary"
              >
                Sign In
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout hideTopMenu>
      <div className="min-h-screen pb-32 lg:pb-6">
        <div className="relative h-[25vh] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-500"></div>
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 left-0 w-96 h-96 bg-violet-300 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
            <div className="absolute top-0 right-0 w-96 h-96 bg-fuchsia-300 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
          </div>
          
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/10"></div>
          
          <div className="relative h-full flex flex-col justify-center px-4 sm:px-6 lg:px-8">
            <div className="max-w-6xl mx-auto w-full">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => router.back()}
                    className="hover:bg-white/10 rounded-lg p-2 transition-colors inline-flex items-center text-white flex-shrink-0"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight drop-shadow-lg">
                    Vision Board
                  </h1>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleDownloadVisionBoard}
                    size="sm"
                    variant="ghost"
                    className="text-white hover:bg-white/10"
                  >
                    <Download className="w-4 h-4" />
                  </Button>
                  <Button
                    onClick={handleShareVisionBoard}
                    size="sm"
                    variant="ghost"
                    className="text-white hover:bg-white/10"
                  >
                    <Share2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              <p className="text-sm sm:text-base text-white/90 max-w-2xl leading-relaxed drop-shadow ml-14">
                Visualize your dreams and manifest your reality
              </p>
            </div>
          </div>
          
          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
              <path d="M0 60L48 55C96 50 192 40 288 37.5C384 35 480 40 576 42.5C672 45 768 45 864 42.5C960 40 1056 35 1152 32.5C1248 30 1344 30 1392 30L1440 30V60H1392C1344 60 1248 60 1152 60C1056 60 960 60 864 60C768 60 672 60 576 60C480 60 384 60 288 60C192 60 96 60 48 60H0Z" fill="currentColor" className="text-background"/>
            </svg>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10 mb-8">
          <Card className="shadow-lg border-2 border-brand-primary/10 hover:border-brand-primary/20 transition-colors mb-6">
            <CardContent className="p-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col items-center gap-1">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center shadow-md">
                    <Layers className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-foreground whitespace-nowrap">{sections.length}</p>
                    <p className="text-xs text-muted-foreground whitespace-nowrap">Sections</p>
                  </div>
                </div>
                
                <div className="flex flex-col items-center gap-1">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-fuchsia-400 to-pink-500 flex items-center justify-center shadow-md">
                    <Grid3x3 className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-foreground whitespace-nowrap">{totalImages}</p>
                    <p className="text-xs text-muted-foreground whitespace-nowrap">Images</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {sections.length === 0 ? (
            <Card className="p-12 text-center border-2 border-dashed border-border">
              <div className="space-y-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-brand-primary/10">
                  <Sparkles className="w-8 h-8 text-brand-primary" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">
                    Start Your Vision Board
                  </h3>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    Create sections for different areas of your life and add inspiring images that represent your goals and dreams
                  </p>
                  <Button
                    onClick={() => setShowSectionDialog(true)}
                    size="lg"
                    className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white gap-2"
                  >
                    <Plus className="w-5 h-5" />
                    Create Your First Section
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            <div className="space-y-8">
              {sections.map((section, sectionIndex) => (
                <Card
                  key={section.id}
                  draggable
                  onDragStart={() => handleSectionDragStart(section.id)}
                  onDragOver={(e) => handleSectionDragOver(e, section.id)}
                  onDrop={(e) => handleSectionDrop(e, section.id)}
                  className={`shadow-lg border-2 overflow-hidden transition-all ${
                    dragOverSection === section.id
                      ? "border-brand-primary scale-105"
                      : "border-brand-primary/20"
                  }`}
                >
                  <div className="bg-gradient-to-r from-brand-primary/10 to-brand-secondary/10 p-6 border-b border-border">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="cursor-move">
                          <GripVertical className="w-5 h-5 text-muted-foreground" />
                        </div>
                        <h2 className="text-2xl font-bold text-foreground">{section.title}</h2>
                        {section.category && (
                          <Badge className="bg-brand-primary text-white">
                            {section.category}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          onClick={() => handleOpenImageDialog(section.id)}
                          size="sm"
                          className="bg-brand-primary hover:bg-brand-primary/90 text-white gap-2"
                        >
                          <Plus className="w-4 h-4" />
                          Add Image
                        </Button>
                        <Button
                          onClick={() => handleDeleteSection(section.id)}
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <CardContent className="p-6">
                    {section.images.length === 0 ? (
                      <div className="text-center py-12 border-2 border-dashed border-border rounded-lg relative overflow-hidden">
                        <div className="absolute inset-0 opacity-20">
                          <img
                            src={`https://source.unsplash.com/800x600/?${section.category?.toLowerCase() || "inspiration"},vision`}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent"></div>
                        </div>
                        <div className="relative z-10">
                          <ImageIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                          <p className="text-muted-foreground mb-4">No images yet in this section</p>
                          <Button
                            onClick={() => handleOpenImageDialog(section.id)}
                            variant="outline"
                            className="gap-2"
                          >
                            <Plus className="w-4 h-4" />
                            Add Your First Image
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                        {section.images.map((image) => (
                          <div
                            key={image.id}
                            draggable
                            onDragStart={() => handleImageDragStart(image.id)}
                            onDragOver={handleImageDragOver}
                            onDrop={(e) => handleImageDrop(e, section.id, image.id)}
                            className="group relative aspect-square rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all cursor-move"
                          >
                            <img
                              src={image.image_url}
                              alt={image.caption || "Vision board image"}
                              className="w-full h-full object-cover transition-transform group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                              <div className="absolute bottom-0 left-0 right-0 p-4 text-white space-y-1">
                                {image.caption && (
                                  <p className="font-semibold text-sm line-clamp-1">{image.caption}</p>
                                )}
                                {image.description && (
                                  <p className="text-xs opacity-90 line-clamp-2">{image.description}</p>
                                )}
                                <div className="flex items-center gap-1 mt-2">
                                  <Badge variant="secondary" className="text-xs">
                                    {image.image_source}
                                  </Badge>
                                </div>
                              </div>
                              <div className="absolute top-2 right-2 flex gap-2">
                                <button
                                  onClick={() => {
                                    setFullscreenImage(image);
                                    setShowFullscreenImage(true);
                                  }}
                                  className="p-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
                                >
                                  <Maximize2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleEditImage(image)}
                                  className="p-2 rounded-full bg-green-600 hover:bg-green-700 text-white shadow-lg"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteImage(image.id)}
                                  className="p-2 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-lg"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {user && (
        <button
          onClick={() => setShowSectionDialog(true)}
          className="fixed bottom-20 right-6 lg:bottom-8 lg:right-8 z-40 w-16 h-16 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary text-white shadow-2xl hover:shadow-3xl hover:scale-110 transition-all duration-300 flex items-center justify-center group"
          aria-label="Add new section"
        >
          <Plus className="w-8 h-8 group-hover:rotate-90 transition-transform duration-300" />
        </button>
      )}

      <Dialog open={showSectionDialog} onOpenChange={setShowSectionDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Section</DialogTitle>
            <DialogDescription>
              Create a new section for your vision board. You can write a custom title or choose from our suggestions.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="section-title">Section Title</Label>
              <Input
                id="section-title"
                placeholder="Enter custom title..."
                value={sectionTitle}
                onChange={(e) => setSectionTitle(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Or choose a category</Label>
              <div className="grid grid-cols-2 gap-2">
                {PREDEFINED_CATEGORIES.map((category) => (
                  <button
                    key={category}
                    onClick={() => {
                      setSelectedCategory(category);
                      setSectionTitle(category);
                    }}
                    className={`p-3 rounded-lg border-2 transition-all text-sm font-medium ${
                      selectedCategory === category
                        ? "border-brand-primary bg-brand-primary/10 text-brand-primary"
                        : "border-border hover:border-brand-primary/50"
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowSectionDialog(false);
                  setSectionTitle("");
                  setSelectedCategory("");
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateSection}
                disabled={!sectionTitle.trim() || isCreatingSection}
                className="flex-1 bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white"
              >
                {isCreatingSection ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Create Section
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Image to Section</DialogTitle>
            <DialogDescription>
              Choose how you want to add an image to your vision board
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {!selectedImageUrl ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    onClick={() => setShowCamera(true)}
                    variant="outline"
                    className="h-24 flex-col gap-2 border-2 hover:border-brand-primary hover:bg-brand-primary/5"
                  >
                    <Camera className="w-8 h-8 text-brand-primary" />
                    <span className="font-medium">Take Photo</span>
                  </Button>
                  <Button
                    onClick={handleDeviceUpload}
                    variant="outline"
                    className="h-24 flex-col gap-2 border-2 hover:border-brand-primary hover:bg-brand-primary/5"
                    disabled={isUploadingImage}
                  >
                    {isUploadingImage ? (
                      <Loader2 className="w-8 h-8 text-brand-primary animate-spin" />
                    ) : (
                      <Upload className="w-8 h-8 text-brand-primary" />
                    )}
                    <span className="font-medium">Upload from Device</span>
                  </Button>
                </div>

                <div className="space-y-3">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Search for images (e.g., 'beach sunset', 'luxury car')"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSearchImages("unsplash")}
                    />
                    <Button
                      onClick={() => handleSearchImages("unsplash")}
                      disabled={isSearching || !searchQuery.trim()}
                      className="gap-2 bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white"
                    >
                      {isSearching ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ImageIcon className="w-4 h-4" />
                      )}
                      Search
                    </Button>
                  </div>

                  {searchResults.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 max-h-96 overflow-y-auto p-2 border rounded-lg">
                      {searchResults.map((result) => (
                        <button
                          key={result.id}
                          onClick={() => handleSelectSearchResult(result.url)}
                          className="relative aspect-square rounded-lg overflow-hidden border-2 border-transparent hover:border-brand-primary transition-all group"
                        >
                          <img
                            src={result.thumbnail}
                            alt="Search result"
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                          />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Check className="w-8 h-8 text-white" />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="space-y-4">
                  <div className="relative aspect-video rounded-lg overflow-hidden border-2 border-border">
                    <img
                      src={selectedImageUrl}
                      alt="Selected"
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={() => {
                        setSelectedImageUrl("");
                        setSearchResults([]);
                      }}
                      className="absolute top-2 right-2 p-2 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-lg"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="image-caption">Caption (Optional)</Label>
                      <Input
                        id="image-caption"
                        placeholder="Add a short caption..."
                        value={imageCaption}
                        onChange={(e) => setImageCaption(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="image-description">Description (Optional)</Label>
                      <Textarea
                        id="image-description"
                        placeholder="Describe what this image represents for your vision..."
                        value={imageDescription}
                        onChange={(e) => setImageDescription(e.target.value)}
                        rows={3}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedImageUrl("");
                      setImageCaption("");
                      setImageDescription("");
                      setSearchResults([]);
                    }}
                    className="flex-1"
                  >
                    Change Image
                  </Button>
                  <Button
                    onClick={handleSaveImage}
                    disabled={isUploadingImage}
                    className="flex-1 bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white"
                  >
                    {isUploadingImage ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        Add to Vision Board
                      </>
                    )}
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditImageDialog} onOpenChange={setShowEditImageDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Image Details</DialogTitle>
            <DialogDescription>
              Update the caption and description for this image
            </DialogDescription>
          </DialogHeader>

          {editingImage && (
            <div className="space-y-4">
              <div className="relative aspect-video rounded-lg overflow-hidden border-2 border-border">
                <img
                  src={editingImage.image_url}
                  alt="Editing"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="edit-caption">Caption</Label>
                  <Input
                    id="edit-caption"
                    placeholder="Add a caption..."
                    value={editCaption}
                    onChange={(e) => setEditCaption(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-description">Description</Label>
                  <Textarea
                    id="edit-description"
                    placeholder="Add a description..."
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowEditImageDialog(false);
                    setEditingImage(null);
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveImageEdit}
                  className="flex-1 bg-gradient-to-r from-brand-primary to-brand-secondary hover:opacity-90 text-white"
                >
                  <Check className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showFullscreenImage} onOpenChange={setShowFullscreenImage}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>
              {fullscreenImage?.caption || "Vision Board Image"}
            </DialogTitle>
            {fullscreenImage?.description && (
              <DialogDescription>
                {fullscreenImage.description}
              </DialogDescription>
            )}
          </DialogHeader>

          {fullscreenImage && (
            <div className="relative">
              <img
                src={fullscreenImage.image_url}
                alt={fullscreenImage.caption || "Vision board image"}
                className="w-full h-auto rounded-lg"
              />
              <Badge className="absolute top-2 right-2 bg-brand-primary text-white">
                {fullscreenImage.image_source}
              </Badge>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {showCamera && (
        <CameraCapture
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
          facingMode="environment"
          quality="high"
        />
      )}
    </AppLayout>
  );
}