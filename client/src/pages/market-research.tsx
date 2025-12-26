import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  TrendingUp,
  Search,
  Loader2,
  Target,
  DollarSign,
  BarChart3,
  Users,
  Globe,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Lightbulb,
  ExternalLink,
  Store,
  Package,
  ShoppingCart,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface ResearchResult {
  productName: string;
  marketOverview: string;
  trendAnalysis: string;
  targetAudience: string;
  pricingInsights: string;
  competitionAnalysis: string;
  recommendations: string[];
  opportunities: string[];
  risks: string[];
  suggestedPriceRange: { min: number; max: number };
  demandLevel: "High" | "Medium" | "Low";
  competitionLevel: "High" | "Medium" | "Low";
}

interface CompetitorProduct {
  title: string;
  price: number;
  originalPrice?: number;
  platform: string;
  seller: string;
  rating?: number;
  reviews?: number;
  link: string;
  inStock: boolean;
  features: string[];
}

interface CompetitorResult {
  searchQuery: string;
  totalResults: number;
  priceRange: { min: number; max: number; average: number };
  products: CompetitorProduct[];
  marketInsights: string;
  pricingStrategy: string;
}

const marketCategories = [
  "Electronics",
  "Computers & Accessories",
  "Mobile Phones",
  "Gaming",
  "Fashion",
  "Home & Kitchen",
  "Health & Beauty",
  "Sports & Outdoors",
  "Toys & Games",
  "Automotive",
  "Other",
];

const platforms = [
  { value: "all", label: "All Platforms" },
  { value: "daraz", label: "Daraz.pk" },
  { value: "olx", label: "OLX Pakistan" },
  { value: "telemart", label: "Telemart.pk" },
  { value: "czone", label: "Czone.pk" },
  { value: "mega", label: "Mega.pk" },
];

