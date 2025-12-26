import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Plus,
  Trash2,
  Edit2,
  Eye,
  FileText,
  Loader2,
  Download,
  Send,
  CheckCircle,
  Clock,
  XCircle,
  AlertCircle,
  Receipt,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: string;
  total: string;
}

interface Invoice {
  id: number;
  invoiceNumber: string;
  userId: string;
  customerName: string | null;
  customerPhone: string | null;
  customerEmail: string | null;
  customerAddress: string | null;
  items: InvoiceItem[];
  subtotal: string;
  taxRate: string;
  taxAmount: string;
  discount: string;
  totalAmount: string;
  status: string;
  dueDate: string | null;
  paidAt: string | null;
  notes: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

const STATUS_CONFIG: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive"; icon: typeof CheckCircle }> = {
  draft: { label: "Draft", variant: "secondary", icon: FileText },
  sent: { label: "Sent", variant: "outline", icon: Send },
  paid: { label: "Paid", variant: "default", icon: CheckCircle },
  overdue: { label: "Overdue", variant: "destructive", icon: AlertCircle },
  cancelled: { label: "Cancelled", variant: "secondary", icon: XCircle },
};

const EMPTY_ITEM: InvoiceItem = { description: "", quantity: 1, unitPrice: "0", total: "0" };

