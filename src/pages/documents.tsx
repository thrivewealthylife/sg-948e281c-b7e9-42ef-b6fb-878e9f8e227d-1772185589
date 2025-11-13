import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { DocumentUploadInput } from "@/components/DocumentUploadInput";
import { documentService, DocumentReference } from "@/services/documentService";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Trash2, Download, MoreVertical, Folder, FolderOpen, Search, X, ArrowUpDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const PRACTICE_FOLDERS = [
  { id: "six-pillars", label: "🏛️ 6 Pillars", icon: "columns" },
  { id: "meditation", label: "🧘 Meditation Resources", icon: "meditation" },
  { id: "affirmations", label: "✨ Affirmations", icon: "sparkles" },
  { id: "gratitude", label: "🙏 Gratitude Journals", icon: "heart" },
  { id: "goals", label: "🎯 Goal Setting", icon: "target" },
  { id: "journaling", label: "📖 Journaling", icon: "book" },
  { id: "mindfulness", label: "🌸 Mindfulness", icon: "flower" },
  { id: "learning", label: "📚 Learning Materials", icon: "library" },
  { id: "templates", label: "📋 Templates", icon: "clipboard" },
  { id: "personal", label: "📝 Personal", icon: "user" }
];

function DocumentItem({ doc, onDelete, onDownload }: { doc: DocumentReference, onDelete: (id: string) => void, onDownload: (doc: DocumentReference) => void }) {
  return (
    <div className="flex items-center justify-between p-4 border-b hover:bg-muted/50 transition-colors">
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{doc.title || doc.file_name}</p>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-xs text-muted-foreground">
              {format(new Date(doc.created_at), "MMM d, yyyy")}
            </p>
            {doc.file_type && (
              <Badge variant="outline" className="text-xs">
                {doc.file_type.split("/").pop()?.toUpperCase()}
              </Badge>
            )}
          </div>
        </div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onDownload(doc)} disabled={!doc.storage_path}>
            <Download className="mr-2 h-4 w-4" />
            <span>Download</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onDelete(doc.id)} className="text-destructive">
            <Trash2 className="mr-2 h-4 w-4" />
            <span>Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentReference[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"name-asc" | "name-desc" | "date-desc" | "date-asc">("date-desc");
  const { toast } = useToast();

  const fetchDocuments = async () => {
    try {
      setIsLoading(true);
      const docs = await documentService.getDocuments();
      setDocuments(docs);
    } catch (error) {
      toast({
        title: "Error fetching documents",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleUploadComplete = () => {
    toast({
      title: "Upload Successful",
      description: "Your document has been uploaded and will appear shortly.",
    });
    setTimeout(fetchDocuments, 1000);
  };
  
  const handleDelete = async (docId: string) => {
    if (!confirm("Are you sure you want to delete this document? This action cannot be undone.")) return;
    try {
      await documentService.deleteDocument(docId);
      setDocuments(documents.filter(doc => doc.id !== docId));
      toast({
        title: "Document Deleted",
        description: "The document has been successfully deleted.",
      });
    } catch (error) {
      toast({
        title: "Error Deleting Document",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
        variant: "destructive",
      });
    }
  };

  const handleDownload = async (doc: DocumentReference) => {
    if (!doc.storage_path) {
        toast({ title: "Download not available for this document.", variant: "destructive" });
        return;
    }
    try {
        const blob = await documentService.downloadDocument(doc.storage_path);
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = doc.file_name;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
    } catch (error) {
        toast({
            title: "Download Failed",
            description: error instanceof Error ? error.message : "Could not download the file.",
            variant: "destructive",
        });
    }
  };

  const filteredDocuments = selectedFolder 
    ? documents.filter(doc => doc.folder?.toLowerCase() === selectedFolder.toLowerCase())
    : documents;

  // Apply search filter
  const searchedDocuments = searchQuery.trim()
    ? filteredDocuments.filter(doc => {
        const query = searchQuery.toLowerCase();
        return (
          doc.title?.toLowerCase().includes(query) ||
          doc.file_name?.toLowerCase().includes(query) ||
          doc.content?.toLowerCase().includes(query)
        );
      })
    : filteredDocuments;

  // Apply sorting
  const sortedDocuments = [...searchedDocuments].sort((a, b) => {
    switch (sortBy) {
      case "name-asc":
        return (a.title || a.file_name).localeCompare(b.title || b.file_name);
      case "name-desc":
        return (b.title || b.file_name).localeCompare(a.title || a.file_name);
      case "date-asc":
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      case "date-desc":
      default:
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
  });

  const getDocumentCount = (folderId: string) => {
    return documents.filter(doc => doc.folder?.toLowerCase() === folderId.toLowerCase()).length;
  };

  const handleClearSearch = () => {
    setSearchQuery("");
  };

  return (
    <AppLayout>
      <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="space-y-6">
          <header>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">My Documents</h1>
            <p className="mt-2 text-muted-foreground">
              Organize your wellness practice documents in folders for easy access.
            </p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Folder Sidebar */}
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Folders</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="space-y-1">
                    <button
                      onClick={() => setSelectedFolder(null)}
                      className={cn(
                        "w-full flex items-center justify-between px-4 py-3 text-left hover:bg-muted/50 transition-colors",
                        !selectedFolder && "bg-muted"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <FolderOpen className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">All Documents</span>
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {documents.length}
                      </Badge>
                    </button>
                    {PRACTICE_FOLDERS.map((folder) => {
                      const count = getDocumentCount(folder.id);
                      return (
                        <button
                          key={folder.id}
                          onClick={() => setSelectedFolder(folder.id)}
                          className={cn(
                            "w-full flex items-center justify-between px-4 py-3 text-left hover:bg-muted/50 transition-colors",
                            selectedFolder === folder.id && "bg-muted"
                          )}
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <Folder className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                            <span className="text-sm truncate">{folder.label}</span>
                          </div>
                          {count > 0 && (
                            <Badge variant="secondary" className="text-xs flex-shrink-0">
                              {count}
                            </Badge>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3 space-y-6">
              {/* Upload Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Upload New Document</CardTitle>
                  <CardDescription>
                    {selectedFolder 
                      ? `Upload to ${PRACTICE_FOLDERS.find(f => f.id === selectedFolder)?.label || "folder"}`
                      : "Select a folder from the sidebar to upload documents"
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <DocumentUploadInput 
                    folder={selectedFolder || "personal"}
                    onUploadComplete={handleUploadComplete}
                  />
                </CardContent>
              </Card>

              {/* Documents List */}
              <Card>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <CardTitle>
                        {selectedFolder 
                          ? PRACTICE_FOLDERS.find(f => f.id === selectedFolder)?.label || "Documents"
                          : "All Documents"
                        }
                      </CardTitle>
                      <CardDescription>
                        {sortedDocuments.length} {sortedDocuments.length === 1 ? "document" : "documents"}
                        {searchQuery && ` matching "${searchQuery}"`}
                      </CardDescription>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-2">
                      {/* Search Input */}
                      <div className="relative flex-1 sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="text"
                          placeholder="Search documents..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-9 pr-9"
                        />
                        {searchQuery && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                            onClick={handleClearSearch}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>

                      {/* Sort Dropdown */}
                      <Select value={sortBy} onValueChange={(value: typeof sortBy) => setSortBy(value)}>
                        <SelectTrigger className="w-full sm:w-[180px]">
                          <ArrowUpDown className="mr-2 h-4 w-4" />
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="date-desc">Newest First</SelectItem>
                          <SelectItem value="date-asc">Oldest First</SelectItem>
                          <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                          <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {isLoading ? (
                    <div className="space-y-4 p-4">
                      <Skeleton className="h-16 w-full" />
                      <Skeleton className="h-16 w-full" />
                      <Skeleton className="h-16 w-full" />
                    </div>
                  ) : sortedDocuments.length > 0 ? (
                    <div>
                      {sortedDocuments.map(doc => (
                        <DocumentItem key={doc.id} doc={doc} onDelete={handleDelete} onDownload={handleDownload} />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
                      <h3 className="mt-4 text-sm font-medium">
                        {searchQuery ? "No documents found" : "No documents"}
                      </h3>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {searchQuery 
                          ? `No documents match "${searchQuery}". Try a different search term.`
                          : selectedFolder 
                            ? "Upload your first document to this folder."
                            : "Get started by uploading a document above."
                        }
                      </p>
                      {searchQuery && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-4"
                          onClick={handleClearSearch}
                        >
                          Clear Search
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