export default function MarketResearchPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("research");
  
  // Research state
  const [productQuery, setProductQuery] = useState("");
  const [marketCategory, setMarketCategory] = useState("");
  const [additionalContext, setAdditionalContext] = useState("");
  const [result, setResult] = useState<ResearchResult | null>(null);
  
  // Competitor sourcing state
  const [competitorQuery, setCompetitorQuery] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState("all");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [competitorResult, setCompetitorResult] = useState<CompetitorResult | null>(null);

  const researchMutation = useMutation({
    mutationFn: async (data: { product: string; category: string; context: string }) => {
      const response = await apiRequest("POST", "/api/market-research", data);
      return response.json();
    },
    onSuccess: (data) => {
      setResult(data);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Research Failed",
        description: error.message || "Failed to analyze market trends",
      });
    },
  });

  const competitorMutation = useMutation({
    mutationFn: async (data: { query: string; platform: string; priceMin?: number; priceMax?: number }) => {
      const response = await apiRequest("POST", "/api/competitor-sourcing", data);
      return response.json();
    },
    onSuccess: (data) => {
      setCompetitorResult(data);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Sourcing Failed",
        description: error.message || "Failed to fetch competitor listings",
      });
    },
  });

  const handleResearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productQuery.trim()) {
      toast({ variant: "destructive", title: "Please enter a product name or keyword" });
      return;
    }
    researchMutation.mutate({
      product: productQuery.trim(),
      category: marketCategory,
      context: additionalContext,
    });
  };

  const handleCompetitorSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!competitorQuery.trim()) {
      toast({ variant: "destructive", title: "Please enter a product to search" });
      return;
    }
    competitorMutation.mutate({
      query: competitorQuery.trim(),
      platform: selectedPlatform,
      priceMin: priceMin ? parseInt(priceMin) : undefined,
      priceMax: priceMax ? parseInt(priceMax) : undefined,
    });
  };

  const getDemandColor = (level: string) => {
    switch (level) {
      case "High":
        return "bg-status-online text-white";
      case "Medium":
        return "bg-amber-500 text-white";
      case "Low":
        return "bg-status-busy text-white";
      default:
        return "bg-muted";
    }
  };

  const getCompetitionColor = (level: string) => {
    switch (level) {
      case "High":
        return "bg-status-busy text-white";
      case "Medium":
        return "bg-amber-500 text-white";
      case "Low":
        return "bg-status-online text-white";
      default:
        return "bg-muted";
    }
  };

  const getPlatformColor = (platform: string) => {
    switch (platform.toLowerCase()) {
      case "daraz":
        return "bg-orange-500 text-white";
      case "olx":
        return "bg-green-600 text-white";
      case "telemart":
        return "bg-blue-600 text-white";
      case "czone":
        return "bg-purple-600 text-white";
      case "mega":
        return "bg-red-600 text-white";
      default:
        return "bg-muted";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Market Research</h1>
          <p className="text-muted-foreground">
            AI-powered product analysis and competitor sourcing
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="research" className="flex items-center gap-2" data-testid="tab-research">
            <TrendingUp className="h-4 w-4" />
            Market Research
          </TabsTrigger>
          <TabsTrigger value="sourcing" className="flex items-center gap-2" data-testid="tab-sourcing">
            <Store className="h-4 w-4" />
            Competitor Sourcing
          </TabsTrigger>
        </TabsList>

        <TabsContent value="research" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Search className="h-5 w-5" />
                  Research Query
                </CardTitle>
                <CardDescription>
                  Enter product details for market analysis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleResearch} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="product">Product Name / Keyword</Label>
                    <Input
                      id="product"
                      placeholder="e.g., RTX 4070 Graphics Card"
                      value={productQuery}
                      onChange={(e) => setProductQuery(e.target.value)}
                      data-testid="input-product-query"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category">Market Category</Label>
                    <Select value={marketCategory} onValueChange={setMarketCategory}>
                      <SelectTrigger id="category" data-testid="select-market-category">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {marketCategories.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="context">Additional Context (Optional)</Label>
                    <Textarea
                      id="context"
                      placeholder="Target market, specific features, price expectations..."
                      value={additionalContext}
                      onChange={(e) => setAdditionalContext(e.target.value)}
                      rows={3}
                      data-testid="input-context"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={researchMutation.isPending}
                    data-testid="button-analyze"
                  >
                    {researchMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Analyze Market
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="lg:col-span-2 space-y-6">
              {!result && !researchMutation.isPending && (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-16">
                    <TrendingUp className="h-16 w-16 text-muted-foreground/30 mb-6" />
                    <h3 className="text-xl font-medium mb-2">No Research Yet</h3>
                    <p className="text-muted-foreground text-center max-w-md mb-6">
                      Enter a product name or keyword to get AI-powered market insights,
                      pricing recommendations, and trend analysis.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-3 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        <span>Trend Analysis</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        <span>Pricing Insights</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        <span>Target Audience</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {researchMutation.isPending && (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-16">
                    <Loader2 className="h-12 w-12 text-primary animate-spin mb-6" />
                    <h3 className="text-xl font-medium mb-2">Analyzing Market...</h3>
                    <p className="text-muted-foreground text-center max-w-md">
                      Our AI is researching market trends, analyzing competition,
                      and generating pricing insights for your product.
                    </p>
                  </CardContent>
                </Card>
              )}

              {result && !researchMutation.isPending && (
                <ScrollArea className="h-[calc(100vh-350px)]">
                  <div className="space-y-6 pr-4">
                    <Card>
                      <CardHeader className="flex flex-row items-start justify-between gap-4">
                        <div>
                          <CardTitle className="text-xl">{result.productName}</CardTitle>
                          <CardDescription>Market Research Report</CardDescription>
                        </div>
                        <div className="flex gap-2">
                          <Badge className={getDemandColor(result.demandLevel)}>
                            Demand: {result.demandLevel}
                          </Badge>
                          <Badge className={getCompetitionColor(result.competitionLevel)}>
                            Competition: {result.competitionLevel}
                          </Badge>
                        </div>
                      </CardHeader>
                    </Card>

                    <div className="grid gap-4 md:grid-cols-2">
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Globe className="h-4 w-4 text-primary" />
                            Market Overview
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground">{result.marketOverview}</p>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 text-status-online" />
                            Trend Analysis
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground">{result.trendAnalysis}</p>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Users className="h-4 w-4 text-chart-4" />
                            Target Audience
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground">{result.targetAudience}</p>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            <BarChart3 className="h-4 w-4 text-amber-500" />
                            Competition Analysis
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground">{result.competitionAnalysis}</p>
                        </CardContent>
                      </Card>
                    </div>

                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base flex items-center gap-2">
                          <DollarSign className="h-4 w-4 text-status-online" />
                          Pricing Insights
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <p className="text-sm text-muted-foreground">{result.pricingInsights}</p>
                        <div className="flex items-center gap-4 p-4 bg-muted rounded-md">
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">Suggested Price Range (PKR)</p>
                            <p className="text-2xl font-bold">
                              {result.suggestedPriceRange.min.toLocaleString()} - {result.suggestedPriceRange.max.toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <div className="grid gap-4 md:grid-cols-2">
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Lightbulb className="h-4 w-4 text-amber-500" />
                            Opportunities
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-2">
                            {result.opportunities.map((opp, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm">
                                <span className="text-status-online mt-1">+</span>
                                <span className="text-muted-foreground">{opp}</span>
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 text-status-busy" />
                            Risks
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-2">
                            {result.risks.map((risk, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm">
                                <span className="text-status-busy mt-1">-</span>
                                <span className="text-muted-foreground">{risk}</span>
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    </div>

                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base flex items-center gap-2">
                          <Target className="h-4 w-4 text-primary" />
                          Recommendations
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-2">
                          {result.recommendations.map((rec, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm">
                              <span className="text-primary mt-1">{i + 1}.</span>
                              <span className="text-muted-foreground">{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>

                    <div className="flex justify-center">
                      <Button
                        variant="outline"
                        onClick={() => setResult(null)}
                        data-testid="button-new-research"
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        New Research
                      </Button>
                    </div>
                  </div>
                </ScrollArea>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="sourcing" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Store className="h-5 w-5" />
                  Product Search
                </CardTitle>
                <CardDescription>
                  Find competitor listings and pricing
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCompetitorSearch} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="competitor-query">Product to Search</Label>
                    <Input
                      id="competitor-query"
                      placeholder="e.g., iPhone 15 Pro Max"
                      value={competitorQuery}
                      onChange={(e) => setCompetitorQuery(e.target.value)}
                      data-testid="input-competitor-query"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="platform">Platform</Label>
                    <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
                      <SelectTrigger id="platform" data-testid="select-platform">
                        <SelectValue placeholder="Select platform" />
                      </SelectTrigger>
                      <SelectContent>
                        {platforms.map((p) => (
                          <SelectItem key={p.value} value={p.value}>
                            {p.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="price-min">Min Price (PKR)</Label>
                      <Input
                        id="price-min"
                        type="number"
                        placeholder="0"
                        value={priceMin}
                        onChange={(e) => setPriceMin(e.target.value)}
                        data-testid="input-price-min"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="price-max">Max Price (PKR)</Label>
                      <Input
                        id="price-max"
                        type="number"
                        placeholder="No limit"
                        value={priceMax}
                        onChange={(e) => setPriceMax(e.target.value)}
                        data-testid="input-price-max"
                      />
                    </div>
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={competitorMutation.isPending}
                    data-testid="button-search-competitors"
                  >
                    {competitorMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Searching...
                      </>
                    ) : (
                      <>
                        <Search className="h-4 w-4 mr-2" />
                        Search Competitors
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="lg:col-span-2 space-y-6">
              {!competitorResult && !competitorMutation.isPending && (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-16">
                    <Store className="h-16 w-16 text-muted-foreground/30 mb-6" />
                    <h3 className="text-xl font-medium mb-2">No Competitor Data</h3>
                    <p className="text-muted-foreground text-center max-w-md mb-6">
                      Search for a product to find competitor listings, prices, and seller information
                      from major Pakistani e-commerce platforms.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-3 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Package className="h-4 w-4" />
                        <span>Product Listings</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        <span>Price Comparison</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <ExternalLink className="h-4 w-4" />
                        <span>Direct Links</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {competitorMutation.isPending && (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-16">
                    <Loader2 className="h-12 w-12 text-primary animate-spin mb-6" />
                    <h3 className="text-xl font-medium mb-2">Searching Competitors...</h3>
                    <p className="text-muted-foreground text-center max-w-md">
                      Finding product listings from Daraz, OLX, Telemart, and other Pakistani marketplaces.
                    </p>
                  </CardContent>
                </Card>
              )}

              {competitorResult && !competitorMutation.isPending && (
                <ScrollArea className="h-[calc(100vh-350px)]">
                  <div className="space-y-6 pr-4">
                    <Card data-testid="card-competitor-summary">
                      <CardHeader className="flex flex-row items-start justify-between gap-4">
                        <div>
                          <CardTitle className="text-xl" data-testid="text-search-query">"{competitorResult.searchQuery}"</CardTitle>
                          <CardDescription data-testid="text-total-results">
                            Found {competitorResult.totalResults} listings across platforms
                          </CardDescription>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground mb-1">Price Range (PKR)</p>
                          <p className="text-lg font-bold" data-testid="text-price-range">
                            {competitorResult.priceRange.min.toLocaleString()} - {competitorResult.priceRange.max.toLocaleString()}
                          </p>
                          <p className="text-xs text-muted-foreground" data-testid="text-average-price">
                            Avg: Rs. {competitorResult.priceRange.average.toLocaleString()}
                          </p>
                        </div>
                      </CardHeader>
                    </Card>

                    <div className="grid gap-4 md:grid-cols-2">
                      <Card data-testid="card-market-insights">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            <BarChart3 className="h-4 w-4 text-primary" />
                            Market Insights
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground" data-testid="text-market-insights">{competitorResult.marketInsights}</p>
                        </CardContent>
                      </Card>

                      <Card data-testid="card-pricing-strategy">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Target className="h-4 w-4 text-status-online" />
                            Pricing Strategy
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground" data-testid="text-pricing-strategy">{competitorResult.pricingStrategy}</p>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="space-y-4">
                      <h3 className="font-medium flex items-center gap-2">
                        <ShoppingCart className="h-5 w-5" />
                        Competitor Listings
                      </h3>
                      
                      {competitorResult.products.map((product, index) => (
                        <Card key={index} className="overflow-visible" data-testid={`card-competitor-product-${index}`}>
                          <CardContent className="p-4">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                              <div className="flex-1 space-y-2">
                                <div className="flex items-start gap-2 flex-wrap">
                                  <Badge className={`${getPlatformColor(product.platform)} shrink-0`} data-testid={`badge-platform-${index}`}>
                                    {product.platform}
                                  </Badge>
                                  {product.inStock ? (
                                    <Badge variant="outline" className="text-status-online border-status-online shrink-0" data-testid={`badge-stock-${index}`}>
                                      In Stock
                                    </Badge>
                                  ) : (
                                    <Badge variant="outline" className="text-status-busy border-status-busy shrink-0" data-testid={`badge-stock-${index}`}>
                                      Out of Stock
                                    </Badge>
                                  )}
                                </div>
                                <h4 className="font-medium leading-tight" data-testid={`text-product-title-${index}`}>{product.title}</h4>
                                <p className="text-sm text-muted-foreground" data-testid={`text-seller-${index}`}>
                                  Seller: {product.seller}
                                  {product.rating && (
                                    <span className="ml-2" data-testid={`text-rating-${index}`}>
                                      Rating: {product.rating}/5 ({product.reviews} reviews)
                                    </span>
                                  )}
                                </p>
                                <div className="flex flex-wrap gap-1">
                                  {product.features.slice(0, 3).map((feature, i) => (
                                    <Badge key={i} variant="secondary" className="text-xs" data-testid={`badge-feature-${index}-${i}`}>
                                      {feature}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-2xl font-bold text-primary" data-testid={`text-price-${index}`}>
                                  Rs. {product.price.toLocaleString()}
                                </p>
                                {product.originalPrice && product.originalPrice > product.price && (
                                  <p className="text-sm text-muted-foreground line-through" data-testid={`text-original-price-${index}`}>
                                    Rs. {product.originalPrice.toLocaleString()}
                                  </p>
                                )}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="mt-2"
                                  onClick={() => window.open(product.link, "_blank")}
                                  data-testid={`button-view-listing-${index}`}
                                >
                                  <ExternalLink className="h-3 w-3 mr-1" />
                                  View Listing
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>

                    <div className="flex justify-center">
                      <Button
                        variant="outline"
                        onClick={() => setCompetitorResult(null)}
                        data-testid="button-new-search"
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        New Search
                      </Button>
                    </div>
                  </div>
                </ScrollArea>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
