
"use client";

import { useState, useEffect, type FC, useMemo } from 'react';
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
import { PlusCircle, Trash2, Pencil, Tag, DollarSign, Barcode, FileDown, Loader2, Layers, Search } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Badge } from './ui/badge';

interface WastePriceTabProps {
  wastePrices: WastePrice[];
  onAddWastePrice: (item: Omit<WastePrice, 'id'>) => void;
  onUpdateWastePrice: (item: WastePrice) => void;
  onDeleteWastePrice: (id: string) => void;
  currentUser: any;
}

const wastePriceSchema = z.object({
  code: z.string().min(1, "Kode wajib diisi."),
  category: z.string().min(3, "Kategori minimal 3 karakter."),
  name: z.string().min(3, "Nama sampah minimal 3 karakter."),
  priceBSI: z.preprocess(
    (a) => parseFloat(z.string().parse(a)),
    z.number().positive("Harga BSI harus angka positif.")
  ),
  priceBSU: z.preprocess(
    (a) => parseFloat(z.string().parse(a)),
    z.number().positive("Harga BSU harus angka positif.")
  ),
  priceNasabah: z.preprocess(
    (a) => parseFloat(z.string().parse(a)),
    z.number().positive("Harga Nasabah harus angka positif.")
  ),
});

type WastePriceFormData = z.infer<typeof wastePriceSchema>;

const WastePriceTab: FC<WastePriceTabProps> = ({ wastePrices, onAddWastePrice, onUpdateWastePrice, onDeleteWastePrice, currentUser }) => {
  const { toast } = useToast();
  const [editingItem, setEditingItem] = useState<WastePrice | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const form = useForm<WastePriceFormData>({
    resolver: zodResolver(wastePriceSchema),
    defaultValues: {
      code: '',
      name: '',
      category: '',
      priceBSI: 0,
      priceBSU: 0,
      priceNasabah: 0,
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
        priceBSI: editingItem.priceBSI,
        priceBSU: editingItem.priceBSU,
        priceNasabah: editingItem.priceNasabah,
      });
    }
  }, [editingItem, editForm]);

  const handleOpenEditDialog = (item: WastePrice) => {
    setEditingItem(item);
    setIsEditDialogOpen(true);
  }

  const handleOpenAddDialog = () => {
    setEditingItem(null);
    form.reset({
      code: '',
      category: '',
      name: '',
      priceBSI: 0,
      priceBSU: 0,
      priceNasabah: 0,
    });
    setIsEditDialogOpen(true);
  };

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
        priceBSI: 0,
        priceBSU: 0,
        priceNasabah: 0,
    });
    setIsEditDialogOpen(false);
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

  const filteredWastePrices = useMemo(() => {
    if (!searchQuery) {
        return wastePrices;
    }
    return wastePrices.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [wastePrices, searchQuery]);

  const handleDownloadPdf = () => {
    const dataToDownload = filteredWastePrices;
    if (dataToDownload.length === 0) {
      toast({
        variant: "destructive",
        title: "Tidak ada data",
        description: "Tidak ada harga sampah untuk diunduh (sesuai filter pencarian).",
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
        head: [['No', 'Kode', 'Kategori', 'Nama Sampah', 'Harga BSI', 'Harga BSU', 'Harga Nasabah']],
        body: dataToDownload.map((item, index) => [
          index + 1,
          item.code,
          item.category,
          item.name,
          formatCurrency(item.priceBSI),
          formatCurrency(item.priceBSU),
          formatCurrency(item.priceNasabah)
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

  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="grid gap-6 md:grid-cols-1">
      <Card>
        <CardHeader>
            <div className="flex justify-between items-start flex-wrap gap-4">
                <div>
                    <div className="flex items-center gap-2">
                    <CardTitle>Daftar Harga Sampah</CardTitle>
                    <Badge variant="secondary">{filteredWastePrices.length} Jenis</Badge>
                    </div>
                    <CardDescription>Daftar harga semua jenis sampah. Gunakan pencarian untuk memfilter.</CardDescription>
                </div>
                <div className="flex gap-2">
                    {isAdmin && <Button variant="outline" size="sm" onClick={handleOpenAddDialog}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Tambah Harga
                    </Button>}
                    <Button variant="outline" size="sm" onClick={handleDownloadPdf} disabled={isDownloading}>
                    {isDownloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                    Unduh PDF
                    </Button>
                </div>
            </div>
        </CardHeader>
        <CardContent>
            <div className="mb-4">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Cari berdasarkan nama, kode, atau kategori..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9"
                    />
                </div>
            </div>
          <div className="relative w-full overflow-auto border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kode</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Nama Sampah</TableHead>
                <TableHead>Harga BSI</TableHead>
                <TableHead>Harga BSU</TableHead>
                <TableHead>Harga Nasabah</TableHead>
                {isAdmin && <TableHead className="text-right">Aksi</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredWastePrices.length > 0 ? (
                filteredWastePrices.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.code}</TableCell>
                    <TableCell>{item.category}</TableCell>
                    <TableCell className="max-w-[250px] truncate">{item.name}</TableCell>
                    <TableCell>{formatCurrency(item.priceBSI)}</TableCell>
                    <TableCell>{formatCurrency(item.priceBSU)}</TableCell>
                    <TableCell>{formatCurrency(item.priceNasabah)}</TableCell>
                    {isAdmin && <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleOpenEditDialog(item)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => onDeleteWastePrice(item.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={isAdmin ? 7 : 6} className="h-24 text-center">
                    {searchQuery ? 'Tidak ada hasil yang cocok.' : 'Belum ada harga sampah yang ditambahkan.'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>
      
       <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editingItem?.id ? 'Edit' : 'Tambah'} Harga Sampah</DialogTitle>
             <CardDescription>Masukkan detail harga sampah baru.</CardDescription>
          </DialogHeader>
          <Form {...(editingItem?.id ? editForm : form)}>
            <form onSubmit={(editingItem?.id ? editForm : form).handleSubmit(editingItem?.id ? onEditSubmit : onSubmit)} className="space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField
                      control={(editingItem?.id ? editForm : form).control}
                      name="code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Kode</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input placeholder="Contoh: 10-1" className="pl-9" {...field} />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={(editingItem?.id ? editForm : form).control}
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
                      control={(editingItem?.id ? editForm : form).control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nama Sampah</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input placeholder="Contoh: Gelas Bening Bersih" className="pl-9" {...field} />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                     <FormField
                        control={(editingItem?.id ? editForm : form).control}
                        name="priceBSI"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Harga BSI (Rp)</FormLabel>
                            <FormControl>
                                <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input type="number" placeholder="Contoh: 2700" className="pl-9" {...field} />
                                </div>
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                     <FormField
                        control={(editingItem?.id ? editForm : form).control}
                        name="priceBSU"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Harga BSU (Rp)</FormLabel>
                            <FormControl>
                                <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input type="number" placeholder="Contoh: 2400" className="pl-9" {...field} />
                                </div>
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                     <FormField
                        control={(editingItem?.id ? editForm : form).control}
                        name="priceNasabah"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Harga Nasabah (Rp)</FormLabel>
                            <FormControl>
                                <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input type="number" placeholder="Contoh: 2200" className="pl-9" {...field} />
                                </div>
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                </div>

              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="secondary">Batal</Button>
                </DialogClose>
                <Button type="submit" disabled={(editingItem?.id ? editForm : form).formState.isSubmitting}>Simpan Perubahan</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WastePriceTab;
