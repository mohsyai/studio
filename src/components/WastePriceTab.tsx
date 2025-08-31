
"use client";

import { useState, useEffect, type FC } from 'react';
import type { WastePrice } from '@/lib/types';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';


import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, Trash2, Pencil, Tag, DollarSign, Barcode, FileDown, Loader2, Layers } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Badge } from './ui/badge';

interface WastePriceTabProps {
  wastePrices: WastePrice[];
  onAddWastePrice: (item: Omit<WastePrice, 'id'>) => void;
  onUpdateWastePrice: (item: WastePrice) => void;
  onDeleteWastePrice: (id: string) => void;
}

const wastePriceSchema = z.object({
  code: z.string().min(1, "Kode wajib diisi."),
  category: z.string().min(3, "Kategori minimal 3 karakter."),
  name: z.string().min(3, "Nama sampah minimal 3 karakter."),
  price: z.preprocess(
    (a) => parseFloat(z.string().parse(a)),
    z.number().positive("Harga harus angka positif.")
  ),
});

type WastePriceFormData = z.infer<typeof wastePriceSchema>;

const WastePriceTab: FC<WastePriceTabProps> = ({ wastePrices, onAddWastePrice, onUpdateWastePrice, onDeleteWastePrice }) => {
  const { toast } = useToast();
  const [editingItem, setEditingItem] = useState<WastePrice | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const form = useForm<WastePriceFormData>({
    resolver: zodResolver(wastePriceSchema),
    defaultValues: {
      code: '',
      name: '',
      category: '',
      price: 0,
    }
  });

  const editForm = useForm<WastePriceFormData>({
    resolver: zodResolver(wastePriceSchema),
  });

  useEffect(() => {
    if (editingItem) {
      editForm.reset({
        code: editingItem.code,
        name: editingItem.name,
        category: editingItem.category,
        price: editingItem.price,
      });
    }
  }, [editingItem, editForm]);

  const handleOpenEditDialog = (item: WastePrice) => {
    setEditingItem(item);
    setIsEditDialogOpen(true);
  }

  const onSubmit: SubmitHandler<WastePriceFormData> = (data) => {
    onAddWastePrice(data);
    toast({
      title: "Sukses!",
      description: "Harga sampah baru berhasil ditambahkan.",
    });
    form.reset({
        code: '',
        category: '',
        name: '',
        price: 0,
    });
  };
  
  const onEditSubmit: SubmitHandler<WastePriceFormData> = (data) => {
    if (!editingItem) return;
    
    onUpdateWastePrice({ ...editingItem, ...data });
    toast({
      title: "Sukses!",
      description: "Harga sampah berhasil diperbarui.",
    });
    setEditingItem(null);
    setIsEditDialogOpen(false);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
  }

  const handleDownloadPdf = () => {
    if (wastePrices.length === 0) {
      toast({
        variant: "destructive",
        title: "Tidak ada data",
        description: "Tidak ada harga sampah untuk diunduh.",
      });
      return;
    }
    setIsDownloading(true);

    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const margin = 15;
      let yPos = margin;

      pdf.setFontSize(18);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Daftar Harga Sampah', pageWidth / 2, yPos, { align: 'center' });
      yPos += 10;
      
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Tanggal Laporan: ${format(new Date(), 'd MMMM yyyy', { locale: id })}`, pageWidth / 2, yPos, { align: 'center' });
      yPos += 15;
      
      (pdf as any).autoTable({
        startY: yPos,
        head: [['No', 'Kode', 'Kategori', 'Nama Sampah', 'Harga/kg']],
        body: wastePrices.map((item, index) => [
          index + 1,
          item.code,
          item.category,
          item.name,
          formatCurrency(item.price)
        ]),
        theme: 'striped',
        headStyles: { fillColor: [22, 163, 74] }, // Primary color
        margin: { left: margin, right: margin },
      });

      pdf.save(`laporan-harga-sampah-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    } catch (error) {
      console.error("Failed to generate PDF", error);
      toast({
        variant: "destructive",
        title: "Gagal Membuat PDF",
        description: "Terjadi kesalahan saat membuat file PDF.",
      });
    } finally {
      setIsDownloading(false);
    }
  };


  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Tambah Harga Sampah</CardTitle>
            <CardDescription>Masukkan detail harga sampah baru.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                 <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kode</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Contoh: BOT-PLA" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kategori</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Layers className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Contoh: Plastik" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Sampah</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Contoh: Botol Plastik" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Harga/kg</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input type="number" placeholder="Contoh: 2500" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Tambah Harga
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
      <div className="md:col-span-2">
        <Card>
          <CardHeader className="flex flex-row justify-between items-start">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle>Daftar Harga Sampah</CardTitle>
                <Badge variant="secondary">{wastePrices.length} Jenis</Badge>
              </div>
              <CardDescription>Daftar harga semua jenis sampah.</CardDescription>
            </div>
             <Button variant="outline" size="sm" onClick={handleDownloadPdf} disabled={isDownloading}>
                {isDownloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                Unduh PDF
            </Button>
          </CardHeader>
          <CardContent>
            <div className="relative w-full overflow-auto border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kode</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Nama Sampah</TableHead>
                  <TableHead>Harga/kg</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {wastePrices.length > 0 ? (
                  wastePrices.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.code}</TableCell>
                      <TableCell>{item.category}</TableCell>
                      <TableCell>{item.name}</TableCell>
                      <TableCell>{formatCurrency(item.price)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEditDialog(item)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => onDeleteWastePrice(item.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      Belum ada harga sampah yang ditambahkan.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
      </div>
      
       <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Harga Sampah</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-6">
                <FormField
                  control={editForm.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kode</FormLabel>
                       <FormControl>
                        <div className="relative">
                          <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
               <FormField
                  control={editForm.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kategori</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Layers className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Contoh: Plastik" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
               <FormField
                  control={editForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Sampah</FormLabel>
                      <FormControl>
                        <div className="relative">
                           <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                           <Input className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Harga/kg</FormLabel>
                      <FormControl>
                         <div className="relative">
                          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input type="number" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="secondary">Batal</Button>
                </DialogClose>
                <Button type="submit" disabled={editForm.formState.isSubmitting}>Simpan Perubahan</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WastePriceTab;

    