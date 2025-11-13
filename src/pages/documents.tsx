
    import { useState, useEffect } from "react";
    import { AppLayout } from "@/components/AppLayout";
    import { DocumentUploadInput } from "@/components/DocumentUploadInput";
    import { documentService, DocumentReference } from "@/services/documentService";
    import { useToast } from "@/hooks/use-toast";
    import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
    import { Button } from "@/components/ui/button";
    import { FileText, Trash2, Download, MoreVertical } from "lucide-react";
    import { Skeleton } from "@/components/ui/skeleton";
    import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
    import { format } from "date-fns";

    function DocumentItem({ doc, onDelete, onDownload }: { doc: DocumentReference, onDelete: (id: string) => void, onDownload: (doc: DocumentReference) => void }) {
      return (
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-4">
            <FileText className="h-6 w-6 text-muted-foreground" />
            <div className="flex-1">
              <p className="font-semibold text-sm truncate">{doc.file_name}</p>
              <p className="text-xs text-muted-foreground">
                Uploaded on {format(new Date(doc.created_at), "MMM d, yyyy")}
              </p>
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
      const [isLoading, setIsLoading] = useState(true);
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
    
      return (
        <AppLayout>
          <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8 max-w-4xl">
            <div className="space-y-8">
              <header>
                <h1 className="text-3xl font-bold tracking-tight text-foreground">My Documents</h1>
                <p className="mt-2 text-muted-foreground">
                  Upload and manage your reference documents for the 6 pillar program.
                </p>
              </header>
    
              <Card>
                <CardHeader>
                  <CardTitle>Upload New Document</CardTitle>
                </CardHeader>
                <CardContent>
                  <DocumentUploadInput 
                    onUploadComplete={handleUploadComplete}
                  />
                </CardContent>
              </Card>
    
              <Card>
                <CardHeader>
                  <CardTitle>Uploaded Documents</CardTitle>
                  <CardDescription>
                    Here are the documents you've uploaded.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  {isLoading ? (
                    <div className="space-y-4 p-4">
                      <Skeleton className="h-12 w-full" />
                      <Skeleton className="h-12 w-full" />
                      <Skeleton className="h-12 w-full" />
                    </div>
                  ) : documents.length > 0 ? (
                    <div>
                      {documents.map(doc => (
                        <DocumentItem key={doc.id} doc={doc} onDelete={handleDelete} onDownload={handleDownload} />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                        <FileText className="mx-auto h-12 w-12 text-gray-400" />
                        <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No documents uploaded</h3>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Get started by uploading a document above.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </AppLayout>
      );
    }
  