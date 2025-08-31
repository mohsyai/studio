
"use client";

import { useState, useEffect } from 'react';
import type { FC } from 'react';
import type { Activity } from '@/lib/types';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import Image from 'next/image';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MapPin, PlusCircle, Trash2, Users, User, Upload, FileDown, Loader2, Pencil } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';

interface ActivityLogTabProps {
  activities: Activity[];
  onAddActivity: (activity: Omit<Activity, 'id' | 'createdAt' | 'photoUrls'> & { photoUrls?: string[] }) => void;
  onUpdateActivity: (activity: Activity) => void;
  onDeleteActivity: (id: string) => void;
}

const activitySchema = z.object({
  date: z.date(),
  title: z.string().min(10, "Judul minimal 10 karakter."),
  description: z.string().optional(),
  location: z.string().min(3, "Lokasi minimal 3 karakter."),
  motivatorName: z.string().min(3, "Nama motivator minimal 3 karakter."),
  peopleInvolved: z.string().optional(),
  photos: z.custom<FileList>().refine(files => files && files.length >= 2, "Minimal 2 foto wajib diunggah."),
});

const editActivitySchema = activitySchema.extend({
  photos: z.custom<FileList>().optional(), // Make photos optional for editing
});


type ActivityFormData = z.infer<typeof activitySchema>;