export default function Invoices() {
  const { toast } = useToast();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);
  
  const [formData, setFormData] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    customerAddress: "",
    items: [{ ...EMPTY_ITEM }] as InvoiceItem[],
    taxRate: "0",
    discount: "0",
    dueDate: "",
    notes: "",
    status: "draft",
  });

  const { data: invoices, isLoading } = useQuery<Invoice[]>({
    queryKey: ["/api/invoices"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await apiRequest("POST", "/api/invoices", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      setIsCreateOpen(false);
      resetForm();
      toast({ title: "Invoice created successfully" });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Failed to create invoice", description: error.message });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & Partial<typeof formData>) => {
      const response = await apiRequest("PATCH", `/api/invoices/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      setEditingInvoice(null);
      toast({ title: "Invoice updated successfully" });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Failed to update invoice", description: error.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/invoices/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      toast({ title: "Invoice deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Failed to delete invoice", description: error.message });
    },
  });

  const resetForm = () => {
    setFormData({
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      customerAddress: "",
      items: [{ ...EMPTY_ITEM }],
      taxRate: "0",
      discount: "0",
      dueDate: "",
      notes: "",
      status: "draft",
    });
  };

  const openEditDialog = (invoice: Invoice) => {
    setFormData({
      customerName: invoice.customerName || "",
      customerPhone: invoice.customerPhone || "",
      customerEmail: invoice.customerEmail || "",
      customerAddress: invoice.customerAddress || "",
      items: invoice.items,
      taxRate: invoice.taxRate,
      discount: invoice.discount,
      dueDate: invoice.dueDate ? new Date(invoice.dueDate).toISOString().split("T")[0] : "",
      notes: invoice.notes || "",
      status: invoice.status,
    });
    setEditingInvoice(invoice);
  };

  const addItem = () => {
    setFormData((prev) => ({
      ...prev,
      items: [...prev.items, { ...EMPTY_ITEM }],
    }));
  };

  const removeItem = (index: number) => {
    if (formData.items.length <= 1) return;
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: string | number) => {
    setFormData((prev) => {
      const newItems = [...prev.items];
      newItems[index] = { ...newItems[index], [field]: value };
      if (field === "quantity" || field === "unitPrice") {
        const qty = Number(newItems[index].quantity) || 0;
        const price = Number(newItems[index].unitPrice) || 0;
        newItems[index].total = (qty * price).toFixed(2);
      }
      return { ...prev, items: newItems };
    });
  };

  const calculateSubtotal = () => {
    return formData.items.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const taxRate = Number(formData.taxRate) || 0;
    const discount = Number(formData.discount) || 0;
    const taxAmount = subtotal * (taxRate / 100);
    return subtotal + taxAmount - discount;
  };

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: "PKR",
      minimumFractionDigits: 0,
    }).format(Number(amount));
  };

  const paidCount = invoices?.filter((i) => i.status === "paid").length || 0;
  const pendingCount = invoices?.filter((i) => ["draft", "sent"].includes(i.status)).length || 0;
  const overdueCount = invoices?.filter((i) => i.status === "overdue").length || 0;
  const totalRevenue = invoices?.filter((i) => i.status === "paid").reduce((sum, i) => sum + Number(i.totalAmount), 0) || 0;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-medium">Invoices</h1>
          <p className="text-muted-foreground mt-1">Create and manage invoices for your customers</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={(open) => { setIsCreateOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-invoice">
              <Plus className="h-4 w-4 mr-2" />
              Create Invoice
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Invoice</DialogTitle>
              <DialogDescription>Fill in the details to generate a new invoice</DialogDescription>
            </DialogHeader>
            <InvoiceForm
              formData={formData}
              setFormData={setFormData}
              onAddItem={addItem}
              onRemoveItem={removeItem}
              onUpdateItem={updateItem}
              calculateSubtotal={calculateSubtotal}
              calculateTotal={calculateTotal}
              formatCurrency={formatCurrency}
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)} data-testid="button-cancel-create">Cancel</Button>
              <Button
                onClick={() => createMutation.mutate(formData)}
                disabled={createMutation.isPending || formData.items.every((i) => !i.description)}
                data-testid="button-confirm-create-invoice"
              >
                {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Invoice"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <CardTitle className="text-sm font-medium">Total Invoices</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold" data-testid="text-total-invoices">{invoices?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <CardTitle className="text-sm font-medium">Paid</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-green-600" data-testid="text-paid-invoices">{paidCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-amber-600" data-testid="text-pending-invoices">{pendingCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold" data-testid="text-total-revenue">{formatCurrency(totalRevenue)}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Invoices</CardTitle>
          <CardDescription>View and manage your invoices</CardDescription>
        </CardHeader>
        <CardContent>
          {!invoices || invoices.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No invoices yet. Create your first invoice to get started.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice) => {
                  const statusConfig = STATUS_CONFIG[invoice.status] || STATUS_CONFIG.draft;
                  const StatusIcon = statusConfig.icon;
                  return (
                    <TableRow key={invoice.id} data-testid={`row-invoice-${invoice.id}`}>
                      <TableCell className="font-mono">{invoice.invoiceNumber}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{invoice.customerName || "—"}</p>
                          {invoice.customerPhone && (
                            <p className="text-sm text-muted-foreground">{invoice.customerPhone}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-semibold">{formatCurrency(invoice.totalAmount)}</TableCell>
                      <TableCell>
                        <Badge variant={statusConfig.variant}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {statusConfig.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(invoice.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setViewingInvoice(invoice)} title="View" data-testid={`button-view-invoice-${invoice.id}`}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => openEditDialog(invoice)} title="Edit" data-testid={`button-edit-invoice-${invoice.id}`}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" title="Delete" data-testid={`button-delete-invoice-${invoice.id}`}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Invoice?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently delete invoice {invoice.invoiceNumber}. This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => deleteMutation.mutate(invoice.id)} data-testid="button-confirm-delete">Delete</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editingInvoice} onOpenChange={(open) => { if (!open) setEditingInvoice(null); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Invoice {editingInvoice?.invoiceNumber}</DialogTitle>
            <DialogDescription>Update invoice details</DialogDescription>
          </DialogHeader>
          <InvoiceForm
            formData={formData}
            setFormData={setFormData}
            onAddItem={addItem}
            onRemoveItem={removeItem}
            onUpdateItem={updateItem}
            calculateSubtotal={calculateSubtotal}
            calculateTotal={calculateTotal}
            formatCurrency={formatCurrency}
            showStatus
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingInvoice(null)} data-testid="button-cancel-edit">Cancel</Button>
            <Button
              onClick={() => editingInvoice && updateMutation.mutate({ id: editingInvoice.id, ...formData })}
              disabled={updateMutation.isPending}
              data-testid="button-save-edit"
            >
              {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewingInvoice} onOpenChange={(open) => { if (!open) setViewingInvoice(null); }} data-testid="dialog-view-invoice">
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Invoice {viewingInvoice?.invoiceNumber}</DialogTitle>
          </DialogHeader>
          {viewingInvoice && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <Badge variant={STATUS_CONFIG[viewingInvoice.status]?.variant || "secondary"}>
                  {STATUS_CONFIG[viewingInvoice.status]?.label || viewingInvoice.status}
                </Badge>
                <span className="text-muted-foreground text-sm">
                  Created: {new Date(viewingInvoice.createdAt).toLocaleDateString()}
                </span>
              </div>
              
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h4 className="font-medium mb-2">Customer Details</h4>
                  <div className="text-sm space-y-1 text-muted-foreground">
                    <p>{viewingInvoice.customerName || "—"}</p>
                    <p>{viewingInvoice.customerPhone || "—"}</p>
                    <p>{viewingInvoice.customerEmail || "—"}</p>
                    <p>{viewingInvoice.customerAddress || "—"}</p>
                  </div>
                </div>
                <div className="text-right">
                  <h4 className="font-medium mb-2">Invoice Details</h4>
                  <div className="text-sm space-y-1 text-muted-foreground">
                    {viewingInvoice.dueDate && (
                      <p>Due: {new Date(viewingInvoice.dueDate).toLocaleDateString()}</p>
                    )}
                    {viewingInvoice.paidAt && (
                      <p>Paid: {new Date(viewingInvoice.paidAt).toLocaleDateString()}</p>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {viewingInvoice.items.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{item.description}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="flex flex-col items-end gap-1 text-sm">
                <div className="flex justify-between w-48">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(viewingInvoice.subtotal)}</span>
                </div>
                {Number(viewingInvoice.taxRate) > 0 && (
                  <div className="flex justify-between w-48">
                    <span>Tax ({viewingInvoice.taxRate}%):</span>
                    <span>{formatCurrency(viewingInvoice.taxAmount)}</span>
                  </div>
                )}
                {Number(viewingInvoice.discount) > 0 && (
                  <div className="flex justify-between w-48 text-green-600">
                    <span>Discount:</span>
                    <span>-{formatCurrency(viewingInvoice.discount)}</span>
                  </div>
                )}
                <Separator className="w-48" />
                <div className="flex justify-between w-48 font-semibold text-base">
                  <span>Total:</span>
                  <span>{formatCurrency(viewingInvoice.totalAmount)}</span>
                </div>
              </div>

              {viewingInvoice.notes && (
                <>
                  <Separator />
                  <div>
                    <h4 className="font-medium mb-2">Notes</h4>
                    <p className="text-sm text-muted-foreground">{viewingInvoice.notes}</p>
                  </div>
                </>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingInvoice(null)} data-testid="button-close-view">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface InvoiceFormProps {
  formData: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    customerAddress: string;
    items: InvoiceItem[];
    taxRate: string;
    discount: string;
    dueDate: string;
    notes: string;
    status: string;
  };
  setFormData: (fn: (prev: InvoiceFormProps["formData"]) => InvoiceFormProps["formData"]) => void;
  onAddItem: () => void;
  onRemoveItem: (index: number) => void;
  onUpdateItem: (index: number, field: keyof InvoiceItem, value: string | number) => void;
  calculateSubtotal: () => number;
  calculateTotal: () => number;
  formatCurrency: (amount: string | number) => string;
  showStatus?: boolean;
}

function InvoiceForm({
  formData,
  setFormData,
  onAddItem,
  onRemoveItem,
  onUpdateItem,
  calculateSubtotal,
  calculateTotal,
  formatCurrency,
  showStatus = false,
}: InvoiceFormProps) {
  return (
    <div className="space-y-6 py-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="customerName">Customer Name</Label>
          <Input
            id="customerName"
            value={formData.customerName}
            onChange={(e) => setFormData((p) => ({ ...p, customerName: e.target.value }))}
            placeholder="Enter customer name"
            data-testid="input-customer-name"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="customerPhone">Phone</Label>
          <Input
            id="customerPhone"
            value={formData.customerPhone}
            onChange={(e) => setFormData((p) => ({ ...p, customerPhone: e.target.value }))}
            placeholder="03XX-XXXXXXX"
            data-testid="input-customer-phone"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="customerEmail">Email</Label>
          <Input
            id="customerEmail"
            type="email"
            value={formData.customerEmail}
            onChange={(e) => setFormData((p) => ({ ...p, customerEmail: e.target.value }))}
            placeholder="email@example.com"
            data-testid="input-customer-email"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dueDate">Due Date</Label>
          <Input
            id="dueDate"
            type="date"
            value={formData.dueDate}
            onChange={(e) => setFormData((p) => ({ ...p, dueDate: e.target.value }))}
            data-testid="input-due-date"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="customerAddress">Address</Label>
        <Textarea
          id="customerAddress"
          value={formData.customerAddress}
          onChange={(e) => setFormData((p) => ({ ...p, customerAddress: e.target.value }))}
          placeholder="Customer address"
          rows={2}
          data-testid="input-customer-address"
        />
      </div>

      <Separator />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label>Line Items</Label>
          <Button variant="outline" size="sm" onClick={onAddItem} data-testid="button-add-item">
            <Plus className="h-4 w-4 mr-1" />
            Add Item
          </Button>
        </div>

        <div className="space-y-3">
          {formData.items.map((item, idx) => (
            <div key={idx} className="grid gap-2 md:grid-cols-12 items-end">
              <div className="md:col-span-5 space-y-1">
                {idx === 0 && <Label className="text-xs">Description</Label>}
                <Input
                  value={item.description}
                  onChange={(e) => onUpdateItem(idx, "description", e.target.value)}
                  placeholder="Item description"
                  data-testid={`input-item-description-${idx}`}
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                {idx === 0 && <Label className="text-xs">Qty</Label>}
                <Input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => onUpdateItem(idx, "quantity", parseInt(e.target.value) || 1)}
                  data-testid={`input-item-quantity-${idx}`}
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                {idx === 0 && <Label className="text-xs">Price</Label>}
                <Input
                  type="number"
                  min="0"
                  value={item.unitPrice}
                  onChange={(e) => onUpdateItem(idx, "unitPrice", e.target.value)}
                  data-testid={`input-item-price-${idx}`}
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                {idx === 0 && <Label className="text-xs">Total</Label>}
                <Input value={formatCurrency(item.total)} disabled className="bg-muted" />
              </div>
              <div className="md:col-span-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemoveItem(idx)}
                  disabled={formData.items.length <= 1}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="taxRate">Tax Rate (%)</Label>
          <Input
            id="taxRate"
            type="number"
            min="0"
            max="100"
            value={formData.taxRate}
            onChange={(e) => setFormData((p) => ({ ...p, taxRate: e.target.value }))}
            data-testid="input-tax-rate"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="discount">Discount (PKR)</Label>
          <Input
            id="discount"
            type="number"
            min="0"
            value={formData.discount}
            onChange={(e) => setFormData((p) => ({ ...p, discount: e.target.value }))}
            data-testid="input-discount"
          />
        </div>
        {showStatus && (
          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={formData.status} onValueChange={(v) => setFormData((p) => ({ ...p, status: v }))}>
              <SelectTrigger data-testid="select-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="flex flex-col items-end gap-1 text-sm">
        <div className="flex justify-between w-48">
          <span>Subtotal:</span>
          <span>{formatCurrency(calculateSubtotal())}</span>
        </div>
        {Number(formData.taxRate) > 0 && (
          <div className="flex justify-between w-48">
            <span>Tax ({formData.taxRate}%):</span>
            <span>{formatCurrency(calculateSubtotal() * (Number(formData.taxRate) / 100))}</span>
          </div>
        )}
        {Number(formData.discount) > 0 && (
          <div className="flex justify-between w-48 text-green-600">
            <span>Discount:</span>
            <span>-{formatCurrency(formData.discount)}</span>
          </div>
        )}
        <Separator className="w-48" />
        <div className="flex justify-between w-48 font-semibold text-base">
          <span>Total:</span>
          <span>{formatCurrency(calculateTotal())}</span>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
          placeholder="Additional notes or payment instructions"
          rows={3}
          data-testid="input-notes"
        />
      </div>
    </div>
  );
}
