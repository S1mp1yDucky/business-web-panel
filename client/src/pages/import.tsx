import { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Upload,
  FileText,
  FileSpreadsheet,
  File,
  CheckCircle,
  AlertCircle,
  Clock,
  Download,
  Trash2,
  RefreshCw,
  ArrowRight,
  X,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ImportJob } from "@shared/schema";

const SUPPORTED_FORMATS = [
  { ext: "csv", name: "CSV", icon: FileSpreadsheet, mime: "text/csv", supported: true },
  { ext: "txt", name: "Text (CSV)", icon: FileText, mime: "text/plain", supported: true },
  { ext: "xlsx", name: "Excel", icon: FileSpreadsheet, mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", supported: false },
  { ext: "xls", name: "Excel (Legacy)", icon: FileSpreadsheet, mime: "application/vnd.ms-excel", supported: false },
];

const PRODUCT_FIELDS = [
  { key: "name", label: "Product Name", required: true },
  { key: "category", label: "Category", required: true },
  { key: "price", label: "Price", required: true },
  { key: "stock", label: "Stock", required: false },
  { key: "description", label: "Description", required: false },
  { key: "imageUrl", label: "Image URL", required: false },
];

interface PreviewData {
  headers: string[];
  rows: string[][];
  totalRows: number;
}

function FileDropzone({
  onFileSelect,
  isUploading,
}: {
  onFileSelect: (file: File) => void;
  isUploading: boolean;
}) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) onFileSelect(file);
    },
    [onFileSelect]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) onFileSelect(file);
    },
    [onFileSelect]
  );

  return (
    <div
      className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
        isDragging
          ? "border-primary bg-primary/5"
          : "border-border hover:border-primary/50"
      } ${isUploading ? "pointer-events-none opacity-50" : ""}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        type="file"
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        accept=".csv,.txt"
        onChange={handleFileInput}
        disabled={isUploading}
        data-testid="input-file-upload"
      />
      <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
      <p className="text-lg font-medium mb-2">
        {isDragging ? "Drop your file here" : "Drag and drop your file here"}
      </p>
      <p className="text-sm text-muted-foreground mb-4">
        or click to browse your computer
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {SUPPORTED_FORMATS.filter(f => f.supported).map((format) => (
          <Badge key={format.ext} variant="outline" className="text-xs">
            .{format.ext}
          </Badge>
        ))}
      </div>
      <p className="text-xs text-muted-foreground mt-3">
        Excel (.xlsx, .xls) support coming soon
      </p>
    </div>
  );
}

