"use client";

import type { FC } from 'react';
import type { Activity } from '@/lib/types';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import Image from 'next/image';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MapPin, PlusCircle, Trash2, Users, Trees, User, Upload } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";


interface ActivityLogTabProps {
  activities: Activity[];
  onAddActivity: (activity: Omit<Activity, 'id' | 'createdAt' | 'photoUrl'> & { photoUrl?: string }) => void;
  onDeleteActivity: (id: string) => void;
}

const activitySchema = z.object({
  date: z.date(),
  title: z.string().min(10, "Judul minimal 10 karakter."),
  location: z.string().min(3, "Lokasi minimal 3 karakter."),
  motivatorName: z.string().min(3, "Nama motivator minimal 3 karakter."),
  peopleInvolved: z.coerce.number().min(0, "Jumlah orang tidak boleh negatif.").default(0),
  treesPlanted: z.coerce.number().min(0, "Jumlah pohon tidak boleh negatif.").default(0),
  photo: z.instanceof(File).optional(),
});

type ActivityFormData = z.infer<typeof activitySchema>;

const ActivityLogTab: FC<ActivityLogTabProps> = ({ activities, onAddActivity, onDeleteActivity }) => {
  const { toast } = useToast();
  const form = useForm<ActivityFormData>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      date: new Date(),
      title: '',
      location: '',
      motivatorName: '',
      peopleInvolved: 0,
      treesPlanted: 0,
    }
  });

  const onSubmit: SubmitHandler<ActivityFormData> = (data) => {
    const { photo, ...activityData } = data;

    if (photo) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onAddActivity({ ...activityData, photoUrl: reader.result as string });
      };
      reader.readAsDataURL(photo);
    } else {
      onAddActivity(activityData);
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
      peopleInvolved: 0,
      treesPlanted: 0,
      photo: undefined,
    });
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

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="peopleInvolved"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Orang Terlibat</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input type="number" className="pl-9" {...field} />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="treesPlanted"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pohon Ditanam</FormLabel>
                        <FormControl>
                         <div className="relative">
                            <Trees className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input type="number" className="pl-9" {...field} />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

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
          <CardHeader>
            <CardTitle>Riwayat Aktivitas</CardTitle>
            <CardDescription>Daftar semua kegiatan yang telah dicatat.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative w-full overflow-auto border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Judul</TableHead>
                  <TableHead>Motivator</TableHead>
                  <TableHead>Foto</TableHead>
                  <TableHead className="text-center">Orang</TableHead>
                  <TableHead className="text-center">Pohon</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activities.length > 0 ? (
                  activities.sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime()).map((activity) => (
                    <TableRow key={activity.id}>
                      <TableCell className="font-medium whitespace-nowrap">{format(activity.date, 'd MMM yyyy, HH:mm')}</TableCell>
                      <TableCell className="max-w-[250px] truncate font-semibold">{activity.title}</TableCell>
                      <TableCell>{activity.motivatorName}</TableCell>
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
                      <TableCell className="text-center">{activity.peopleInvolved}</TableCell>
                      <TableCell className="text-center">{activity.treesPlanted}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => onDeleteActivity(activity.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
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
