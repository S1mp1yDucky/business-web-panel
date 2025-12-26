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
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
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

export default function MarketResearchPage() {
  const { toast } = useToast();
  const [productQuery, setProductQuery] = useState("");
  const [marketCategory, setMarketCategory] = useState("");
  const [additionalContext, setAdditionalContext] = useState("");
  const [result, setResult] = useState<ResearchResult | null>(null);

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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Market Research</h1>
          <p className="text-muted-foreground">
            AI-powered product trend analysis and pricing insights
          </p>
        </div>
      </div>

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
            <ScrollArea className="h-[calc(100vh-280px)]">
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
    </div>
  );
}
