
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
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { storage } from '@/lib/firebase/config';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MapPin, PlusCircle, Trash2, Users, Upload, FileDown, Loader2, Pencil } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';

interface ActivityLogTabProps {
  activities: Activity[];
  onAddActivity: (activity: Omit<Activity, 'id' | 'createdAt'>) => void;
  onUpdateActivity: (activity: Activity) => void;
  onDeleteActivity: (id: string) => void;
  currentUser: any;
}

const activitySchema = z.object({
  date: z.date(),
  title: z.string().min(10, "Judul minimal 10 karakter."),
  description: z.string().optional(),
  location: z.string().min(3, "Lokasi minimal 3 karakter."),
  peopleInvolved: z.string().optional(),
  photos: z.custom<FileList>().refine(files => files && files.length >= 2, "Minimal 2 foto wajib diunggah."),
});

const editActivitySchema = activitySchema.extend({
  photos: z.custom<FileList>().optional(), // Make photos optional for editing
});


type ActivityFormData = z.infer<typeof activitySchema>;

const ActivityLogTab: FC<ActivityLogTabProps> = ({ activities, onAddActivity, onUpdateActivity, onDeleteActivity, currentUser }) => {
  const { toast } = useToast();
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const form = useForm<ActivityFormData>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      date: new Date(),
      title: '',
      description: '',
      location: '',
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
        peopleInvolved: editingActivity.peopleInvolved || '',
        photos: undefined, // Don't pre-fill file input
      });
    }
  }, [editingActivity, editForm]);
  

  const handleOpenEditDialog = (activity: Activity) => {
    setEditingActivity(activity);
    editForm.reset({
        date: activity.date,
        title: activity.title,
        description: activity.description || '',
        location: activity.location,
        peopleInvolved: activity.peopleInvolved || '',
        photos: undefined,
      });
    setIsEditDialogOpen(true);
  };

  const uploadPhotos = async (files: FileList): Promise<string[]> => {
    const photoUrls: string[] = [];
    for (const file of Array.from(files)) {
      const storageRef = ref(storage, `activity_photos/${currentUser.id}/${Date.now()}-${file.name}`);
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

  const onSubmit: SubmitHandler<ActivityFormData> = async (data) => {
    const { photos, ...activityData } = data;
    const finalData = { ...activityData, peopleInvolved: activityData.peopleInvolved || ''};

    try {
        const photoUrls = await uploadPhotos(photos);
        onAddActivity({ ...finalData, photoUrls, uid: currentUser.id, motivatorName: currentUser.username });
        toast({
            title: "Sukses!",
            description: "Aktivitas baru berhasil ditambahkan.",
        });
        form.reset({
            date: new Date(),
            title: '',
            description: '',
            location: '',
            peopleInvolved: '',
            photos: undefined,
        });
        const fileInput = document.getElementById('photos-input') as HTMLInputElement;
        if(fileInput) fileInput.value = '';
    } catch(error) {
        toast({ variant: 'destructive', title: 'Gagal Unggah Foto', description: 'Terjadi kesalahan saat mengunggah foto.' });
        console.error(error);
    }
  };

  const onEditSubmit: SubmitHandler<z.infer<typeof editActivitySchema>> = async (data) => {
    if (!editingActivity) return;

    const { photos, ...activityData } = data;
    const finalData = { ...editingActivity, ...activityData, peopleInvolved: activityData.peopleInvolved || '' };

    try {
      if (photos && photos.length > 0) {
          const newPhotoUrls = await uploadPhotos(photos);
          onUpdateActivity({ ...finalData, photoUrls: [...(finalData.photoUrls || []), ...newPhotoUrls] });
      } else {
        onUpdateActivity(finalData);
      }
      
      toast({
        title: "Sukses!",
        description: "Aktivitas berhasil diperbarui.",
      });
      setEditingActivity(null);
      setIsEditDialogOpen(false);
    } catch (error) {
       toast({ variant: 'destructive', title: 'Gagal Memperbarui', description: 'Gagal memperbarui aktivitas.' });
       console.error(error);
    }
  };
  
  const isAdmin = currentUser?.role === 'admin';
  const isManagerOrAdmin = currentUser?.role === 'admin' || currentUser?.role === 'manager';

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {!isManagerOrAdmin && (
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
                    {form.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <PlusCircle className="mr-2 h-4 w-4" />}
                     {form.formState.isSubmitting ? 'Menyimpan...' : 'Tambah Aktivitas'}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      )}
      <div className={isManagerOrAdmin ? 'col-span-full' : 'md:col-span-2'}>
        <Card>
          <CardHeader className="flex flex-row justify-between items-start">
            <div>
                <CardTitle>Riwayat Aktivitas</CardTitle>
                <CardDescription>Daftar semua kegiatan yang telah dicatat.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="relative w-full overflow-auto border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Judul</TableHead>
                  {(isAdmin || currentUser?.role === 'manager') && <TableHead>Motivator</TableHead>}
                  <TableHead>Orang Terlibat</TableHead>
                  <TableHead>Foto</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activities.length > 0 ? (
                  activities.sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime()).map((activity) => (
                    <TableRow key={activity.id}>
                      <TableCell className="font-medium whitespace-nowrap">{format(activity.date, 'd MMM yyyy, HH:mm', {locale: id})}</TableCell>
                      <TableCell className="max-w-[200px]">
                        <p className="font-semibold truncate">{activity.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{activity.description}</p>
                      </TableCell>
                      {(isManagerOrAdmin) && <TableCell>{activity.motivatorName}</TableCell>}
                      <TableCell className="max-w-[150px] truncate">{activity.peopleInvolved || '-'}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                        {activity.photoUrls && activity.photoUrls.length > 0 ? (
                          activity.photoUrls.slice(0, 2).map((url, index) => (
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
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEditDialog(activity)} disabled={currentUser?.username !== activity.motivatorName && currentUser?.role !== 'admin'}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => onDeleteActivity(activity.id)} disabled={currentUser?.username !== activity.motivatorName && currentUser?.role !== 'admin'}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={isManagerOrAdmin ? 6: 5} className="h-24 text-center">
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
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit Aktivitas</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4 max-h-[80vh] overflow-y-auto p-1">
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
                name="photos"
                render={({ field: { onChange, ...rest } }) => (
                  <FormItem>
                    <FormLabel>Ubah/Tambah Foto (Opsional)</FormLabel>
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
              <DialogFooter className="sticky bottom-0 bg-background pt-4">
                <DialogClose asChild>
                  <Button type="button" variant="secondary">Batal</Button>
                </DialogClose>
                <Button type="submit" disabled={editForm.formState.isSubmitting}>
                   {editForm.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                   {editForm.formState.isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ActivityLogTab;