function FieldMappingDialog({
  isOpen,
  onClose,
  preview,
  onConfirm,
  isLoading,
}: {
  isOpen: boolean;
  onClose: () => void;
  preview: PreviewData | null;
  onConfirm: (mapping: Record<string, string>) => void;
  isLoading: boolean;
}) {
  const [mapping, setMapping] = useState<Record<string, string>>({});

  const handleConfirm = () => {
    onConfirm(mapping);
  };

  if (!preview) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Map Fields</DialogTitle>
          <DialogDescription>
            Map the columns from your file to product fields. Required fields are marked with *.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            {PRODUCT_FIELDS.map((field) => (
              <div key={field.key} className="space-y-2">
                <Label>
                  {field.label} {field.required && <span className="text-destructive">*</span>}
                </Label>
                <Select
                  value={mapping[field.key] || ""}
                  onValueChange={(value) =>
                    setMapping({ ...mapping, [field.key]: value })
                  }
                >
                  <SelectTrigger data-testid={`select-mapping-${field.key}`}>
                    <SelectValue placeholder="Select column" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">-- Skip --</SelectItem>
                    {preview.headers.map((header, index) => (
                      <SelectItem key={index} value={header}>
                        {header}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>

          <div>
            <h4 className="font-medium mb-3">Preview (First 5 rows)</h4>
            <div className="rounded-md border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {preview.headers.map((header, index) => (
                      <TableHead key={index} className="whitespace-nowrap">
                        {header}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.rows.slice(0, 5).map((row, rowIndex) => (
                    <TableRow key={rowIndex}>
                      {row.map((cell, cellIndex) => (
                        <TableCell key={cellIndex} className="max-w-[200px] truncate">
                          {cell}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Total rows: {preview.totalRows}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={isLoading} data-testid="button-confirm-import">
            {isLoading ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <ArrowRight className="h-4 w-4 mr-2" />
                Import {preview.totalRows} Products
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ImportJobCard({ job }: { job: ImportJob }) {
  const getStatusIcon = () => {
    switch (job.status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-status-online" />;
      case "failed":
        return <AlertCircle className="h-4 w-4 text-status-busy" />;
      case "processing":
        return <RefreshCw className="h-4 w-4 text-primary animate-spin" />;
      default:
        return <Clock className="h-4 w-4 text-status-away" />;
    }
  };

  const progress = job.totalRows
    ? ((job.processedRows ?? 0) / job.totalRows) * 100
    : 0;

  return (
    <div className="flex items-center gap-4 p-4 border border-border rounded-md" data-testid={`import-job-${job.id}`}>
      <div className="w-10 h-10 bg-muted rounded-md flex items-center justify-center">
        <FileSpreadsheet className="h-5 w-5 text-muted-foreground" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-medium truncate">{job.fileName}</p>
          <Badge variant="outline" className="text-xs">
            {job.fileType.toUpperCase()}
          </Badge>
        </div>
        {job.status === "processing" && (
          <div className="mt-2">
            <Progress value={progress} className="h-1.5" />
            <p className="text-xs text-muted-foreground mt-1">
              {job.processedRows ?? 0} / {job.totalRows} rows processed
            </p>
          </div>
        )}
        {job.status === "completed" && (
          <p className="text-xs text-muted-foreground mt-1">
            {job.processedRows ?? 0} products imported
            {(job.errorRows ?? 0) > 0 && (
              <span className="text-status-busy ml-1">
                ({job.errorRows} errors)
              </span>
            )}
          </p>
        )}
        {job.status === "failed" && (
          <p className="text-xs text-status-busy mt-1">Import failed</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        {getStatusIcon()}
        <span className="text-xs text-muted-foreground">
          {new Date(job.createdAt).toLocaleDateString()}
        </span>
      </div>
    </div>
  );
}

export default function ImportPage() {
  const { toast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [isMappingOpen, setIsMappingOpen] = useState(false);

  const { data: importJobs, isLoading: jobsLoading } = useQuery<ImportJob[]>({
    queryKey: ["/api/import/jobs"],
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/import/preview", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        throw new Error("Failed to preview file");
      }
      return response.json() as Promise<PreviewData>;
    },
    onSuccess: (data) => {
      setPreview(data);
      setIsMappingOpen(true);
    },
    onError: (error) => {
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to process file.",
        variant: "destructive",
      });
    },
  });

  const importMutation = useMutation({
    mutationFn: async (mapping: Record<string, string>) => {
      if (!selectedFile) throw new Error("No file selected");
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("mapping", JSON.stringify(mapping));
      const response = await fetch("/api/import/process", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        throw new Error("Failed to import products");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Import Started",
        description: "Products are being imported. Check the import history for progress.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/import/jobs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setIsMappingOpen(false);
      setSelectedFile(null);
      setPreview(null);
    },
    onError: (error) => {
      toast({
        title: "Import Failed",
        description: error.message || "Failed to import products.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    uploadMutation.mutate(file);
  };

  const handleConfirmImport = (mapping: Record<string, string>) => {
    importMutation.mutate(mapping);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-medium">Import Catalog</h1>
        <p className="text-muted-foreground">
          Import products from CSV, Excel, TXT, PDF, or Word files
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg font-medium">Upload File</CardTitle>
            <CardDescription>
              Select a file containing your product data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FileDropzone
              onFileSelect={handleFileSelect}
              isUploading={uploadMutation.isPending}
            />

            {selectedFile && (
              <div className="mt-4 flex items-center gap-3 p-3 bg-muted/50 rounded-md">
                <FileSpreadsheet className="h-5 w-5 text-primary" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{selectedFile.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(selectedFile.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => (setSelectedFile(null), setPreview(null))}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            <div className="mt-6">
              <h4 className="font-medium mb-3">Supported Formats</h4>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {SUPPORTED_FORMATS.map((format) => (
                  <div
                    key={format.ext}
                    className="flex items-center gap-3 p-3 border border-border rounded-md"
                  >
                    <format.icon className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{format.name}</p>
                      <p className="text-xs text-muted-foreground">.{format.ext}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium">Tips</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-medium text-primary">1</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Include column headers in the first row (Name, Price, Category, etc.)
              </p>
            </div>
            <div className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-medium text-primary">2</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Prices should be numeric without currency symbols
              </p>
            </div>
            <div className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-medium text-primary">3</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Stock values should be whole numbers
              </p>
            </div>
            <div className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-medium text-primary">4</span>
              </div>
              <p className="text-sm text-muted-foreground">
                You can map columns to fields after uploading
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-medium">Import History</CardTitle>
          <CardDescription>View past import jobs and their status</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[300px]">
            {jobsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-4 p-4 border border-border rounded-md">
                    <Skeleton className="h-10 w-10 rounded-md" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-4 w-16" />
                  </div>
                ))}
              </div>
            ) : importJobs && importJobs.length > 0 ? (
              <div className="space-y-3">
                {importJobs.map((job) => (
                  <ImportJobCard key={job.id} job={job} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Upload className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No imports yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Upload a file to start importing products
                </p>
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      <FieldMappingDialog
        isOpen={isMappingOpen}
        onClose={() => setIsMappingOpen(false)}
        preview={preview}
        onConfirm={handleConfirmImport}
        isLoading={importMutation.isPending}
      />
    </div>
  );
}