const ActivityLogTab: FC<ActivityLogTabProps> = ({ activities, onAddActivity, onUpdateActivity, onDeleteActivity }) => {
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const form = useForm<ActivityFormData>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      date: new Date(),
      title: '',
      description: '',
      location: '',
      motivatorName: '',
      peopleInvolved: '',
    }
  });
  
  const editForm = useForm<z.infer<typeof editActivitySchema>>({
    resolver: zodResolver(editActivitySchema),
  });

  useEffect(() => {
    if (editingActivity) {
      editForm.reset({
        date: editingActivity.date,
        title: editingActivity.title,
        description: editingActivity.description || '',
        location: editingActivity.location,
        motivatorName: editingActivity.motivatorName,
        peopleInvolved: editingActivity.peopleInvolved,
        photos: undefined, // Don't pre-fill file input
      });
    }
  }, [editingActivity, editForm]);

  const handleOpenEditDialog = (activity: Activity) => {
    setEditingActivity(activity);
    setIsEditDialogOpen(true);
  };

  const handleFilesToDataUrls = (files: FileList, callback: (urls: string[]) => void) => {
      const urls: string[] = [];
      let filesProcessed = 0;
      if (files.length === 0) {
        callback([]);
        return;
      }
      Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          urls.push(reader.result as string);
          filesProcessed++;
          if (filesProcessed === files.length) {
            callback(urls);
          }
        };
        reader.readAsDataURL(file);
      });
  };

  const onSubmit: SubmitHandler<ActivityFormData> = (data) => {
    const { photos, ...activityData } = data;
    const finalData = { ...activityData, peopleInvolved: activityData.peopleInvolved || ''};

    handleFilesToDataUrls(photos, (photoUrls) => {
        onAddActivity({ ...finalData, photoUrls });
        toast({
            title: "Sukses!",
            description: "Aktivitas baru berhasil ditambahkan.",
        });
        form.reset({
            date: new Date(),
            title: '',
            description: '',
            location: '',
            motivatorName: '',
            peopleInvolved: '',
            photos: undefined,
        });
         // Manually clear file input
        const fileInput = document.getElementById('photos-input') as HTMLInputElement;
        if(fileInput) fileInput.value = '';
    });
  };

  const onEditSubmit: SubmitHandler<z.infer<typeof editActivitySchema>> = (data) => {
    if (!editingActivity) return;

    const { photos, ...activityData } = data;
    const finalData = { ...editingActivity, ...activityData, peopleInvolved: activityData.peopleInvolved || '' };

    if (photos && photos.length > 0) {
        handleFilesToDataUrls(photos, (photoUrls) => {
            onUpdateActivity({ ...finalData, photoUrls });
        });
    } else {
       onUpdateActivity(finalData);
    }
    
    toast({
      title: "Sukses!",
      description: "Aktivitas berhasil diperbarui.",
    });
    setEditingActivity(null);
    setIsEditDialogOpen(false);
  };
  
  const handleDownloadPdf = async () => {
    if (activities.length === 0) {
      toast({
        variant: "destructive",
        title: "Tidak ada data",
        description: "Tidak ada aktivitas untuk diunduh.",
      });
      return;
    }
    setIsDownloading(true);

    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageHeight = pdf.internal.pageSize.getHeight();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const margin = 15;
      let yPos = margin;

      pdf.setFontSize(18);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Laporan Aktivitas Motivator Lingkungan', pageWidth / 2, yPos, { align: 'center' });
      yPos += 10;
      
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Tanggal Laporan: ${format(new Date(), 'd MMMM yyyy', { locale: id })}`, pageWidth / 2, yPos, { align: 'center' });
      yPos += 15;
      
      pdf.setLineWidth(0.5);
      pdf.line(margin, yPos-5, pageWidth - margin, yPos-5);


      for (const activity of activities.sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime())) {
          const activityHeight = 70; // estimated height
          if (yPos + activityHeight > pageHeight - margin) {
              pdf.addPage();
              yPos = margin;
          }

          pdf.setFontSize(12);
          pdf.setFont('helvetica', 'bold');
          pdf.text(activity.title, margin, yPos);
          yPos += 7;

          pdf.setFontSize(10);
          pdf.setFont('helvetica', 'normal');
          
          if(activity.description) {
            const splitDescription = pdf.splitTextToSize(activity.description, pageWidth - margin * 2);
            splitDescription.forEach((line: string) => {
              pdf.text(line, margin, yPos);
              yPos += 5;
            });
            yPos += 3;
          }

          const details = [
              `Tanggal: ${format(activity.date, 'd MMM yyyy, HH:mm')}`,
              `Motivator: ${activity.motivatorName}`,
              `Lokasi: ${activity.location}`,
              `Orang Terlibat: ${activity.peopleInvolved || '-'}`
          ];

          let textY = yPos;
          const photoBlockWidth = 60;
          const textX = activity.photoUrls && activity.photoUrls.length > 0 ? margin + photoBlockWidth : margin;
          const textBlockWidth = activity.photoUrls && activity.photoUrls.length > 0 ? pageWidth - margin * 2 - photoBlockWidth : pageWidth - margin * 2;
          
          const splitDetails = details.map(d => pdf.splitTextToSize(d, textBlockWidth)).flat();
          
          splitDetails.forEach((line, index) => {
            pdf.text(line, textX, textY);
            textY += 5;
          });
          let blockHeight = textY - yPos;

          if (activity.photoUrls && activity.photoUrls.length > 0) {
              let photoY = yPos;
              const imgWidth = 50;
              let totalImageHeight = 0;

              for (const photoUrl of activity.photoUrls) {
                  try {
                      const img = new window.Image();
                      img.src = photoUrl;
                      await new Promise(resolve => img.onload = resolve);
                      
                      const imgHeight = (img.height * imgWidth) / img.width;

                      if (photoY + imgHeight > pageHeight - margin) {
                          pdf.addPage();
                          photoY = margin;
                      }

                      pdf.addImage(img, 'JPEG', margin, photoY, imgWidth, imgHeight);
                      photoY += imgHeight + 5; // Add some space between images
                      totalImageHeight = photoY - yPos;
                  } catch (e) {
                      console.error("Error loading image for PDF", e);
                  }
              }
              blockHeight = Math.max(blockHeight, totalImageHeight);
          }
          
          yPos += blockHeight + 10;
          pdf.setLineWidth(0.2);
          pdf.line(margin, yPos - 5, pageWidth - margin, yPos - 5);
      }


      pdf.save(`laporan-aktivitas-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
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
    <div className="grid grid-cols-1 gap-6">
      <div>
        <Card>
          <CardHeader>
            <CardTitle>Catat Aktivitas Baru</CardTitle>
            <CardDescription>Isi detail kegiatan yang telah dilakukan.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Judul Kegiatan</FormLabel>
                      <FormControl>
                        <Input placeholder="Contoh: Penanaman 100 pohon" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Keterangan Kegiatan</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Contoh: Kegiatan ini bertujuan untuk..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="motivatorName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Motivator</FormLabel>
                       <FormControl>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Contoh: Budi Santoso" className="pl-9" {...field} />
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
                      <FormLabel>Upload Foto (Minimal 2)</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Upload className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="photos-input"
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

                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lokasi</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Contoh: Taman Kota" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                 <FormField
                  control={form.control}
                  name="peopleInvolved"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Orang Terlibat</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Contoh: Budi, Siti, Agus (pisahkan dengan koma)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Tambah Aktivitas
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
      <div>
        <Card>
          <CardHeader className="flex flex-row justify-between items-start">
            <div>
                <CardTitle>Riwayat Aktivitas</CardTitle>
                <CardDescription>Daftar semua kegiatan yang telah dicatat.</CardDescription>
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
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Judul</TableHead>
                  <TableHead>Motivator</TableHead>
                  <TableHead>Orang Terlibat</TableHead>
                  <TableHead>Foto</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activities.length > 0 ? (
                  activities.sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime()).map((activity) => (
                    <TableRow key={activity.id}>
                      <TableCell className="font-medium whitespace-nowrap">{format(activity.date, 'd MMM yyyy, HH:mm')}</TableCell>
                      <TableCell className="max-w-[200px]">
                        <p className="font-semibold truncate">{activity.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{activity.description}</p>
                      </TableCell>
                      <TableCell>{activity.motivatorName}</TableCell>
                      <TableCell className="max-w-[150px] truncate">{activity.peopleInvolved || '-'}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                        {activity.photoUrls && activity.photoUrls.length > 0 ? (
                          activity.photoUrls.map((url, index) => (
                             <Image
                              key={index}
                              src={url}
                              alt={`${activity.title} ${index + 1}`}
                              width={48}
                              height={48}
                              className="rounded-md object-cover h-12 w-12"
                            />
                          ))
                        ) : (
                          <div className="w-12 h-12 bg-muted rounded-md flex items-center justify-center text-xs text-muted-foreground">
                            No Image
                          </div>
                        )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEditDialog(activity)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => onDeleteActivity(activity.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      Belum ada aktivitas yang dicatat.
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
            <DialogTitle>Edit Aktivitas</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Judul Kegiatan</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Keterangan Kegiatan</FormLabel>
                    <FormControl>
                      <Textarea {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="motivatorName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nama Motivator</FormLabel>
                    <FormControl>
                       <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input className="pl-9" {...field} />
                        </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="photos"
                render={({ field: { onChange, ...rest } }) => (
                  <FormItem>
                    <FormLabel>Ubah Foto (Opsional)</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Upload className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="file"
                          className="pl-9"
                          accept="image/*"
                          multiple
                          onChange={(e) => e.target.files && onChange(e.target.files)}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lokasi</FormLabel>
                    <FormControl>
                       <div className="relative">
                          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input className="pl-9" {...field} />
                        </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="peopleInvolved"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nama Orang Terlibat</FormLabel>
                    <FormControl>
                      <Textarea {...field} />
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

export default ActivityLogTab;
