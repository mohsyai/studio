"use client";

import { useState } from 'react';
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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MapPin, PlusCircle, Trash2, Users, Trees, User, Upload, FileDown, Loader2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";


interface ActivityLogTabProps {
  activities: Activity[];
  onAddActivity: (activity: Omit<Activity, 'id' | 'createdAt' | 'photoUrl' | 'treesPlanted'> & { photoUrl?: string, treesPlanted: number }) => void;
  onDeleteActivity: (id: string) => void;
}

const activitySchema = z.object({
  date: z.date(),
  title: z.string().min(10, "Judul minimal 10 karakter."),
  location: z.string().min(3, "Lokasi minimal 3 karakter."),
  motivatorName: z.string().min(3, "Nama motivator minimal 3 karakter."),
  peopleInvolved: z.string().optional(),
  photo: z.instanceof(File).optional(),
});

type ActivityFormData = z.infer<typeof activitySchema>;

const ActivityLogTab: FC<ActivityLogTabProps> = ({ activities, onAddActivity, onDeleteActivity }) => {
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState(false);
  const form = useForm<ActivityFormData>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      date: new Date(),
      title: '',
      location: '',
      motivatorName: '',
      peopleInvolved: '',
    }
  });

  const onSubmit: SubmitHandler<ActivityFormData> = (data) => {
    const { photo, ...activityData } = data;
    const finalData = { ...activityData, peopleInvolved: activityData.peopleInvolved || '', treesPlanted: 0 };


    if (photo) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onAddActivity({ ...finalData, photoUrl: reader.result as string });
      };
      reader.readAsDataURL(photo);
    } else {
      onAddActivity(finalData);
    }
    
    toast({
      title: "Sukses!",
      description: "Aktivitas baru berhasil ditambahkan.",
    });
    form.reset({
      date: new Date(),
      title: '',
      location: '',
      motivatorName: '',
      peopleInvolved: '',
      photo: undefined,
    });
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
          
          const details = [
              `Tanggal: ${format(activity.date, 'd MMM yyyy, HH:mm')}`,
              `Motivator: ${activity.motivatorName}`,
              `Lokasi: ${activity.location}`,
              `Orang Terlibat: ${activity.peopleInvolved || '-'}`
          ];

          let textY = yPos;
          const textX = activity.photoUrl ? margin + 60 : margin;
          const textBlockWidth = activity.photoUrl ? pageWidth - margin * 2 - 60 : pageWidth - margin * 2;
          
          const splitDetails = details.map(d => pdf.splitTextToSize(d, textBlockWidth)).flat();
          
          splitDetails.forEach((line, index) => {
            pdf.text(line, textX, textY);
            textY += 5;
          });

          let blockHeight = (textY - yPos);

          if (activity.photoUrl) {
              try {
                  const img = new window.Image();
                  img.src = activity.photoUrl;
                  await new Promise(resolve => img.onload = resolve);
                  
                  const imgWidth = 50;
                  const imgHeight = (img.height * imgWidth) / img.width;
                  
                  if (yPos + Math.max(blockHeight, imgHeight) > pageHeight - margin) {
                      pdf.addPage();
                      yPos = margin;
                  }

                  pdf.addImage(img, 'JPEG', margin, yPos, imgWidth, imgHeight);
                  blockHeight = Math.max(blockHeight, imgHeight);
              } catch (e) {
                  console.error("Error loading image for PDF", e);
                  pdf.text("Gagal memuat gambar", margin, yPos, { textColor: 'red' });
                  blockHeight = Math.max(blockHeight, 10);
              }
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
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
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
                  name="photo"
                  render={({ field: { onChange, value, ...rest } }) => (
                    <FormItem>
                      <FormLabel>Upload Foto</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Upload className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            type="file"
                            className="pl-9"
                            accept="image/*"
                            onChange={(e) => {
                              if (e.target.files) {
                                onChange(e.target.files[0]);
                              }
                            }}
                            {...rest}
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
      <div className="md:col-span-2">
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
                      <TableCell className="max-w-[200px] truncate font-semibold">{activity.title}</TableCell>
                      <TableCell>{activity.motivatorName}</TableCell>
                      <TableCell className="max-w-[150px] truncate">{activity.peopleInvolved || '-'}</TableCell>
                      <TableCell>
                        {activity.photoUrl ? (
                          <Image
                            src={activity.photoUrl}
                            alt={activity.title}
                            width={64}
                            height={64}
                            className="rounded-md object-cover h-16 w-16"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-muted rounded-md flex items-center justify-center text-xs text-muted-foreground">
                            No Image
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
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
    </div>
  );
};

export default ActivityLogTab;
