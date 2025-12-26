import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Package,
  Filter,
  MoreVertical,
  Eye,
  X,
  ImageIcon,
  Upload,
  Loader2,
  GitCompare,
  Sparkles,
  Check,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Product, InsertProduct, Category } from "@shared/schema";

// Product Comparison Component
function ProductComparison({
  products,
  onClose,
  onGetRecommendations,
}: {
  products: Product[];
  onClose: () => void;
  onGetRecommendations: (productIds: number[], context: string) => void;
}) {
  const [context, setContext] = useState("");
  
  // Get all unique specification keys across all products
  const allSpecKeys = Array.from(
    new Set(products.flatMap((p) => Object.keys(p.specifications || {})))
  ).sort();

  return (
    <div className="space-y-6">
      <Tabs defaultValue="comparison">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="comparison" data-testid="tab-comparison">
            <GitCompare className="h-4 w-4 mr-2" />
            Comparison
          </TabsTrigger>
          <TabsTrigger value="recommendations" data-testid="tab-recommendations">
            <Sparkles className="h-4 w-4 mr-2" />
            AI Recommendations
          </TabsTrigger>
        </TabsList>

        <TabsContent value="comparison" className="space-y-4">
          <ScrollArea className="w-full">
            <div className="min-w-[600px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-40 sticky left-0 bg-background z-10">Specification</TableHead>
                    {products.map((p) => (
                      <TableHead key={p.id} className="min-w-[180px] text-center">
                        <div className="flex flex-col items-center gap-1">
                          {p.imageUrl ? (
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              className="w-12 h-12 object-cover rounded-md"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-muted rounded-md flex items-center justify-center">
                              <Package className="h-6 w-6 text-muted-foreground" />
                            </div>
                          )}
                          <span className="text-sm font-medium">{p.name}</span>
                        </div>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium sticky left-0 bg-background">Category</TableCell>
                    {products.map((p) => (
                      <TableCell key={p.id} className="text-center">
                        <Badge variant="outline">{p.category}</Badge>
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium sticky left-0 bg-background">Price</TableCell>
                    {products.map((p) => (
                      <TableCell key={p.id} className="text-center font-semibold">
                        PKR {parseFloat(p.price).toLocaleString()}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium sticky left-0 bg-background">Stock</TableCell>
                    {products.map((p) => (
                      <TableCell key={p.id} className="text-center">
                        <span className={p.stock === 0 ? "text-status-busy" : p.stock < 10 ? "text-status-away" : ""}>
                          {p.stock} units
                        </span>
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium sticky left-0 bg-background">Status</TableCell>
                    {products.map((p) => (
                      <TableCell key={p.id} className="text-center">
                        <Badge variant={p.isActive ? "default" : "secondary"}>
                          {p.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                    ))}
                  </TableRow>
                  {allSpecKeys.map((specKey) => (
                    <TableRow key={specKey}>
                      <TableCell className="font-medium sticky left-0 bg-background capitalize">
                        {specKey.replace(/_/g, " ")}
                      </TableCell>
                      {products.map((p) => (
                        <TableCell key={p.id} className="text-center">
                          {(p.specifications as Record<string, string>)?.[specKey] || "—"}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="recommendations" className="space-y-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Customer Context (Optional)</Label>
              <Textarea
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Describe the customer's needs, budget, or preferences. E.g., 'Customer wants gaming performance under 200,000 PKR' or 'Looking for reliable storage for business use'"
                className="min-h-[100px]"
                data-testid="input-recommendation-context"
              />
            </div>
            <Button
              onClick={() => onGetRecommendations(products.map((p) => p.id), context)}
              className="w-full"
              data-testid="button-get-recommendations"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Get AI Upgrade Recommendations
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} data-testid="button-close-comparison">
          Close
        </Button>
      </DialogFooter>
    </div>
  );
}

// AI Recommendations Display Component
function RecommendationsDisplay({
  recommendations,
  allProducts,
  isLoading,
  onClose,
}: {
  recommendations: {
    summary: string;
    recommendations: Array<{
      productId: number;
      productName: string;
      upgradeType: string;
      benefits: string[];
      tradeOffs: string[];
      confidence: number;
      reasoning: string;
    }>;
  } | null;
  allProducts: Product[];
  isLoading: boolean;
  onClose: () => void;
}) {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mb-4" />
        <p className="text-muted-foreground">Analyzing products and generating recommendations...</p>
      </div>
    );
  }

  if (!recommendations) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="p-4 bg-muted/50 rounded-lg">
        <p className="text-sm">{recommendations.summary}</p>
      </div>

      <div className="space-y-4">
        {recommendations.recommendations.map((rec, index) => {
          const product = allProducts.find((p) => p.id === rec.productId);
          return (
            <Card key={index} data-testid={`card-recommendation-${index}`}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {product?.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={rec.productName}
                        className="w-12 h-12 object-cover rounded-md"
                      />
                    ) : (
                      <div className="w-12 h-12 bg-muted rounded-md flex items-center justify-center">
                        <Package className="h-6 w-6 text-muted-foreground" />
                      </div>
                    )}
                    <div>
                      <CardTitle className="text-base">{rec.productName}</CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline">{rec.upgradeType}</Badge>
                        <Badge variant="secondary" className="text-xs">
                          {Math.round(rec.confidence * 100)}% match
                        </Badge>
                      </div>
                    </div>
                  </div>
                  {product && (
                    <div className="text-right">
                      <p className="font-semibold">PKR {parseFloat(product.price).toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">{product.stock} in stock</p>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">{rec.reasoning}</p>
                
                {rec.benefits.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Benefits</p>
                    <div className="flex flex-wrap gap-1">
                      {rec.benefits.map((benefit, i) => (
                        <Badge key={i} variant="default" className="text-xs">
                          <TrendingUp className="h-3 w-3 mr-1" />
                          {benefit}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {rec.tradeOffs.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Trade-offs</p>
                    <div className="flex flex-wrap gap-1">
                      {rec.tradeOffs.map((tradeOff, i) => (
                        <Badge key={i} variant="outline" className="text-xs">
                          {tradeOff}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} data-testid="button-close-recommendations">
          Close
        </Button>
      </DialogFooter>
    </div>
  );
}

function ProductForm({
  product,
  onSubmit,
  onClose,
  isLoading,
  categories,
}: {
  product?: Product;
  onSubmit: (data: InsertProduct) => void;
  onClose: () => void;
  isLoading: boolean;
  categories: Category[];
}) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState<InsertProduct>({
    name: product?.name ?? "",
    category: product?.category ?? "",
    price: product?.price ?? "0",
    description: product?.description ?? "",
    imageUrl: product?.imageUrl ?? "",
    stock: product?.stock ?? 0,
    specifications: product?.specifications ?? {},
    tags: product?.tags ?? [],
    isActive: product?.isActive ?? true,
  });

  const [newSpec, setNewSpec] = useState({ key: "", value: "" });
  const [newTag, setNewTag] = useState("");

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({ variant: "destructive", title: "Please select an image file" });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast({ variant: "destructive", title: "Image must be less than 10MB" });
      return;
    }

    setIsUploading(true);
    const uploadData = new FormData();
    uploadData.append("image", file);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: uploadData,
      });
      const result = await response.json();
      if (result.success) {
        setFormData({ ...formData, imageUrl: result.url });
        toast({ title: "Image uploaded successfully" });
      } else {
        toast({ variant: "destructive", title: result.error || "Upload failed" });
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Failed to upload image" });
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddSpec = () => {
    if (newSpec.key && newSpec.value) {
      setFormData({
        ...formData,
        specifications: {
          ...formData.specifications,
          [newSpec.key]: newSpec.value,
        },
      });
      setNewSpec({ key: "", value: "" });
    }
  };

  const handleRemoveSpec = (key: string) => {
    const specs = { ...formData.specifications };
    delete specs[key];
    setFormData({ ...formData, specifications: specs });
  };

  const handleAddTag = () => {
    if (newTag && !formData.tags?.includes(newTag)) {
      setFormData({
        ...formData,
        tags: [...(formData.tags ?? []), newTag],
      });
      setNewTag("");
    }
  };

  const handleRemoveTag = (tag: string) => {
    setFormData({
      ...formData,
      tags: formData.tags?.filter((t) => t !== tag) ?? [],
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Product Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., RTX 4090 Gaming PC"
              required
              data-testid="input-product-name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category *</Label>
            <Select
              value={formData.category}
              onValueChange={(value) => setFormData({ ...formData, category: value })}
            >
              <SelectTrigger id="category" data-testid="select-category">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {categories.length > 0 ? (
                  categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.name}>
                      {cat.name}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="uncategorized" disabled>
                    No categories - create one first
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Price (PKR) *</Label>
              <Input
                id="price"
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="0"
                required
                min="0"
                step="0.01"
                data-testid="input-price"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="stock">Stock *</Label>
              <Input
                id="stock"
                type="number"
                value={formData.stock}
                onChange={(e) =>
                  setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })
                }
                placeholder="0"
                required
                min="0"
                data-testid="input-stock"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="imageUrl">Product Image</Label>
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input
                  id="imageUrl"
                  value={formData.imageUrl ?? ""}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  placeholder="Enter URL or upload image"
                  data-testid="input-image-url"
                />
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  accept="image/*"
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  data-testid="button-upload-image"
                >
                  {isUploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {formData.imageUrl && (
                <div className="relative w-full h-24 border border-border rounded-md overflow-hidden bg-muted">
                  <img
                    src={formData.imageUrl}
                    alt="Product preview"
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description ?? ""}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Product description..."
              rows={4}
              data-testid="input-description"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Specifications</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Key"
                value={newSpec.key}
                onChange={(e) => setNewSpec({ ...newSpec, key: e.target.value })}
                data-testid="input-spec-key"
              />
              <Input
                placeholder="Value"
                value={newSpec.value}
                onChange={(e) => setNewSpec({ ...newSpec, value: e.target.value })}
                data-testid="input-spec-value"
              />
              <Button type="button" variant="outline" size="icon" onClick={handleAddSpec}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <ScrollArea className="h-32 border border-border rounded-md p-2">
              {Object.entries(formData.specifications ?? {}).map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-center justify-between py-1.5 border-b border-border last:border-0"
                >
                  <span className="text-sm">
                    <span className="font-medium">{key}:</span> {value}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => handleRemoveSpec(key)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
              {Object.keys(formData.specifications ?? {}).length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No specifications added
                </p>
              )}
            </ScrollArea>
          </div>

          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Add tag"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTag())}
                data-testid="input-tag"
              />
              <Button type="button" variant="outline" size="icon" onClick={handleAddTag}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 min-h-[60px] p-2 border border-border rounded-md">
              {formData.tags?.map((tag) => (
                <Badge key={tag} variant="secondary" className="gap-1">
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="ml-1 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              {(!formData.tags || formData.tags.length === 0) && (
                <span className="text-sm text-muted-foreground">No tags added</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="h-4 w-4 rounded border-input"
              data-testid="checkbox-active"
            />
            <Label htmlFor="isActive">Product is active</Label>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading} data-testid="button-save-product">
          {isLoading ? "Saving..." : product ? "Update Product" : "Add Product"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ProductDetails({ product, onClose }: { product: Product; onClose: () => void }) {
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-6">
        <div className="w-32 h-32 bg-muted rounded-md flex items-center justify-center overflow-hidden">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="h-12 w-12 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1">
          <h3 className="text-xl font-semibold">{product.name}</h3>
          <div className="flex items-center gap-2 mt-2">
            <Badge>{product.category}</Badge>
            <Badge variant={product.isActive ? "default" : "secondary"}>
              {product.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
          <p className="text-2xl font-bold text-primary mt-3">
            PKR {parseFloat(product.price).toLocaleString()}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Stock: {product.stock} units
          </p>
        </div>
      </div>

      {product.description && (
        <div>
          <h4 className="font-medium mb-2">Description</h4>
          <p className="text-sm text-muted-foreground">{product.description}</p>
        </div>
      )}

      {product.specifications && Object.keys(product.specifications).length > 0 && (
        <div>
          <h4 className="font-medium mb-2">Specifications</h4>
          <div className="grid gap-2">
            {Object.entries(product.specifications).map(([key, value]) => (
              <div key={key} className="flex justify-between text-sm py-1 border-b border-border">
                <span className="text-muted-foreground">{key}</span>
                <span className="font-medium">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {product.tags && product.tags.length > 0 && (
        <div>
          <h4 className="font-medium mb-2">Tags</h4>
          <div className="flex flex-wrap gap-2">
            {product.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      </DialogFooter>
    </div>
  );
}

export default function ProductsPage() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | undefined>();
  
  // Compare mode state
  const [compareMode, setCompareMode] = useState(false);
  const [selectedForCompare, setSelectedForCompare] = useState<Set<number>>(new Set());
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isRecommendationsOpen, setIsRecommendationsOpen] = useState(false);
  const [recommendations, setRecommendations] = useState<{
    summary: string;
    recommendations: Array<{
      productId: number;
      productName: string;
      upgradeType: string;
      benefits: string[];
      tradeOffs: string[];
      confidence: number;
      reasoning: string;
    }>;
  } | null>(null);

  const { data: products, isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Combine user categories with unique categories from existing products
  const allCategories = (() => {
    const categoryNames = new Set<string>();
    // Add categories from user's category list
    categories.forEach(cat => categoryNames.add(cat.name));
    // Add categories from existing products (for legacy/sample products)
    products?.forEach(product => {
      if (product.category) categoryNames.add(product.category);
    });
    return Array.from(categoryNames).sort();
  })();

  const createMutation = useMutation({
    mutationFn: async (data: InsertProduct) => {
      return apiRequest("POST", "/api/products", data);
    },
    onSuccess: () => {
      toast({ title: "Product Created", description: "Product has been added successfully." });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setIsFormOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create product.",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: InsertProduct }) => {
      return apiRequest("PATCH", `/api/products/${id}`, data);
    },
    onSuccess: () => {
      toast({ title: "Product Updated", description: "Product has been updated successfully." });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setIsFormOpen(false);
      setSelectedProduct(undefined);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update product.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/products/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Product Deleted", description: "Product has been deleted successfully." });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setIsDeleteOpen(false);
      setSelectedProduct(undefined);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete product.",
        variant: "destructive",
      });
    },
  });

  const recommendationMutation = useMutation({
    mutationFn: async (data: { productIds: number[]; context: string }): Promise<{
      summary: string;
      recommendations: Array<{
        productId: number;
        productName: string;
        upgradeType: string;
        benefits: string[];
        tradeOffs: string[];
        confidence: number;
        reasoning: string;
      }>;
    }> => {
      const response = await apiRequest("POST", "/api/products/recommendations", data);
      return response.json();
    },
    onSuccess: (data) => {
      setRecommendations(data);
      setIsCompareOpen(false);
      setIsRecommendationsOpen(true);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to get recommendations.",
        variant: "destructive",
      });
    },
  });

  const toggleProductSelection = (productId: number) => {
    setSelectedForCompare((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        if (next.size >= 5) {
          toast({
            title: "Maximum reached",
            description: "You can compare up to 5 products at a time.",
            variant: "destructive",
          });
          return prev;
        }
        next.add(productId);
      }
      return next;
    });
  };

  const handleGetRecommendations = (productIds: number[], context: string) => {
    recommendationMutation.mutate({ productIds, context });
  };

  const selectedProducts = products?.filter((p) => selectedForCompare.has(p.id)) || [];

  const filteredProducts = products?.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "all" || product.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const handleFormSubmit = (data: InsertProduct) => {
    if (selectedProduct) {
      updateMutation.mutate({ id: selectedProduct.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const openEditForm = (product: Product) => {
    setSelectedProduct(product);
    setIsFormOpen(true);
  };

  const openDetails = (product: Product) => {
    setSelectedProduct(product);
    setIsDetailsOpen(true);
  };

  const openDeleteDialog = (product: Product) => {
    setSelectedProduct(product);
    setIsDeleteOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Products</h1>
          <p className="text-muted-foreground">
            Manage your product catalog for the WhatsApp bot
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={compareMode ? "default" : "outline"}
            onClick={() => {
              setCompareMode(!compareMode);
              if (compareMode) {
                setSelectedForCompare(new Set());
              }
            }}
            data-testid="button-toggle-compare"
          >
            <GitCompare className="h-4 w-4 mr-2" />
            {compareMode ? "Exit Compare" : "Compare Products"}
          </Button>
          <Button onClick={() => (setSelectedProduct(undefined), setIsFormOpen(true))} data-testid="button-add-product">
            <Plus className="h-4 w-4 mr-2" />
            Add Product
          </Button>
        </div>
      </div>

      {compareMode && selectedForCompare.size > 0 && (
        <Card className="bg-muted/50">
          <CardContent className="py-3">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4" />
                <span className="text-sm font-medium">
                  {selectedForCompare.size} product{selectedForCompare.size > 1 ? "s" : ""} selected
                </span>
                <span className="text-xs text-muted-foreground">(max 5)</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedForCompare(new Set())}
                  data-testid="button-clear-selection"
                >
                  <X className="h-4 w-4 mr-1" />
                  Clear
                </Button>
                <Button
                  size="sm"
                  disabled={selectedForCompare.size < 2}
                  onClick={() => setIsCompareOpen(true)}
                  data-testid="button-open-comparison"
                >
                  <GitCompare className="h-4 w-4 mr-2" />
                  Compare ({selectedForCompare.size})
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-products"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-[200px]" data-testid="select-filter-category">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {allCategories.map((catName) => (
                  <SelectItem key={catName} value={catName}>
                    {catName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-12 w-12 rounded-md" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </div>
          ) : filteredProducts && filteredProducts.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    {compareMode && <TableHead className="w-12"></TableHead>}
                    <TableHead className="w-16"></TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-16"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.map((product) => (
                    <TableRow 
                      key={product.id} 
                      data-testid={`row-product-${product.id}`}
                      className={compareMode && selectedForCompare.has(product.id) ? "bg-muted/50" : ""}
                    >
                      {compareMode && (
                        <TableCell>
                          <Checkbox
                            checked={selectedForCompare.has(product.id)}
                            onCheckedChange={() => toggleProductSelection(product.id)}
                            data-testid={`checkbox-compare-${product.id}`}
                          />
                        </TableCell>
                      )}
                      <TableCell>
                        <div className="w-10 h-10 bg-muted rounded-md flex items-center justify-center overflow-hidden">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="h-5 w-5 text-muted-foreground" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">{product.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{product.category}</Badge>
                      </TableCell>
                      <TableCell>PKR {parseFloat(product.price).toLocaleString()}</TableCell>
                      <TableCell>
                        <span
                          className={
                            product.stock === 0
                              ? "text-status-busy"
                              : product.stock < 10
                              ? "text-status-away"
                              : ""
                          }
                        >
                          {product.stock}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={product.isActive ? "default" : "secondary"}>
                          {product.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" data-testid={`button-product-menu-${product.id}`}>
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openDetails(product)}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openEditForm(product)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => openDeleteDialog(product)}
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Package className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground">No products found</p>
              <p className="text-xs text-muted-foreground mt-1">
                {searchQuery || categoryFilter !== "all"
                  ? "Try adjusting your search or filters"
                  : "Add your first product to get started"}
              </p>
              {!searchQuery && categoryFilter === "all" && (
                <Button
                  onClick={() => (setSelectedProduct(undefined), setIsFormOpen(true))}
                  className="mt-4"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Product
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedProduct ? "Edit Product" : "Add New Product"}</DialogTitle>
            <DialogDescription>
              {selectedProduct
                ? "Update the product information below"
                : "Fill in the product details to add it to your catalog"}
            </DialogDescription>
          </DialogHeader>
          <ProductForm
            product={selectedProduct}
            onSubmit={handleFormSubmit}
            onClose={() => setIsFormOpen(false)}
            isLoading={createMutation.isPending || updateMutation.isPending}
            categories={categories}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Product Details</DialogTitle>
          </DialogHeader>
          {selectedProduct && (
            <ProductDetails
              product={selectedProduct}
              onClose={() => setIsDetailsOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedProduct?.name}"? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => selectedProduct && deleteMutation.mutate(selectedProduct.id)}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isCompareOpen} onOpenChange={setIsCompareOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Compare Products</DialogTitle>
            <DialogDescription>
              Compare specifications and get AI-powered upgrade recommendations
            </DialogDescription>
          </DialogHeader>
          <ProductComparison
            products={selectedProducts}
            onClose={() => setIsCompareOpen(false)}
            onGetRecommendations={handleGetRecommendations}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={isRecommendationsOpen} onOpenChange={setIsRecommendationsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                AI Upgrade Recommendations
              </div>
            </DialogTitle>
            <DialogDescription>
              Personalized product recommendations based on your selection
            </DialogDescription>
          </DialogHeader>
          <RecommendationsDisplay
            recommendations={recommendations}
            allProducts={products || []}
            isLoading={recommendationMutation.isPending}
            onClose={() => setIsRecommendationsOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
