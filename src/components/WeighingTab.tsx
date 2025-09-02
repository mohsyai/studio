
"use client";

import { type FC } from 'react';
import type { Weighing, WastePrice, User } from '@/lib/types';
import { useForm, useFieldArray, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { storage } from '@/lib/firebase/config';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Building, PlusCircle, Users, Weight, Trash2, Upload, Loader2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";


interface WeighingTabProps {
  weighings: Weighing[];
  wastePrices: WastePrice[];
  onAddWeighing: (weighing: Omit<Weighing, 'id' | 'date'>) => void;
  currentUser: User;
}

const weighingSchema = z.object({
  bsuName: z.string().min(1, "Nama BSU wajib diisi."),
  items: z.array(z.object({
    wasteId: z.string().min(1, "Jenis sampah wajib dipilih."),
    weight: z.preprocess(
      (a) => parseFloat(z.string().parse(a)),
      z.number().positive("Berat harus angka positif.")
    ),
  })).min(1, "Minimal satu jenis sampah harus ditambahkan."),
  customerCount: z.preprocess(
    (a) => parseInt(z.string().parse(a), 10),
    z.number().int().positive("Jumlah nasabah harus angka positif.")
  ),
  photos: z.custom<FileList>()
    .refine(files => files && files.length >= 2, "Minimal 2 foto wajib diunggah.")
    .refine(files => files && files.length <= 5, "Maksimal 5 foto yang bisa diunggah."),
});

type WeighingFormData = z.infer<typeof weighingSchema>;

const WeighingTab: FC<WeighingTabProps> = ({ weighings, wastePrices, onAddWeighing, currentUser }) => {
  const { toast } = useToast();

  const form = useForm<WeighingFormData>({
    resolver: zodResolver(weighingSchema),
    defaultValues: {
      bsuName: '',
      items: [{ wasteId: '', weight: 0 }],
      customerCount: 1,
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items"
  });

  const uploadPhotos = async (files: FileList): Promise<string[]> => {
    const photoUrls: string[] = [];
    for (const file of Array.from(files)) {
      const storageRef = ref(storage, `weighing_photos/${currentUser.id}/${Date.now()}-${file.name}`);
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      await uploadString(storageRef, dataUrl, 'data_url');
      const downloadUrl = await getDownloadURL(storageRef);
      photoUrls.push(downloadUrl);
    }
    return photoUrls;
  };

  const onSubmit: SubmitHandler<WeighingFormData> = async (data) => {
    const { photos, ...weighingData } = data;

    try {
        const photoUrls = await uploadPhotos(photos);
        onAddWeighing({ ...weighingData, photoUrls, uid: currentUser.id, motivatorName: currentUser.username });
        toast({
            title: "Sukses!",
            description: "Data penimbangan berhasil dicatat.",
        });
        form.reset({
            bsuName: '',
            items: [{ wasteId: '', weight: 0 }],
            customerCount: 1,
            photos: undefined,
        });
        const fileInput = document.getElementById('weighing-photos-input') as HTMLInputElement;
        if(fileInput) fileInput.value = '';
    } catch(error) {
        toast({ variant: 'destructive', title: 'Gagal Unggah Foto', description: 'Terjadi kesalahan saat mengunggah foto.' });
        console.error(error);
    }
  };

  const getWasteNameById = (id: string) => {
    return wastePrices.find(wp => wp.id === id)?.name || 'Tidak diketahui';
  }
  
  const totalWeight = (items: any[]) => items.reduce((sum, item) => sum + (item.weight || 0), 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Catat Penimbangan</CardTitle>
            <CardDescription>Isi detail penimbangan sampah dari nasabah.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="bsuName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama BSU</FormLabel>
                      <FormControl>
                        <div className="relative">
                           <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                           <Input placeholder="Masukkan Nama Bank Sampah Unit" {...field} className="pl-9"/>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div>
                   <FormLabel>Item Sampah</FormLabel>
                   <div className="space-y-4 pt-2">
                    {fields.map((field, index) => (
                        <div key={field.id} className="grid grid-cols-[1fr_auto_auto] gap-2 items-end p-3 border rounded-md relative">
                           <FormField
                                control={form.control}
                                name={`items.${index}.wasteId`}
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel className="text-xs">Jenis Sampah</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih jenis" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                        {wastePrices.map(wp => (
                                            <SelectItem key={wp.id} value={wp.id}>
                                            {wp.name}
                                            </SelectItem>
                                        ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name={`items.${index}.weight`}
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel className="text-xs">Berat (kg)</FormLabel>
                                    <FormControl>
                                        <Input type="number" placeholder="0" {...field} className="w-24" />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                                />
                            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                        </div>
                    ))}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => append({ wasteId: '', weight: 0 })}
                        className="w-full"
                    >
                       <PlusCircle className="mr-2 h-4 w-4" /> Tambah Sampah
                    </Button>
                   </div>
                </div>
                
                <FormField
                  control={form.control}
                  name="customerCount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Jumlah Nasabah Menimbang</FormLabel>
                      <FormControl>
                         <div className="relative">
                            <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input type="number" placeholder="Contoh: 3" {...field} className="pl-9" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="photos"
                  render={({ field: { onChange, ...rest } }) => (
                    <FormItem>
                      <FormLabel>Upload Foto (Min 2, Max 5)</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Upload className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="weighing-photos-input"
                            type="file"
                            className="pl-9"
                            accept="image/*"
                            multiple
                            onChange={(e) => {
                              if (e.target.files) {
                                onChange(e.target.files);
                              }
                            }}
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                   {form.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <PlusCircle className="mr-2 h-4 w-4" />}
                   {form.formState.isSubmitting ? 'Mencatat...' : 'Catat Penimbangan'}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-2">
        <Card>
          <CardHeader>
              <CardTitle>Riwayat Penimbangan</CardTitle>
              <CardDescription>Daftar semua penimbangan yang telah dicatat.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative w-full overflow-auto border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Nama BSU</TableHead>
                  <TableHead>Detail Sampah</TableHead>
                  <TableHead>Total Berat</TableHead>
                  <TableHead>Jumlah Nasabah</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {weighings.length > 0 ? (
                  weighings.sort((a,b) => b.date.getTime() - a.date.getTime()).map((weighing) => (
                    <TableRow key={weighing.id}>
                      <TableCell className="font-medium whitespace-nowrap">{format(weighing.date, 'd MMM yyyy, HH:mm', {locale: id})}</TableCell>
                      <TableCell>{weighing.bsuName}</TableCell>
                      <TableCell className="max-w-[250px]">
                        <ul className="list-disc list-inside text-sm">
                          {weighing.items.map((item, index) => (
                            <li key={index}>
                              {getWasteNameById(item.wasteId)}: {item.weight} kg
                            </li>
                          ))}
                        </ul>
                      </TableCell>
                      <TableCell>{totalWeight(weighing.items)} kg</TableCell>
                      <TableCell>{weighing.customerCount}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      Belum ada data penimbangan yang dicatat.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default WeighingTab;
